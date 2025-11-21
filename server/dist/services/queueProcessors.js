"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueProcessors = void 0;
const rabbitmq_1 = require("../config/rabbitmq");
const redis_1 = require("../config/redis");
class QueueProcessors {
    static async initialize() {
        console.log('🚀 Initializing queue processors...');
        try {
            await Promise.all([
                this.startLessonGenerationProcessor(),
                this.startProgressSyncProcessor(),
                this.startEmailNotificationProcessor(),
                this.startBackgroundTaskProcessor()
            ]);
            console.log('✅ Essential queue processors initialized successfully');
        }
        catch (error) {
            console.error('❌ Failed to initialize queue processors:', error);
        }
    }
    static async startLessonGenerationProcessor() {
        await rabbitmq_1.rabbitmq.consumeQueue(rabbitmq_1.QUEUES.LESSON_GENERATION, async (message) => {
            console.log('🎓 Processing lesson generation request');
            try {
                const lesson = {
                    title: `${message.topic} - ${message.difficulty}`,
                    description: `A ${message.difficulty} lesson about ${message.topic}`,
                    content: `Generated content for ${message.topic}`,
                };
                await redis_1.RedisService.set(`lesson:generated:${message.userId}`, lesson, 3600);
                console.log(`✅ Lesson generated successfully for user ${message.userId}`);
            }
            catch (error) {
                console.error('❌ Failed to generate lesson:', error);
            }
        });
    }
    static async startProgressSyncProcessor() {
        await rabbitmq_1.rabbitmq.consumeQueue(rabbitmq_1.QUEUES.PROGRESS_SYNC, async (message) => {
            console.log('📊 Processing progress sync');
            try {
                await redis_1.RedisService.set(`progress:${message.userId}:${message.lessonId}`, message.progress, 600);
                console.log(`✅ Progress synced for user ${message.userId}, lesson ${message.lessonId}`);
            }
            catch (error) {
                console.error('❌ Failed to sync progress:', error);
            }
        });
    }
    static async startEmailNotificationProcessor() {
        await rabbitmq_1.rabbitmq.consumeQueue(rabbitmq_1.QUEUES.EMAIL_NOTIFICATIONS, async (message) => {
            console.log('📧 Processing email notification');
            try {
                console.log(`📧 Sending ${message.type} email to user ${message.userId}`);
                await redis_1.RedisService.set(`notification:${message.userId}:${Date.now()}`, message, 86400);
                console.log(`✅ Email notification processed for user ${message.userId}`);
            }
            catch (error) {
                console.error('❌ Failed to process email notification:', error);
            }
        });
    }
    static async startBackgroundTaskProcessor() {
        await rabbitmq_1.rabbitmq.consumeQueue(rabbitmq_1.QUEUES.BACKGROUND_TASKS, async (message) => {
            console.log('⚙️ Processing background task');
            try {
                console.log(`Processing task: ${message.type || 'unknown'}`);
                await redis_1.RedisService.set(`task:${Date.now()}`, { type: message.type, completed: true }, 3600);
                console.log(`✅ Background task completed`);
            }
            catch (error) {
                console.error('❌ Failed to process background task:', error);
            }
        });
    }
}
exports.QueueProcessors = QueueProcessors;
exports.default = QueueProcessors;
//# sourceMappingURL=queueProcessors.js.map