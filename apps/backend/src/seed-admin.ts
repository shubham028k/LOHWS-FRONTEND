import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedAdmin() {
  const rawPhone = process.env.ADMIN_PHONE;
  if (!rawPhone) throw new Error('Set ADMIN_PHONE to the admin mobile number before seeding.');
  const digits = rawPhone.replace(/\D/g, '');
  const national = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(national)) throw new Error('ADMIN_PHONE must be a valid Indian mobile number.');
  const phone = `+91${national}`;

  const user = await prisma.user.upsert({
    where: { phone },
    create: {
      phone,
      roles: { create: { role: 'admin' } },
      profile: { create: {} },
    },
    update: { status: 'active' },
  });
  await prisma.userRole.upsert({
    where: { userId_role: { userId: user.id, role: 'admin' } },
    create: { userId: user.id, role: 'admin' },
    update: {},
  });
  console.info(`Admin role is ready for ${phone}.`);
}

seedAdmin()
  .catch((error: unknown) => {
    console.error('Admin seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
