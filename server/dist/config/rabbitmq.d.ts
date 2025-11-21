export declare const QUEUES: {
    readonly LESSON_GENERATION: "lesson_generation";
    readonly PROGRESS_SYNC: "progress_sync";
    readonly EMAIL_NOTIFICATIONS: "email_notifications";
    readonly BACKGROUND_TASKS: "background_tasks";
};
declare class RabbitMQService {
    private connection;
    private channel;
    private isConnected;
    constructor();
    connect(): Promise<void>;
    private setupQueues;
    sendToQueue(queueName: string, message: any): Promise<boolean>;
    consumeQueue(queueName: string, handler: (message: any) => Promise<void>): Promise<void>;
    isHealthy(): boolean;
    close(): Promise<void>;
}
export declare const rabbitmq: RabbitMQService;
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
export declare class QueueService {
    static generateLesson(message: LessonGenerationMessage): Promise<boolean>;
    static syncProgress(message: ProgressSyncMessage): Promise<boolean>;
    static sendEmailNotification(message: EmailNotificationMessage): Promise<boolean>;
    static scheduleBackgroundTask(task: any): Promise<boolean>;
}
export default rabbitmq;
//# sourceMappingURL=rabbitmq.d.ts.map