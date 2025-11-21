const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function getLessonContent() {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: 1 }
    });
    
    if (lesson && lesson.content) {
      const content = typeof lesson.content === 'string' ? JSON.parse(lesson.content) : lesson.content;
      console.log('📚 Current Lesson Content Structure:');
      console.log(JSON.stringify(content, null, 2));
    } else {
      console.log('❌ No lesson content found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

getLessonContent();