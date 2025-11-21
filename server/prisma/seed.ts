import { PrismaClient, ProficiencyLevel } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create reward actions
  const rewardActions = [
    { action: 'complete_lesson', points: 10, description: 'Complete a lesson' },
    { action: 'daily_login', points: 5, description: 'Daily login streak' },
    { action: 'perfect_quiz', points: 20, description: 'Perfect quiz score' },
    { action: 'voice_practice', points: 15, description: 'Complete voice practice session' },
    { action: 'weekly_streak', points: 50, description: 'Maintain 7-day streak' },
    { action: 'conversation_session', points: 12, description: 'Complete AI conversation session' },
    { action: 'vocabulary_mastery', points: 8, description: 'Master 10 new words' },
  ];

  for (const action of rewardActions) {
    await prisma.rewardAction.upsert({
      where: { action: action.action },
      update: action,
      create: action,
    });
  }

  // Create English lessons for different proficiency levels
  const englishLessons = [
    // Beginner Level
    {
      title: 'English Basics: Greetings and Introductions',
      description: 'Learn essential greetings and how to introduce yourself in English',
      language: 'English',
      difficultyLevel: 'Beginner' as ProficiencyLevel,
      content: {
        vocabulary: [
          { word: 'Hello', translation: 'A greeting', pronunciation: '/həˈloʊ/', example: 'Hello, how are you?' },
          { word: 'Goodbye', translation: 'A farewell', pronunciation: '/ɡʊdˈbaɪ/', example: 'Goodbye, see you later!' },
          { word: 'Please', translation: 'Polite request word', pronunciation: '/pliːz/', example: 'Please help me.' },
          { word: 'Thank you', translation: 'Expression of gratitude', pronunciation: '/θæŋk juː/', example: 'Thank you for your help.' },
          { word: 'My name is', translation: 'Introduction phrase', pronunciation: '/maɪ neɪm ɪz/', example: 'My name is John.' },
        ],
        examples: [
          'Hello, my name is Sarah. Nice to meet you!',
          'Good morning! How are you today?',
          'Thank you very much for your help.',
          'Excuse me, could you please help me?',
          'Goodbye! Have a great day!',
        ],
        exercises: [
          {
            type: 'multiple_choice',
            question: 'How do you greet someone in the morning?',
            options: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'],
            correctAnswer: 'Good morning',
            explanation: 'Good morning is used to greet someone before noon.',
          },
          {
            type: 'fill_blank',
            question: 'Complete: "_____ you very much!"',
            correctAnswer: 'Thank',
            explanation: 'Thank you is a common way to express gratitude.',
          },
        ],
      },
    },
    {
      title: 'English Numbers and Time',
      description: 'Master numbers, dates, and telling time in English',
      language: 'English',
      difficultyLevel: 'Beginner' as ProficiencyLevel,
      content: {
        vocabulary: [
          { word: 'One', translation: 'Number 1', pronunciation: '/wʌn/', example: 'I have one apple.' },
          { word: 'Today', translation: 'This day', pronunciation: '/təˈdeɪ/', example: 'Today is Monday.' },
          { word: 'Tomorrow', translation: 'Next day', pronunciation: '/təˈmɔːroʊ/', example: 'Tomorrow is Tuesday.' },
          { word: 'Yesterday', translation: 'Previous day', pronunciation: '/ˈjestərdeɪ/', example: 'Yesterday was Sunday.' },
          { word: 'Time', translation: 'Hours and minutes', pronunciation: '/taɪm/', example: 'What time is it?' },
        ],
        examples: [
          'What time is it? It\'s three o\'clock.',
          'Today is Monday, January 15th.',
          'I wake up at seven thirty every morning.',
          'The meeting is at two fifteen.',
          'Yesterday I went to the store.',
        ],
        exercises: [
          {
            type: 'multiple_choice',
            question: 'How do you say "2:30" in English?',
            options: ['Two thirty', 'Half past two', 'Thirty past two', 'Both A and B'],
            correctAnswer: 'Both A and B',
            explanation: 'Both "two thirty" and "half past two" are correct ways to say 2:30.',
          },
        ],
      },
    },
    // Intermediate Level
    {
      title: 'English Business Communication',
      description: 'Professional English for workplace communication',
      language: 'English',
      difficultyLevel: 'Intermediate' as ProficiencyLevel,
      content: {
        vocabulary: [
          { word: 'Meeting', translation: 'Business gathering', pronunciation: '/ˈmiːtɪŋ/', example: 'We have a meeting at 3 PM.' },
          { word: 'Deadline', translation: 'Final date for completion', pronunciation: '/ˈdedlaɪn/', example: 'The deadline is next Friday.' },
          { word: 'Presentation', translation: 'Formal talk with slides', pronunciation: '/ˌprezənˈteɪʃən/', example: 'I\'ll give a presentation tomorrow.' },
          { word: 'Colleague', translation: 'Work partner', pronunciation: '/ˈkɑːliːɡ/', example: 'My colleague helped me with the project.' },
          { word: 'Schedule', translation: 'Time plan', pronunciation: '/ˈskedʒuːl/', example: 'Let\'s schedule a meeting.' },
        ],
        examples: [
          'Could we schedule a meeting for next week?',
          'I need to finish this project before the deadline.',
          'My colleague will present the quarterly results.',
          'Let\'s discuss this in our team meeting.',
          'I\'ll send you the agenda before the presentation.',
        ],
        exercises: [
          {
            type: 'multiple_choice',
            question: 'What\'s a professional way to ask for a meeting?',
            options: [
              'Hey, let\'s meet up!',
              'Could we schedule a meeting?',
              'Wanna hang out?',
              'Let\'s chat sometime.'
            ],
            correctAnswer: 'Could we schedule a meeting?',
            explanation: 'This is the most professional and formal way to request a meeting.',
          },
        ],
      },
    },
    // Advanced Level
    {
      title: 'Advanced English: Idioms and Expressions',
      description: 'Master common English idioms and advanced expressions',
      language: 'English',
      difficultyLevel: 'Advanced' as ProficiencyLevel,
      content: {
        vocabulary: [
          { word: 'Break the ice', translation: 'Start a conversation', pronunciation: '/breɪk ði aɪs/', example: 'Let me break the ice with a joke.' },
          { word: 'Piece of cake', translation: 'Very easy', pronunciation: '/piːs əv keɪk/', example: 'The test was a piece of cake.' },
          { word: 'Hit the nail on the head', translation: 'Exactly right', pronunciation: '/hɪt ði neɪl ɑːn ði hed/', example: 'You hit the nail on the head with that analysis.' },
          { word: 'Spill the beans', translation: 'Reveal a secret', pronunciation: '/spɪl ði biːnz/', example: 'Don\'t spill the beans about the surprise party.' },
          { word: 'Cost an arm and a leg', translation: 'Very expensive', pronunciation: '/kɔːst æn ɑːrm ænd ə leɡ/', example: 'That car costs an arm and a leg.' },
        ],
        examples: [
          'Learning these idioms will help you sound more natural.',
          'Don\'t worry about the presentation, it\'ll be a piece of cake.',
          'She really hit the nail on the head with her suggestion.',
          'The new smartphone costs an arm and a leg.',
          'He spilled the beans about the company\'s new product.',
        ],
        exercises: [
          {
            type: 'multiple_choice',
            question: 'What does "break the ice" mean?',
            options: [
              'To literally break ice',
              'To start a conversation',
              'To be very cold',
              'To make someone angry'
            ],
            correctAnswer: 'To start a conversation',
            explanation: '"Break the ice" is an idiom meaning to initiate conversation or make people feel comfortable.',
          },
        ],
      },
    },
  ];

  for (const lesson of englishLessons) {
    await prisma.lesson.create({
      data: lesson,
    });
  }

  console.log('✅ Database seeded successfully!');
  console.log(`📚 Created ${rewardActions.length} reward actions`);
  console.log(`📖 Created ${englishLessons.length} English lessons`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });