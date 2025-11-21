import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;

declare global {
  var __prisma: PrismaClient | undefined;
}

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient({
      log: ['query', 'error', 'warn'],
    });
  }
  prisma = global.__prisma;
}

// Test database connection
export const connectDatabase = async () => {
  try {
    await prisma.$connect();
    console.log('📊 Connected to PostgreSQL database');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    console.log('\n🔧 To fix this:');
    console.log('1. Start PostgreSQL: docker-compose up -d postgres');
    console.log('2. Or install PostgreSQL locally');
    console.log('3. Update DATABASE_URL in server/.env');
    console.log('4. Run: npm run db:push\n');
    return false;
  }
};

export { prisma };
export default prisma;