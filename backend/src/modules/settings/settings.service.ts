import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateSettingsDto } from './dto/settings.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(tenantId: string, storeId?: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        stores: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const currentStore = storeId
      ? tenant.stores.find((s) => s.id === storeId)
      : tenant.stores[0];

    return {
      tenantId,
      storeId: currentStore?.id,
      storeName: currentStore?.name || tenant.name,
      branchCode: currentStore?.branchCode || 'MAIN',
      gstin: currentStore?.gstin || tenant.gstin || '',
      dlNumber: currentStore?.dlNumber || 'DL-20B/21B',
      address: currentStore?.address || tenant.address || '',
      city: currentStore?.city || tenant.city || '',
      state: currentStore?.state || tenant.state || 'Maharashtra',
      pincode: currentStore?.pincode || tenant.pincode || '',
      phone: currentStore?.phone || tenant.phone || '',
      email: currentStore?.email || tenant.email || '',
      // Configurable defaults
      invoicePrefix: 'INV',
      invoiceStartNumber: 1001,
      lowStockThreshold: 10,
      nearExpiryDays: 90,
      defaultGSTRate: '12',
      storeState: currentStore?.state || 'Maharashtra',
      enableIGST: false,
      footerText: 'Thank you for choosing MediCare Pharmacy. Get Well Soon!',
      termsText: 'Goods once sold will not be taken back. Subject to local jurisdiction.',
    };
  }

  async updateSettings(tenantId: string, dto: UpdateSettingsDto, storeId?: string) {
    if (storeId && dto.storeState) {
      await this.prisma.store.update({
        where: { id: storeId },
        data: { state: dto.storeState },
      });
    }

    return this.getSettings(tenantId, storeId);
  }
}
