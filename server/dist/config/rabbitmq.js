"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueService = exports.rabbitmq = exports.QUEUES = void 0;
const amqplib_1 = __importDefault(require("amqplib"));
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)();
exports.QUEUES = {
    LESSON_GENERATION: 'lesson_generation',
    PROGRESS_SYNC: 'progress_sync',
    EMAIL_NOTIFICATIONS: 'email_notifications',
    BACKGROUND_TASKS: 'background_tasks',
};
class RabbitMQService {
    constructor() {
        this.connection = null;
        this.channel = null;
        this.isConnected = false;
        this.connect().catch(console.error);
    }
    async connect() {
        try {
            console.log('🔄 Connecting to RabbitMQ...');
            const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
            this.connection = await amqplib_1.default.connect(rabbitmqUrl);
            this.channel = await this.connection.createChannel();
            this.isConnected = true;
            console.log('✅ RabbitMQ connected successfully');
            this.connection.on('error', (error) => {
                console.error('❌ RabbitMQ connection error:', error);
                this.isConnected = false;
            });
            this.connection.on('close', () => {
                console.log('⚠️ RabbitMQ connection closed');
                this.isConnected = false;
            });
            await this.setupQueues();
        }
        catch (error) {
            console.error('❌ Failed to connect to RabbitMQ:', error);
            this.isConnected = false;
        }
    }
    async setupQueues() {
        if (!this.channel)
            return;
        try {
            for (const queueName of Object.values(exports.QUEUES)) {
                await this.channel.assertQueue(queueName, {
                    durable: true,
                });
            }
            console.log('✅ RabbitMQ queues setup complete');
        }
        catch (error) {
            console.error('❌ Failed to setup RabbitMQ queues:', error);
        }
    }
    async sendToQueue(queueName, message) {
        if (!this.channel || !this.isConnected) {
            console.error('❌ RabbitMQ not connected');
            return false;
        }
        try {
            const messageBuffer = Buffer.from(JSON.stringify(message));
            return this.channel.sendToQueue(queueName, messageBuffer, {
                persistent: true,
            });
        }
        catch (error) {
            console.error('❌ Failed to send message to queue:', error);
            return false;
        }
    }
    async consumeQueue(queueName, handler) {
        if (!this.channel || !this.isConnected) {
            console.error('❌ RabbitMQ not connected');
            return;
        }
        try {
            await this.channel.prefetch(1);
            await this.channel.consume(queueName, async (msg) => {
                if (!msg)
                    return;
                try {
                    const messageContent = JSON.parse(msg.content.toString());
                    console.log(`📨 Processing message from ${queueName}`);
                    await handler(messageContent);
                    this.channel.ack(msg);
                    console.log(`✅ Message processed successfully from ${queueName}`);
                }
                catch (error) {
                    console.error(`❌ Error processing message from ${queueName}:`, error);
                    this.channel.ack(msg);
                }
            });
            console.log(`👂 Listening for messages on queue: ${queueName}`);
        }
        catch (error) {
            console.error(`❌ Failed to consume queue ${queueName}:`, error);
        }
    }
    isHealthy() {
        return this.isConnected && this.connection !== null && this.channel !== null;
    }
    async close() {
        try {
            if (this.channel) {
                await this.channel.close();
            }
            if (this.connection) {
                await this.connection.close();
            }
            this.isConnected = false;
            console.log('✅ RabbitMQ connection closed');
        }
        catch (error) {
            console.error('❌ Error closing RabbitMQ connection:', error);
        }
    }
}
exports.rabbitmq = new RabbitMQService();
class QueueService {
    static async generateLesson(message) {
        return exports.rabbitmq.sendToQueue(exports.QUEUES.LESSON_GENERATION, message);
    }
    static async syncProgress(message) {
        return exports.rabbitmq.sendToQueue(exports.QUEUES.PROGRESS_SYNC, message);
    }
    static async sendEmailNotification(message) {
        return exports.rabbitmq.sendToQueue(exports.QUEUES.EMAIL_NOTIFICATIONS, message);
    }
    static async scheduleBackgroundTask(task) {
        return exports.rabbitmq.sendToQueue(exports.QUEUES.BACKGROUND_TASKS, task);
    }
}
exports.QueueService = QueueService;
exports.default = exports.rabbitmq;
//# sourceMappingURL=rabbitmq.js.map