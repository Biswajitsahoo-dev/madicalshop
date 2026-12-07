import { PrismaClient, UserRoleType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Indian Pharmaceutical master database seeding...');

  // 1. Create Default Master Tenant
  const tenant = await prisma.tenant.upsert({
    where: { code: 'TEN-MEDICARE-DEMO' },
    update: {},
    create: {
      name: 'MediCare Retail & Hospital Pharmacy',
      code: 'TEN-MEDICARE-DEMO',
      slug: 'medicare-demo',
      legalBusinessName: 'MediCare Healthcare Solutions Pvt Ltd',
      gstin: '29ABCDE1234F1Z5',
      phone: '+91 80 2525 8899',
      email: 'admin@medicare.in',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      subscriptionTier: 'ENTERPRISE',
    },
  });

  // 2. Create Primary Store
  const store = await prisma.store.upsert({
    where: {
      tenantId_branchCode: {
        tenantId: tenant.id,
        branchCode: 'BLR-IND-01',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'MediCare Pharmacy - Indiranagar Flagship',
      branchCode: 'BLR-IND-01',
      address: '#458, 100 Feet Road, HAL 2nd Stage, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      phone: '+91 80 2525 8899',
      gstin: '29ABCDE1234F1Z5',
      dlNumber: 'KA-B1-20B-184920 / 21B-184921',
    },
  });

  // 3. Roles
  const roles = [
    { name: 'Administrator', type: UserRoleType.ADMIN, desc: 'Full administrative access' },
    { name: 'Pharmacist', type: UserRoleType.PHARMACIST, desc: 'Dispensing & prescription verification' },
    { name: 'Cashier', type: UserRoleType.CASHIER, desc: 'Point of sale billing operations' },
    { name: 'Inventory Manager', type: UserRoleType.INVENTORY_MANAGER, desc: 'Stock replenishment & GRN receipt' },
    { name: 'Accountant', type: UserRoleType.ACCOUNTANT, desc: 'Financial reports & GST taxation' },
  ];

  const roleMap = new Map<UserRoleType, string>();
  for (const r of roles) {
    const roleRecord = await prisma.role.upsert({
      where: {
        tenantId_name: {
          tenantId: tenant.id,
          name: r.name,
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        name: r.name,
        type: r.type,
        isSystem: true,
        description: r.desc,
      },
    });
    roleMap.set(r.type, roleRecord.id);
  }

  // 4. Optional Admin Bootstrap (via SEED_ADMIN_EMAIL & SEED_ADMIN_PASSWORD env vars)
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.upsert({
      where: {
        tenantId_email: {
          tenantId: tenant.id,
          email: adminEmail.toLowerCase(),
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        storeId: store.id,
        roleId: roleMap.get(UserRoleType.ADMIN)!,
        name: process.env.SEED_ADMIN_NAME || 'Administrator',
        email: adminEmail.toLowerCase(),
        passwordHash,
        phone: process.env.SEED_ADMIN_PHONE || '',
      },
    });
  }

  // 5. Standard Indian Pharmaceutical Categories
  const categoriesData = [
    { name: 'Antibiotics', slug: 'antibiotics', description: 'Broad and narrow spectrum antibacterial medicines' },
    { name: 'Analgesics & Antipyretics', slug: 'analgesics-antipyretics', description: 'Pain relief and fever reduction' },
    { name: 'Antidiabetics', slug: 'antidiabetics', description: 'Blood sugar regulation for Type 1 & 2 diabetes' },
    { name: 'Antihypertensives & Cardiac', slug: 'cardiac-antihypertensives', description: 'Blood pressure and cardiovascular therapy' },
    { name: 'Gastrointestinal & Antacids', slug: 'gastrointestinal', description: 'PPIs, antacids, and digestive enzymes' },
    { name: 'Respiratory & Cough', slug: 'respiratory', description: 'Antiasthmatics, bronchodilators, and cough syrups' },
    { name: 'Vitamins & Mineral Supplements', slug: 'vitamins-supplements', description: 'Multivitamins, zinc, calcium, iron' },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.medicineCategory.upsert({
      where: {
        tenantId_name: {
          tenantId: tenant.id,
          name: cat.name,
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
      },
    });
    categoryMap.set(cat.name, record.id);
  }

  console.log('✅ Seeding completed successfully!');
  console.log(`Tenant Code: ${tenant.code}`);
  console.log(`Store Branch: ${store.branchCode} (${store.name})`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
