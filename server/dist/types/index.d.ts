import { Request } from 'express';
import { ProficiencyLevel, PlanType } from '@prisma/client';
export interface AuthenticatedRequest extends Request {
    user?: {
        id: number;
        email: string;
        name: string;
        targetLanguage: string;
        proficiencyLevel: ProficiencyLevel;
    };
}
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface CreateUserData {
    email: string;
    password: string;
    name: string;
    targetLanguage: string;
    proficiencyLevel: ProficiencyLevel;
}
export interface LoginData {
    email: string;
    password: string;
}
export interface LessonContent {
    vocabulary: VocabularyItem[];
    examples: string[];
    exercises: Exercise[];
}
export interface VocabularyItem {
    word: string;
    translation: string;
    pronunciation?: string;
    example?: string;
}
export interface Exercise {
    type: 'multiple_choice' | 'fill_blank' | 'translation' | 'pronunciation';
    question: string;
    options?: string[];
    correctAnswer: string;
    explanation?: string;
}
export interface ConversationMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    corrections?: GrammarCorrection[];
}
export interface GrammarCorrection {
    original: string;
    corrected: string;
    explanation: string;
}
export interface VoiceAnalysis {
    pronunciationScore: number;
    feedback: string;
    detectedText?: string;
}
export interface RewardAction {
    action: string;
    points: number;
    description?: string;
}
export interface SubscriptionPlan {
    type: PlanType;
    price: number;
    features: string[];
    limits: {
        dailyLessons?: number;
        conversationMinutes?: number;
        voiceSessions?: number;
    };
}
export interface UserAnalytics {
    totalLessonsCompleted: number;
    totalTimeSpent: number;
    vocabularyLearned: number;
    currentStreak: number;
    longestStreak: number;
    averagePronunciationScore: number;
    weeklyProgress: {
        date: string;
        lessonsCompleted: number;
        timeSpent: number;
    }[];
}
//# sourceMappingURL=index.d.ts.map