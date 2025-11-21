import { Request } from 'express';
import { ProficiencyLevel, PlanType } from '@prisma/client';

// Extend Express Request type to include user
export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    name: string;
    targetLanguage: string;
    proficiencyLevel: ProficiencyLevel;
  };
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// User types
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

// Lesson types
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

// Conversation types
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

// Voice session types
export interface VoiceAnalysis {
  pronunciationScore: number;
  feedback: string;
  detectedText?: string;
}

// Reward types
export interface RewardAction {
  action: string;
  points: number;
  description?: string;
}

// Subscription types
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

// Analytics types
export interface UserAnalytics {
  totalLessonsCompleted: number;
  totalTimeSpent: number; // in minutes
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