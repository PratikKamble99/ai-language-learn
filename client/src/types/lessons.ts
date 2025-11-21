// Comprehensive lesson system types

export type LessonType = 'manual' | 'ai_generated' | 'adaptive' | 'personalized';
export type LessonCategory = 'grammar' | 'vocabulary' | 'conversation' | 'pronunciation' | 'listening' | 'reading' | 'writing';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type LessonStatus = 'not_started' | 'in_progress' | 'completed' | 'mastered';

export interface LessonMetadata {
  id: string;
  title: string;
  description: string;
  type: LessonType;
  category: LessonCategory;
  difficulty: DifficultyLevel;
  estimatedDuration: number; // in minutes
  prerequisites?: string[]; // lesson IDs
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: 'system' | 'ai' | string; // user ID for manual lessons
}

export interface LessonContent {
  introduction: string;
  objectives: string[];
  sections: LessonSection[];
  exercises: Exercise[];
  summary: string;
  nextSteps?: string[];
}

export interface LessonSection {
  id: string;
  title: string;
  type: 'explanation' | 'example' | 'practice' | 'quiz';
  content: string;
  media?: MediaContent[];
  interactiveElements?: InteractiveElement[];
}

export interface MediaContent {
  type: 'audio' | 'video' | 'image';
  url: string;
  caption?: string;
  transcript?: string;
}

export interface InteractiveElement {
  type: 'highlight' | 'tooltip' | 'popup' | 'animation';
  trigger: string;
  content: string;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation: string;
  hints?: string[];
  points: number;
  timeLimit?: number;
}

export type ExerciseType = 
  | 'multiple_choice'
  | 'fill_blank'
  | 'drag_drop'
  | 'speaking'
  | 'listening'
  | 'translation'
  | 'sentence_building'
  | 'pronunciation'
  | 'conversation';

export interface LessonProgress {
  lessonId: string;
  userId: string;
  status: LessonStatus;
  completionPercentage: number;
  score?: number;
  timeSpent: number; // in seconds
  exerciseResults: ExerciseResult[];
  startedAt: Date;
  completedAt?: Date;
  lastAccessedAt: Date;
  attempts: number;
}

export interface ExerciseResult {
  exerciseId: string;
  isCorrect: boolean;
  userAnswer: string | string[];
  timeSpent: number;
  hintsUsed: number;
  attempts: number;
}

export interface LessonPath {
  id: string;
  name: string;
  description: string;
  category: LessonCategory;
  difficulty: DifficultyLevel;
  lessons: string[]; // lesson IDs in order
  isAdaptive: boolean;
  estimatedDuration: number; // total duration in hours
}

export interface AILessonRequest {
  topic: string;
  difficulty: DifficultyLevel;
  category: LessonCategory;
  userLevel: string;
  userInterests: string[];
  weakAreas: string[];
  preferredStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
  duration: number; // desired duration in minutes
}

export interface LessonRecommendation {
  lessonId: string;
  reason: string;
  confidence: number; // 0-1
  priority: 'high' | 'medium' | 'low';
  adaptations?: LessonAdaptation[];
}

export interface LessonAdaptation {
  type: 'difficulty' | 'pace' | 'content' | 'exercises';
  description: string;
  changes: any;
}