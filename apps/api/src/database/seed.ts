import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import crypto, { randomBytes } from 'crypto';

import { PrismaClient } from '../generated/prisma/client';
import genres from './genres.json';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  for (const genre of genres as { name: string; description: string }[]) {
    await prisma.genre.upsert({
      where: { name: genre.name },
      update: { name: genre.name, description: genre.description },
      create: { name: genre.name, description: genre.description },
    });
  }
  if (process.env.NODE_ENV !== 'production') {
    // creation of an admin in non-production environment only
    const hashedPassword = await bcrypt.hash(
      '$Password123',
      Number(process.env.SALT_ROUNDS) || 10,
    );
    const verificationToken = randomBytes(32).toString('hex');
    const hashedVerificationToken = crypto
      .createHash('sha256')
      .update(verificationToken, 'utf-8')
      .digest('hex');
    await prisma.user.upsert({
      where: { email: 'johndoe@example' },
      create: {
        email: 'johndoe@example',
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
        verificationTokens: {
          create: {
            token: hashedVerificationToken,
            expiresAt: new Date(Date.now() + 3600000), // 1 hour
          },
        },
        verified: true,
        role: 'ADMIN',
      },
      update: {},
    });
  }
}
main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
