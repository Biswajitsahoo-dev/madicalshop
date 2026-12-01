import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtPayload } from '../../common/decorators';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET') || 'medicare_super_secret_access_key_min32chars',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: true,
        store: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is disabled or does not exist');
    }

    return {
      sub: user.id,
      email: user.email,
      name: user.name,
      tenantId: user.tenantId,
      storeId: user.storeId,
      storeName: user.store?.name,
      role: user.role.type,
      roleName: user.role.name,
    };
  }
}
