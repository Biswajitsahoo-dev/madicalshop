import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/auth-actions.dto';
import { UserRoleType } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    // Generate slug and code from tenant name
    const tenantSlug = dto.tenantName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
    const tenantCode = `TEN-${Date.now().toString(36).toUpperCase()}`;

    // Check if email already registered
    const existingUser = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('An account with this email address already exists');
    }

    const saltRounds = Number(this.configService.get('SALT_ROUNDS')) || 10;
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    // Atomic tenant bootstrap transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Create Tenant
      const tenant = await tx.tenant.create({
        data: {
          name: dto.tenantName,
          code: tenantCode,
          slug: tenantSlug,
          gstin: dto.gstin,
          email: dto.email.toLowerCase(),
          phone: dto.phone,
        },
      });

      // 2. Create Primary Store
      const store = await tx.store.create({
        data: {
          tenantId: tenant.id,
          name: dto.storeName,
          branchCode: dto.branchCode.toUpperCase(),
          address: 'Main Store Address',
          city: 'City',
          state: 'State',
          pincode: '000000',
          phone: dto.phone || '0000000000',
          gstin: dto.gstin || 'UNREGISTERED',
          dlNumber: dto.dlNumber || '20B/21B-PENDING',
        },
      });

      // 3. Seed Default System Roles for Tenant
      const adminRole = await tx.role.create({
        data: {
          tenantId: tenant.id,
          name: 'Administrator',
          type: UserRoleType.ADMIN,
          isSystem: true,
          description: 'Full administrative access to all pharmacy operations and settings',
        },
      });

      await tx.role.createMany({
        data: [
          {
            tenantId: tenant.id,
            name: 'Pharmacist',
            type: UserRoleType.PHARMACIST,
            isSystem: true,
            description: 'Can dispense medicines, view prescriptions, and manage inventory',
          },
          {
            tenantId: tenant.id,
            name: 'Cashier',
            type: UserRoleType.CASHIER,
            isSystem: true,
            description: 'POS billing, invoice generation, customer receipts',
          },
          {
            tenantId: tenant.id,
            name: 'Inventory Manager',
            type: UserRoleType.INVENTORY_MANAGER,
            isSystem: true,
            description: 'Purchase orders, GRN entry, stock adjustments, batch tracking',
          },
          {
            tenantId: tenant.id,
            name: 'Accountant',
            type: UserRoleType.ACCOUNTANT,
            isSystem: true,
            description: 'Financial reports, GSTR-1, supplier ledgers, customer credit',
          },
        ],
      });

      // 4. Create Master Admin User
      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          storeId: store.id,
          roleId: adminRole.id,
          name: dto.name,
          email: dto.email.toLowerCase(),
          passwordHash,
          phone: dto.phone,
        },
      });

      return { tenant, store, user, role: adminRole };
    });

    const tokens = await this.generateTokens(
      result.user.id,
      result.user.email,
      result.user.name,
      result.tenant.id,
      result.store.id,
      result.role.type,
    );

    // Save hashed refresh token
    const refreshHash = await bcrypt.hash(tokens.refreshToken, 8);
    await this.prisma.user.update({
      where: { id: result.user.id },
      data: { refreshTokenHash: refreshHash },
    });

    return {
      message: 'Tenant and administrator account successfully provisioned',
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.role.type,
        tenantId: result.tenant.id,
        tenantName: result.tenant.name,
        storeId: result.store.id,
        storeName: result.store.name,
      },
      tokens,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase() },
      include: {
        role: true,
        store: true,
        tenant: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been deactivated. Contact your administrator.');
    }

    if (!user.tenant.isActive) {
      throw new UnauthorizedException('Tenant subscription is inactive. Please contact support.');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens(
      user.id,
      user.email,
      user.name,
      user.tenantId,
      user.storeId || undefined,
      user.role.type,
    );

    // Save hashed refresh token & update last login
    const refreshHash = await bcrypt.hash(tokens.refreshToken, 8);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshTokenHash: refreshHash,
        lastLoginAt: new Date(),
      },
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.type,
        roleName: user.role.name,
        tenantId: user.tenantId,
        tenantName: user.tenant.name,
        storeId: user.storeId,
        storeName: user.store?.name,
      },
      tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('JWT_REFRESH_SECRET') || 'medicare_super_secret_refresh_key_min32chars',
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { role: true },
      });

      if (!user || !user.refreshTokenHash || !user.isActive) {
        throw new UnauthorizedException('Invalid refresh session');
      }

      const isMatching = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!isMatching) {
        throw new UnauthorizedException('Refresh token was revoked or superseded');
      }

      const tokens = await this.generateTokens(
        user.id,
        user.email,
        user.name,
        user.tenantId,
        user.storeId || undefined,
        user.role.type,
      );

      const newRefreshHash = await bcrypt.hash(tokens.refreshToken, 8);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenHash: newRefreshHash },
      });

      return tokens;
    } catch (err) {
      throw new UnauthorizedException('Expired or invalid refresh token');
    }
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (!userId) {
      throw new UnauthorizedException('Authentication required to change password');
    }

    if (!dto.currentPassword || !dto.newPassword) {
      throw new BadRequestException('Current password and new password are required');
    }

    if (dto.newPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters long');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password cannot be the same as your current password');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User account not found');

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const saltRounds = Number(this.configService.get('SALT_ROUNDS')) || 10;
    const newHash = await bcrypt.hash(dto.newPassword, saltRounds);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newHash,
        refreshTokenHash: null, // Revoke all existing sessions
      },
    });

    return { message: 'Password successfully changed. Please log in with your new password.' };
  }

  async resetPasswordWithCredentials(dto: { email: string; currentPassword: string; newPassword: string }) {
    if (!dto.email || !dto.currentPassword || !dto.newPassword) {
      throw new BadRequestException('Email, current password, and new password are required');
    }

    if (dto.newPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters long');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password cannot be the same as your current password');
    }

    const user = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!user) {
      throw new NotFoundException('No account found with this email address');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been deactivated. Contact your administrator.');
    }

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const saltRounds = Number(this.configService.get('SALT_ROUNDS')) || 10;
    const newHash = await bcrypt.hash(dto.newPassword, saltRounds);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        refreshTokenHash: null, // Revoke all existing sessions
      },
    });

    return { message: 'Password successfully updated! You can now sign in with your new password.' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        tenant: {
          select: {
            id: true,
            name: true,
            code: true,
            gstin: true,
            subscriptionTier: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
            branchCode: true,
            address: true,
            city: true,
            state: true,
            pincode: true,
            gstin: true,
            dlNumber: true,
          },
        },
        role: {
          select: {
            id: true,
            name: true,
            type: true,
            description: true,
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User profile not found');
    const { role, tenant, store, ...rest } = user;
    return {
      ...rest,
      role: role.type,
      roleName: role.name,
      tenantId: tenant.id,
      tenantName: tenant.name,
      storeId: store?.id,
      storeName: store?.name,
    };
  }

  private async generateTokens(
    userId: string,
    email: string,
    name: string,
    tenantId: string,
    storeId: string | undefined,
    role: UserRoleType,
  ) {
    const payload = { sub: userId, email, name, tenantId, storeId, role };

    const accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET') || 'medicare_super_secret_access_key_min32chars';
    const accessExpires = this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m';

    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET') || 'medicare_super_secret_refresh_key_min32chars';
    const refreshExpires = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpires,
      }),
      this.jwtService.signAsync({ sub: userId, tenantId }, {
        secret: refreshSecret,
        expiresIn: refreshExpires,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900, // 15 mins in seconds
    };
  }
}
