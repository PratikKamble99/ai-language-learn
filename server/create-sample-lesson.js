const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createSampleLesson() {
  try {
    console.log('🎓 Creating comprehensive sample lesson...');
    
    const lessonContent = {
      introduction: "Welcome to this comprehensive English lesson! Today we'll learn about making restaurant reservations and ordering food. This is an essential skill for English learners who want to dine out confidently.",
      objectives: [
        "Learn vocabulary related to restaurants and food",
        "Practice making reservations over the phone",
        "Master ordering food and drinks politely",
        "Understand restaurant etiquette and common phrases"
      ],
      sections: [
        {
          id: "section_1",
          title: "Restaurant Vocabulary",
          type: "explanation",
          content: "Let's start with essential restaurant vocabulary. A 'reservation' is when you book a table in advance. The 'host' or 'hostess' greets you at the entrance. A 'server' or 'waiter/waitress' takes your order. The 'menu' shows all available food and drinks. When you're ready to leave, you ask for the 'check' or 'bill'."
        },
        {
          id: "section_2", 
          title: "Making a Reservation",
          type: "example",
          content: "Here's a typical phone conversation for making a reservation:\n\nCustomer: 'Hello, I'd like to make a reservation for tonight.'\nHost: 'Certainly! For how many people?'\nCustomer: 'For two people, please.'\nHost: 'What time would you prefer?'\nCustomer: 'Around 7:30 PM if possible.'\nHost: 'Perfect! May I have your name?'\nCustomer: 'Yes, it's Smith.'\nHost: 'Great! We have you down for two people at 7:30 PM under Smith.'"
        },
        {
          id: "section_3",
          title: "Ordering Food",
          type: "explanation", 
          content: "When ordering, start with 'I'd like...' or 'I'll have...'. Be polite and say 'please' and 'thank you'. If you have questions, ask 'What do you recommend?' or 'What's popular here?'. For dietary restrictions, say 'I'm vegetarian' or 'I'm allergic to nuts'."
        }
      ],
      exercises: [
        {
          id: "exercise_1",
          type: "multiple_choice",
          question: "What do you say when you want to book a table in advance?",
          options: [
            "I'd like to make a reservation",
            "I want to buy a table", 
            "Can I purchase a seat",
            "I need to rent a chair"
          ],
          correctAnswer: "I'd like to make a reservation",
          explanation: "A 'reservation' is the correct term for booking a table in advance at a restaurant.",
          hints: ["Think about the word we use for booking something ahead of time"],
          points: 10
        },
        {
          id: "exercise_2", 
          type: "multiple_choice",
          question: "Who greets you when you enter a restaurant?",
          options: [
            "The chef",
            "The host or hostess",
            "The manager", 
            "The cashier"
          ],
          correctAnswer: "The host or hostess",
          explanation: "The host or hostess is responsible for greeting customers and seating them at tables.",
          hints: ["This person works at the front of the restaurant"],
          points: 10
        },
        {
          id: "exercise_3",
          type: "multiple_choice", 
          question: "What's a polite way to ask for food recommendations?",
          options: [
            "Give me your best food",
            "What do you recommend?",
            "What's the cheapest item?",
            "I want the most expensive dish"
          ],
          correctAnswer: "What do you recommend?",
          explanation: "Asking 'What do you recommend?' is a polite way to get suggestions from your server.",
          hints: ["Use a question that asks for their opinion"],
          points: 10
        },
        {
          id: "exercise_4",
          type: "multiple_choice",
          question: "How do you politely tell the server you're ready to pay?",
          options: [
            "Money time!",
            "I want to pay now",
            "Could I have the check, please?", 
            "Where's my bill?"
          ],
          correctAnswer: "Could I have the check, please?",
          explanation: "Using 'Could I have the check, please?' is the most polite way to ask for your bill.",
          hints: ["Remember to use 'please' and make it a polite request"],
          points: 10
        }
      ],
      summary: "Congratulations! You've learned essential restaurant vocabulary and phrases. You now know how to make reservations, order food politely, and handle common restaurant situations. Practice these phrases to build your confidence when dining out!",
      nextSteps: [
        "Practice the reservation dialogue with a friend",
        "Visit a local restaurant and try using these phrases",
        "Learn more food vocabulary for different cuisines",
        "Study menu terminology and cooking methods"
      ],
      vocabulary: [
        {
          word: "reservation",
          pronunciation: "/ˌrezərˈveɪʃən/",
          translation: "booking a table in advance",
          example: "I made a reservation for 8 PM."
        },
        {
          word: "server",
          pronunciation: "/ˈsɜːrvər/", 
          translation: "waiter or waitress",
          example: "Our server was very friendly and helpful."
        },
        {
          word: "menu",
          pronunciation: "/ˈmenjuː/",
          translation: "list of food and drinks available",
          example: "Could I see the menu, please?"
        },
        {
          word: "check",
          pronunciation: "/tʃek/",
          translation: "bill for payment",
          example: "Could we have the check, please?"
        }
      ]
    };

    // Create the lesson
    const lesson = await prisma.lesson.create({
      data: {
        title: "Restaurant English: Making Reservations and Ordering Food",
        description: "Learn essential English phrases for dining out, making reservations, and ordering food confidently in restaurants.",
        language: "English",
        difficultyLevel: "Intermediate", 
        category: "conversation",
        type: "manual",
        estimatedDuration: 20,
        content: lessonContent,
        createdBy: 1 // User ID 1
      }
    });

    console.log(`✅ Created lesson with ID: ${lesson.id}`);
    console.log(`📚 Title: ${lesson.title}`);
    console.log(`⏱️  Duration: ${lesson.estimatedDuration} minutes`);
    console.log(`📝 Sections: ${lessonContent.sections.length}`);
    console.log(`🎯 Exercises: ${lessonContent.exercises.length}`);
    console.log(`📖 Vocabulary: ${lessonContent.vocabulary.length} words`);
    
  } catch (error) {
    console.error('❌ Error creating lesson:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSampleLesson();