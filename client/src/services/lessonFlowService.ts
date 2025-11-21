import * as api from './fetchApi';
import { 
  LessonMetadata, 
  LessonContent, 
  LessonProgress, 
  LessonPath, 
  AILessonRequest, 
  LessonRecommendation,
  LessonType,
  DifficultyLevel,
  LessonCategory
} from '../types/lessons';

export class LessonFlowService {
  
  // ==================== LESSON DISCOVERY ====================
  
  /**
   * Get personalized lesson recommendations based on user progress and preferences
   */
  async getPersonalizedRecommendations(userId: string): Promise<LessonRecommendation[]> {
    try {
      const response = await api.get<LessonRecommendation[]>(`/lessons/recommendations/${userId}`);
      return response;
    } catch (error) {
      console.error('Failed to get recommendations:', error);
      return [];
    }
  }

  /**
   * Get available lesson paths for a specific category and difficulty
   */
  async getLessonPaths(category?: LessonCategory, difficulty?: DifficultyLevel): Promise<LessonPath[]> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (difficulty) params.append('difficulty', difficulty);
    
    try {
      const response = await api.get<LessonPath[]>(`/lessons/paths?${params.toString()}`);
      return response;
    } catch (error) {
      console.error('Failed to get lesson paths:', error);
      return [];
    }
  }

  /**
   * Search lessons by various criteria
   */
  async searchLessons(query: {
    search?: string;
    category?: LessonCategory;
    difficulty?: DifficultyLevel;
    type?: LessonType;
    tags?: string[];
    duration?: { min?: number; max?: number };
  }): Promise<LessonMetadata[]> {
    try {
      const response = await api.post<LessonMetadata[]>('/lessons/search', query);
      return response;
    } catch (error) {
      console.error('Failed to search lessons:', error);
      return [];
    }
  }

  // ==================== AI LESSON GENERATION ====================

  /**
   * Generate a new AI lesson based on user requirements
   */
  async generateAILesson(request: AILessonRequest): Promise<{ lesson: LessonMetadata; content: LessonContent } | null> {
    try {
      const response = await api.postFull<{ success: boolean; data: { lesson: LessonMetadata; content: LessonContent } }>('/lessons/generate-ai', request);
      
      if (response.success && response.data) {
        return response.data;
      }
      return null;
    } catch (error) {
      console.error('Failed to generate AI lesson:', error);
      return null;
    }
  }

  /**
   * Generate lesson based on user's weak areas
   */
  async generateTargetedLesson(userId: string, weakAreas: string[]): Promise<{ lesson: LessonMetadata; content: LessonContent } | null> {
    try {
      const userProgress = await this.getUserProgress(userId);
      const userProfile = await this.getUserLearningProfile(userId);
      
      const request: AILessonRequest = {
        topic: `Targeted practice for: ${weakAreas.join(', ')}`,
        difficulty: userProfile.currentLevel,
        category: this.categorizeWeakAreas(weakAreas),
        userLevel: userProfile.proficiencyLevel,
        userInterests: userProfile.interests,
        weakAreas,
        preferredStyle: userProfile.learningStyle,
        duration: 15 // Default 15 minutes
      };

      return await this.generateAILesson(request);
    } catch (error) {
      console.error('Failed to generate targeted lesson:', error);
      return null;
    }
  }

  /**
   * Generate conversation-based lesson from real conversation data
   */
  async generateConversationLesson(conversationId: string): Promise<{ lesson: LessonMetadata; content: LessonContent } | null> {
    try {
      const response = await api.postFull<{ success: boolean; data: { lesson: LessonMetadata; content: LessonContent } }>('/lessons/generate-from-conversation', {
        conversationId
      });
      
      if (response.success && response.data) {
        return response.data;
      }
      return null;
    } catch (error) {
      console.error('Failed to generate conversation lesson:', error);
      return null;
    }
  }

  // ==================== LESSON CONTENT & PROGRESS ====================

  /**
   * Get full lesson content
   */
  async getLessonContent(lessonId: string): Promise<LessonContent | null> {
    try {
      const response = await api.get<LessonContent>(`/lessons/${lessonId}/content`);
      return response;
    } catch (error) {
      console.error('Failed to get lesson content:', error);
      return null;
    }
  }

  /**
   * Get user's progress for a specific lesson
   */
  async getLessonProgress(lessonId: string, userId: string): Promise<LessonProgress | null> {
    try {
      const response = await api.get<LessonProgress>(`/lessons/${lessonId}/progress/${userId}`);
      return response;
    } catch (error) {
      console.error('Failed to get lesson progress:', error);
      return null;
    }
  }

  /**
   * Update lesson progress
   */
  async updateLessonProgress(progress: Partial<LessonProgress>): Promise<boolean> {
    try {
      await api.put(`/lessons/${progress.lessonId}/progress`, progress);
      return true;
    } catch (error) {
      console.error('Failed to update lesson progress:', error);
      return false;
    }
  }

  /**
   * Complete a lesson and get next recommendations
   */
  async completeLesson(lessonId: string, userId: string, finalScore: number): Promise<{
    success: boolean;
    nextRecommendations: LessonRecommendation[];
    achievements?: string[];
  }> {
    try {
      const response = await api.postFull<{
        success: boolean;
        data?: {
          nextRecommendations: LessonRecommendation[];
          achievements?: string[];
        }
      }>(`/lessons/${lessonId}/complete`, {
        userId,
        finalScore,
        completedAt: new Date()
      });

      if (response.success) {
        return {
          success: true,
          nextRecommendations: response.data?.nextRecommendations || [],
          achievements: response.data?.achievements
        };
      }
      return { success: false, nextRecommendations: [] };
    } catch (error) {
      console.error('Failed to complete lesson:', error);
      return { success: false, nextRecommendations: [] };
    }
  }

  // ==================== ADAPTIVE LEARNING ====================

  /**
   * Get adaptive lesson modifications based on user performance
   */
  async getAdaptiveLessonModifications(lessonId: string, userId: string): Promise<any> {
    try {
      const response = await api.get<any>(`/lessons/${lessonId}/adaptive/${userId}`);
      return response;
    } catch (error) {
      console.error('Failed to get adaptive modifications:', error);
      return null;
    }
  }

  /**
   * Request lesson difficulty adjustment
   */
  async adjustLessonDifficulty(lessonId: string, userId: string, adjustment: 'easier' | 'harder'): Promise<LessonContent | null> {
    try {
      const response = await api.post<LessonContent>(`/lessons/${lessonId}/adjust-difficulty`, {
        userId,
        adjustment
      });
      return response;
    } catch (error) {
      console.error('Failed to adjust lesson difficulty:', error);
      return null;
    }
  }

  // ==================== USER LEARNING ANALYTICS ====================

  /**
   * Get comprehensive user progress across all lessons
   */
  async getUserProgress(userId: string): Promise<{
    totalLessons: number;
    completedLessons: number;
    averageScore: number;
    timeSpent: number;
    currentStreak: number;
    weakAreas: string[];
    strongAreas: string[];
    progressByCategory: Record<LessonCategory, number>;
  }> {
    try {
      const response = await api.get<any>(`/users/${userId}/learning-progress`);
      return response;
    } catch (error) {
      console.error('Failed to get user progress:', error);
      return {
        totalLessons: 0,
        completedLessons: 0,
        averageScore: 0,
        timeSpent: 0,
        currentStreak: 0,
        weakAreas: [],
        strongAreas: [],
        progressByCategory: {} as Record<LessonCategory, number>
      };
    }
  }

  /**
   * Get user learning profile and preferences
   */
  async getUserLearningProfile(userId: string): Promise<{
    proficiencyLevel: string;
    currentLevel: DifficultyLevel;
    interests: string[];
    learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
    preferredDuration: number;
    goals: string[];
  }> {
    try {
      const response = await api.get<any>(`/users/${userId}/learning-profile`);
      return response;
    } catch (error) {
      console.error('Failed to get user learning profile:', error);
      return {
        proficiencyLevel: 'Beginner',
        currentLevel: 'beginner',
        interests: [],
        learningStyle: 'mixed',
        preferredDuration: 15,
        goals: []
      };
    }
  }

  // ==================== LESSON FLOW ORCHESTRATION ====================

  /**
   * Get the next lesson in a learning path
   */
  async getNextLessonInPath(pathId: string, userId: string): Promise<LessonMetadata | null> {
    try {
      const response = await api.get<LessonMetadata>(`/lesson-paths/${pathId}/next/${userId}`);
      return response;
    } catch (error) {
      console.error('Failed to get next lesson in path:', error);
      return null;
    }
  }

  /**
   * Create a personalized learning path
   */
  async createPersonalizedPath(userId: string, goals: string[], timeCommitment: number): Promise<LessonPath | null> {
    try {
      const response = await api.post<LessonPath>('/lesson-paths/create-personalized', {
        userId,
        goals,
        timeCommitment
      });
      return response;
    } catch (error) {
      console.error('Failed to create personalized path:', error);
      return null;
    }
  }

  /**
   * Get daily lesson recommendations
   */
  async getDailyRecommendations(userId: string): Promise<{
    reviewLessons: LessonMetadata[];
    newLessons: LessonMetadata[];
    practiceExercises: any[];
    estimatedTime: number;
  }> {
    try {
      const response = await api.get<any>(`/users/${userId}/daily-recommendations`);
      return response;
    } catch (error) {
      console.error('Failed to get daily recommendations:', error);
      return {
        reviewLessons: [],
        newLessons: [],
        practiceExercises: [],
        estimatedTime: 0
      };
    }
  }

  // ==================== HELPER METHODS ====================

  private categorizeWeakAreas(weakAreas: string[]): LessonCategory {
    // Simple categorization logic - can be enhanced
    const grammarKeywords = ['grammar', 'tense', 'verb', 'noun', 'adjective'];
    const vocabularyKeywords = ['vocabulary', 'word', 'meaning', 'synonym'];
    const pronunciationKeywords = ['pronunciation', 'accent', 'sound', 'phonetic'];
    
    for (const area of weakAreas) {
      const lowerArea = area.toLowerCase();
      if (grammarKeywords.some(keyword => lowerArea.includes(keyword))) {
        return 'grammar';
      }
      if (vocabularyKeywords.some(keyword => lowerArea.includes(keyword))) {
        return 'vocabulary';
      }
      if (pronunciationKeywords.some(keyword => lowerArea.includes(keyword))) {
        return 'pronunciation';
      }
    }
    
    return 'conversation'; // Default fallback
  }

  /**
   * Calculate lesson difficulty based on user performance
   */
  calculateOptimalDifficulty(userProgress: any): DifficultyLevel {
    const averageScore = userProgress.averageScore || 0;
    const completionRate = userProgress.completedLessons / userProgress.totalLessons || 0;
    
    if (averageScore >= 85 && completionRate >= 0.8) {
      return 'advanced';
    } else if (averageScore >= 70 && completionRate >= 0.6) {
      return 'intermediate';
    } else {
      return 'beginner';
    }
  }

  /**
   * Generate lesson flow based on user's current state
   */
  async generateOptimalLessonFlow(userId: string): Promise<{
    immediate: LessonRecommendation[];
    shortTerm: LessonRecommendation[];
    longTerm: LessonRecommendation[];
  }> {
    try {
      const [userProgress, userProfile, recommendations] = await Promise.all([
        this.getUserProgress(userId),
        this.getUserLearningProfile(userId),
        this.getPersonalizedRecommendations(userId)
      ]);

      // Categorize recommendations by priority and timeline
      const immediate = recommendations.filter(r => r.priority === 'high').slice(0, 3);
      const shortTerm = recommendations.filter(r => r.priority === 'medium').slice(0, 5);
      const longTerm = recommendations.filter(r => r.priority === 'low').slice(0, 10);

      return { immediate, shortTerm, longTerm };
    } catch (error) {
      console.error('Failed to generate optimal lesson flow:', error);
      return { immediate: [], shortTerm: [], longTerm: [] };
    }
  }
}

export const lessonFlowService = new LessonFlowService();