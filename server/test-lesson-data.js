const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testLessonData() {
  try {
    console.log('🔍 Checking lesson data...');
    
    // Get all lessons
    const lessons = await prisma.lesson.findMany({
      include: {
        _count: {
          select: { progress: true }
        }
      }
    });
    
    console.log(`✅ Found ${lessons.length} lessons in database`);
    
    if (lessons.length > 0) {
      console.log('\n📚 Lesson Details:');
      lessons.forEach((lesson, index) => {
        console.log(`\n${index + 1}. ${lesson.title}`);
        console.log(`   ID: ${lesson.id}`);
        console.log(`   Category: ${lesson.category}`);
        console.log(`   Difficulty: ${lesson.difficultyLevel}`);
        console.log(`   Duration: ${lesson.estimatedDuration} minutes`);
        console.log(`   Type: ${lesson.type}`);
        console.log(`   Description: ${lesson.description}`);
        
        // Check if lesson has content
        if (lesson.content) {
          const content = typeof lesson.content === 'string' ? JSON.parse(lesson.content) : lesson.content;
          console.log(`   Has Content: ✅`);
          console.log(`   Sections: ${content.sections?.length || 0}`);
          console.log(`   Exercises: ${content.exercises?.length || 0}`);
          
          if (content.exercises && content.exercises.length > 0) {
            console.log(`   Exercise Types: ${content.exercises.map(ex => ex.type).join(', ')}`);
          }
        } else {
          console.log(`   Has Content: ❌`);
        }
      });
    }
    
    // Get users for testing
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true
      }
    });
    
    console.log(`\n👥 Found ${users.length} users in database`);
    if (users.length > 0) {
      console.log('Test User:', users[0]);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testLessonData();