// Shared types between frontend and backend

export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type PlanType = 'FREE' | 'PLUS' | 'PRO';

export interface User {
  id: number;
  email: string;
  name: string;
  targetLanguage: string;
  proficiencyLevel: ProficiencyLevel;
  createdAt: string;
}

export interface UserSubscription {
  id: number;
  planType: PlanType;
  status: string;
  currentPeriodEnd?: string;
}

export interface Lesson {
  id: number;
  title: string;
  description?: string;
  language: string;
  difficultyLevel: ProficiencyLevel;
  content: LessonContent;
  createdAt: string;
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

export interface UserProgress {
  id: number;
  lessonId: number;
  completed: boolean;
  score: number;
  completedAt?: string;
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

export interface UserReward {
  id: number;
  action: string;
  points: number;
  description?: string;
  earnedAt: string;
}

export interface UserStreak {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate?: string;
}

export interface VoiceSession {
  id: number;
  textPrompt: string;
  pronunciationScore?: number;
  feedback?: string;
  createdAt: string;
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

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  email: string;
  password: string;
  confirmPassword: string;
  name: string;
  targetLanguage: string;
  proficiencyLevel: ProficiencyLevel;
}

// Redux state types
export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface LessonState {
  lessons: Lesson[];
  currentLesson: Lesson | null;
  progress: UserProgress[];
  isLoading: boolean;
  error: string | null;
}

export interface ConversationState {
  messages: ConversationMessage[];
  isLoading: boolean;
  error: string | null;
}

export interface RewardState {
  rewards: UserReward[];
  totalPoints: number;
  streak: UserStreak;
  isLoading: boolean;
  error: string | null;
}