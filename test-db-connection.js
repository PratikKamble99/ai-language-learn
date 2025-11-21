const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('🔍 Testing database connection...');
    
    // Test basic connection
    await prisma.$connect();
    console.log('✅ Database connected successfully!');
    
    // Test a simple query
    const userCount = await prisma.user.count();
    console.log(`✅ Found ${userCount} users in database`);
    
    // Test lesson count
    const lessonCount = await prisma.lesson.count();
    console.log(`✅ Found ${lessonCount} lessons in database`);
    
    console.log('\n🎉 Database is working perfectly!');
    console.log('You can now start the server with: npm run dev');
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    
    if (error.code === 'P1001') {
      console.log('\n🔧 Troubleshooting steps:');
      console.log('1. Check if your Neon database is active');
      console.log('2. Verify the DATABASE_URL in .env file');
      console.log('3. Try running: npx prisma db push');
      console.log('4. Check your internet connection');
    }
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();