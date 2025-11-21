import { rabbitmq, QUEUES, QueueService } from '../config/rabbitmq';
import { RedisService } from '../config/redis';
import { 
  LessonGenerationMessage, 
  ProgressSyncMessage, 
  EmailNotificationMessage 
} from '../config/rabbitmq';

// Queue processor class
export class QueueProcessors {
  
  // Initialize essential queue processors
  static async initialize(): Promise<void> {
    console.log('🚀 Initializing queue processors...');

    try {
      // Start essential processors only
      await Promise.all([
        this.startLessonGenerationProcessor(),
        this.startProgressSyncProcessor(),
        this.startEmailNotificationProcessor(),
        this.startBackgroundTaskProcessor()
      ]);

      console.log('✅ Essential queue processors initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize queue processors:', error);
    }
  }

  // Lesson generation processor
  static async startLessonGenerationProcessor(): Promise<void> {
    await rabbitmq.consumeQueue(QUEUES.LESSON_GENERATION, async (message: LessonGenerationMessage) => {
      console.log('🎓 Processing lesson generation request');

      try {
        // Simulate lesson generation (replace with actual AI service when available)
        const lesson = {
          title: `${message.topic} - ${message.difficulty}`,
          description: `A ${message.difficulty} lesson about ${message.topic}`,
          content: `Generated content for ${message.topic}`,
        };

        // Cache the generated lesson
        await RedisService.set(
          `lesson:generated:${message.userId}`, 
          lesson, 
          3600
        );

        console.log(`✅ Lesson generated successfully for user ${message.userId}`);

      } catch (error) {
        console.error('❌ Failed to generate lesson:', error);
      }
    });
  }

  // Progress synchronization processor
  static async startProgressSyncProcessor(): Promise<void> {
    await rabbitmq.consumeQueue(QUEUES.PROGRESS_SYNC, async (message: ProgressSyncMessage) => {
      console.log('📊 Processing progress sync');

      try {
        // Cache user progress
        await RedisService.set(
          `progress:${message.userId}:${message.lessonId}`, 
          message.progress, 
          600
        );

        console.log(`✅ Progress synced for user ${message.userId}, lesson ${message.lessonId}`);

      } catch (error) {
        console.error('❌ Failed to sync progress:', error);
      }
    });
  }

  // Email notification processor
  static async startEmailNotificationProcessor(): Promise<void> {
    await rabbitmq.consumeQueue(QUEUES.EMAIL_NOTIFICATIONS, async (message: EmailNotificationMessage) => {
      console.log('📧 Processing email notification');

      try {
        // Simulate email sending (replace with actual email service)
        console.log(`📧 Sending ${message.type} email to user ${message.userId}`);
        
        // Cache notification for tracking
        await RedisService.set(
          `notification:${message.userId}:${Date.now()}`, 
          message, 
          86400 // 24 hours
        );

        console.log(`✅ Email notification processed for user ${message.userId}`);

      } catch (error) {
        console.error('❌ Failed to process email notification:', error);
      }
    });
  }



  // Background tasks processor
  static async startBackgroundTaskProcessor(): Promise<void> {
    await rabbitmq.consumeQueue(QUEUES.BACKGROUND_TASKS, async (message: any) => {
      console.log('⚙️ Processing background task');

      try {
        // Simulate background task processing
        console.log(`Processing task: ${message.type || 'unknown'}`);
        
        // Cache task completion
        await RedisService.set(
          `task:${Date.now()}`, 
          { type: message.type, completed: true }, 
          3600
        );

        console.log(`✅ Background task completed`);

      } catch (error) {
        console.error('❌ Failed to process background task:', error);
      }
    });
  }
}

export default QueueProcessors;