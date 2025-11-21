import amqp from 'amqplib';
import { config } from 'dotenv';

config();

// Essential queue names
export const QUEUES = {
  LESSON_GENERATION: 'lesson_generation',
  PROGRESS_SYNC: 'progress_sync',
  EMAIL_NOTIFICATIONS: 'email_notifications',
  BACKGROUND_TASKS: 'background_tasks',
} as const;

class RabbitMQService {
  private connection: any = null;
  private channel: any = null;
  private isConnected = false;

  constructor() {
    this.connect().catch(console.error);
  }

  // Connect to RabbitMQ
  async connect(): Promise<void> {
    try {
      console.log('🔄 Connecting to RabbitMQ...');
      
      const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
      this.connection = await amqp.connect(rabbitmqUrl);
      this.channel = await this.connection.createChannel();
      this.isConnected = true;

      console.log('✅ RabbitMQ connected successfully');

      // Setup error handlers
      this.connection.on('error', (error: any) => {
        console.error('❌ RabbitMQ connection error:', error);
        this.isConnected = false;
      });

      this.connection.on('close', () => {
        console.log('⚠️ RabbitMQ connection closed');
        this.isConnected = false;
      });

      // Setup queues
      await this.setupQueues();

    } catch (error) {
      console.error('❌ Failed to connect to RabbitMQ:', error);
      this.isConnected = false;
    }
  }

  // Setup essential queues
  private async setupQueues(): Promise<void> {
    if (!this.channel) return;

    try {
      // Declare essential queues only
      for (const queueName of Object.values(QUEUES)) {
        await this.channel.assertQueue(queueName, {
          durable: true,
        });
      }

      console.log('✅ RabbitMQ queues setup complete');
    } catch (error) {
      console.error('❌ Failed to setup RabbitMQ queues:', error);
    }
  }

  // Send message to queue
  async sendToQueue(queueName: string, message: any): Promise<boolean> {
    if (!this.channel || !this.isConnected) {
      console.error('❌ RabbitMQ not connected');
      return false;
    }

    try {
      const messageBuffer = Buffer.from(JSON.stringify(message));
      
      return this.channel.sendToQueue(queueName, messageBuffer, {
        persistent: true,
      });
    } catch (error) {
      console.error('❌ Failed to send message to queue:', error);
      return false;
    }
  }

  // Consume messages from queue
  async consumeQueue(
    queueName: string, 
    handler: (message: any) => Promise<void>
  ): Promise<void> {
    if (!this.channel || !this.isConnected) {
      console.error('❌ RabbitMQ not connected');
      return;
    }

    try {
      await this.channel.prefetch(1);

      await this.channel.consume(queueName, async (msg: any) => {
        if (!msg) return;

        try {
          const messageContent = JSON.parse(msg.content.toString());
          
          console.log(`📨 Processing message from ${queueName}`);
          
          // Process the message
          await handler(messageContent);
          
          // Acknowledge the message
          this.channel.ack(msg);
          
          console.log(`✅ Message processed successfully from ${queueName}`);
          
        } catch (error) {
          console.error(`❌ Error processing message from ${queueName}:`, error);
          this.channel.ack(msg);
        }
      });

      console.log(`👂 Listening for messages on queue: ${queueName}`);
      
    } catch (error) {
      console.error(`❌ Failed to consume queue ${queueName}:`, error);
    }
  }

  // Health check
  isHealthy(): boolean {
    return this.isConnected && this.connection !== null && this.channel !== null;
  }

  // Close connection
  async close(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
      this.isConnected = false;
      console.log('✅ RabbitMQ connection closed');
    } catch (error) {
      console.error('❌ Error closing RabbitMQ connection:', error);
    }
  }
}

// Create singleton instance
export const rabbitmq = new RabbitMQService();

// Essential message types
export interface LessonGenerationMessage {
  userId: number;
  topic: string;
  difficulty: string;
  category: string;
}

export interface ProgressSyncMessage {
  userId: number;
  lessonId: number;
  progress: any;
}

export interface EmailNotificationMessage {
  userId: number;
  type: 'achievement' | 'reminder' | 'welcome';
  data: any;
}

// Essential queue service helpers
export class QueueService {
  // Lesson generation
  static async generateLesson(message: LessonGenerationMessage): Promise<boolean> {
    return rabbitmq.sendToQueue(QUEUES.LESSON_GENERATION, message);
  }

  // Progress synchronization
  static async syncProgress(message: ProgressSyncMessage): Promise<boolean> {
    return rabbitmq.sendToQueue(QUEUES.PROGRESS_SYNC, message);
  }

  // Send email notification
  static async sendEmailNotification(message: EmailNotificationMessage): Promise<boolean> {
    return rabbitmq.sendToQueue(QUEUES.EMAIL_NOTIFICATIONS, message);
  }

  // Background task
  static async scheduleBackgroundTask(task: any): Promise<boolean> {
    return rabbitmq.sendToQueue(QUEUES.BACKGROUND_TASKS, task);
  }
}

export default rabbitmq;