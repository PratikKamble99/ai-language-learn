import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth';
import { openaiService } from '../services/openai';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../config/database';
// import { 
//   lessonContentCache, 
//   searchCache, 
//   CacheInvalidation 
// } from '../middleware/cache';
// import { QueueService } from '../config/rabbitmq';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const lessonSearchSchema = z.object({
  search: z.string().optional(),
  category: z.enum(['grammar', 'vocabulary', 'conversation', 'pronunciation', 'listening', 'reading', 'writing']).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  type: z.enum(['manual', 'ai_generated', 'adaptive', 'personalized']).optional(),
  tags: z.array(z.string()).optional(),
  duration: z.object({
    min: z.number().optional(),
    max: z.number().optional()
  }).optional()
});

const aiLessonRequestSchema = z.object({
  topic: z.string().min(1),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  category: z.enum(['grammar', 'vocabulary', 'conversation', 'pronunciation', 'listening', 'reading', 'writing']),
  userLevel: z.string(),
  userInterests: z.array(z.string()).default([]),
  weakAreas: z.array(z.string()).default([]),
  preferredStyle: z.enum(['visual', 'auditory', 'kinesthetic', 'mixed']).default('mixed'),
  duration: z.number().min(5).max(60).default(15)
});

const lessonProgressSchema = z.object({
  lessonId: z.string(),
  completionPercentage: z.number().min(0).max(100),
  score: z.number().min(0).max(100).optional(),
  timeSpent: z.number().min(0),
  exerciseResults: z.array(z.object({
    exerciseId: z.string(),
    isCorrect: z.boolean(),
    userAnswer: z.union([z.string(), z.array(z.string())]),
    timeSpent: z.number(),
    hintsUsed: z.number().default(0),
    attempts: z.number().default(1)
  })).default([])
});

// Get all lessons with filtering (with caching)
router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { category, difficulty, type, limit = 20, offset = 0 } = req.query;

    const where: any = {};
    if (category) where.category = category;
    if (difficulty) where.difficultyLevel = difficulty;
    if (type) where.type = type;

    const lessons = await prisma.lesson.findMany({
      where,
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { progress: true }
        }
      }
    });

    const response: ApiResponse = {
      success: true,
      data: lessons
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Search lessons (with caching)
router.post('/search', async (req: AuthenticatedRequest, res, next) => {
  try {
    const searchParams = lessonSearchSchema.parse(req.body);

    const where: any = {};
    
    if (searchParams.search) {
      where.OR = [
        { title: { contains: searchParams.search, mode: 'insensitive' } },
        { description: { contains: searchParams.search, mode: 'insensitive' } }
      ];
    }
    
    if (searchParams.category) where.category = searchParams.category;
    if (searchParams.difficulty) where.difficultyLevel = searchParams.difficulty;
    if (searchParams.type) where.type = searchParams.type;
    
    if (searchParams.duration) {
      if (searchParams.duration.min) where.estimatedDuration = { gte: searchParams.duration.min };
      if (searchParams.duration.max) {
        where.estimatedDuration = { 
          ...where.estimatedDuration,
          lte: searchParams.duration.max 
        };
      }
    }

    const lessons = await prisma.lesson.findMany({
      where,
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { progress: true }
        }
      }
    });

    const response: ApiResponse = {
      success: true,
      data: lessons
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get personalized recommendations
router.get('/recommendations/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { userId } = req.params;

    // Get user profile and progress
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) },
      include: {
        progress: {
          include: { lesson: true },
          orderBy: { createdAt: 'desc' },
          take: 20
        },
        conversations: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Analyze user performance
    const completedLessons = user.progress
      .filter((p: any) => p.completed === true)
      .map((p: any) => p.lesson.id.toString());

    const averageScore = user.progress.length > 0
      ? user.progress.reduce((sum: number, p: any) => sum + (p.score || 0), 0) / user.progress.length
      : 0;

    // Identify weak areas based on low scores
    const weakAreas = user.progress
      .filter((p: any) => (p.score || 0) < 70)
      .map((p: any) => p.lesson.category || 'general')
      .filter((category: string, index: number, self: string[]) => self.indexOf(category) === index);

    // Identify strong areas
    const strongAreas = user.progress
      .filter((p: any) => (p.score || 0) >= 85)
      .map((p: any) => p.lesson.category || 'general')
      .filter((category: string, index: number, self: string[]) => self.indexOf(category) === index);

    // Get available lessons from database
    const availableLessons = await prisma.lesson.findMany({
      where: {
        id: {
          notIn: completedLessons.map((id: string) => parseInt(id))
        }
      },
      take: 10
    });

    // Generate AI recommendations or use database lessons
    let recommendations: any[] = [];
    
    if (availableLessons.length > 0) {
      // Use actual lessons from database
      recommendations = availableLessons.map((lesson: any) => ({
        lessonId: lesson.id.toString(),
        title: lesson.title,
        category: lesson.category,
        difficulty: lesson.difficultyLevel.toLowerCase(),
        priority: 'high',
        reason: `Recommended based on your ${user.proficiencyLevel} level`,
        confidence: 0.85,
        estimatedDuration: lesson.estimatedDuration,
        focusAreas: [lesson.category],
        adaptations: []
      }));
    } else {
      // Fallback: Try AI recommendations
      const userProfile = {
        userId,
        proficiencyLevel: user.proficiencyLevel,
        completedLessons,
        weakAreas,
        strongAreas,
        interests: [],
        learningGoals: [],
        recentPerformance: user.progress.slice(0, 5)
      };

      try {
        recommendations = await openaiService.generatePersonalizedRecommendations(userProfile);
        // Map AI recommendations to actual lesson IDs if they exist
        recommendations = recommendations.map((rec: any) => ({
          ...rec,
          lessonId: availableLessons[0]?.id.toString() || '1' // Use first available lesson or default
        }));
      } catch (error) {
        console.error('AI recommendations failed:', error);
        recommendations = [];
      }
    }

    const response: ApiResponse = {
      success: true,
      data: recommendations
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Generate AI lesson
router.post('/generate-ai', async (req: AuthenticatedRequest, res, next) => {
  try {
    const request = aiLessonRequestSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Queue lesson generation for background processing (disabled)
    // const queued = await QueueService.generateLesson({
    //   userId: req.user.id,
    //   topic: request.topic,
    //   difficulty: request.difficulty,
    //   category: request.category
    // });
    const queued = false; // Temporarily disabled

    if (!queued) {
      // Fallback to synchronous generation if queue is not available
      const generatedLesson = await openaiService.generateAdvancedLesson(request);

      // Save lesson to database
      const lesson = await prisma.lesson.create({
        data: {
          title: generatedLesson.metadata.title,
          description: generatedLesson.metadata.description,
          language: 'English',
          difficultyLevel: request.difficulty === 'beginner' ? 'Beginner' : 
                          request.difficulty === 'intermediate' ? 'Intermediate' : 'Advanced',
          category: request.category,
          type: 'ai_generated',
          estimatedDuration: request.duration,
          content: generatedLesson.content
        }
      });

      // Invalidate search cache (disabled)
      // await CacheInvalidation.invalidateSearchCache();

      const response: ApiResponse = {
        success: true,
        data: {
          lesson: {
            id: lesson.id.toString(),
            title: lesson.title,
            description: lesson.description,
            type: 'ai_generated',
            category: request.category,
            difficulty: lesson.difficultyLevel,
            estimatedDuration: lesson.estimatedDuration,
            tags: generatedLesson.metadata.tags || [],
            createdAt: lesson.createdAt,
            createdBy: 'ai'
          },
          content: generatedLesson.content
        }
      };

      return res.json(response);
    }

    // Return queued response
    const response: ApiResponse = {
      success: true,
      data: {
        message: 'Lesson generation queued successfully',
        status: 'processing',
        estimatedTime: '2-3 minutes'
      }
    };

    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

// Get lesson content (with caching)
router.get('/:lessonId/content', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { lessonId } = req.params;

    const lessonIdNum = parseInt(lessonId);
    if (isNaN(lessonIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid lesson ID' });
      return;
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonIdNum }
    });

    if (!lesson) {
      res.status(404).json({ success: false, error: 'Lesson not found' });
      return;
    }

    const response: ApiResponse = {
      success: true,
      data: lesson.content
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get user progress for a lesson
router.get('/:lessonId/progress/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { lessonId, userId } = req.params;

    // Validate parameters
    const lessonIdNum = parseInt(lessonId);
    const userIdNum = parseInt(userId);

    if (isNaN(lessonIdNum) || isNaN(userIdNum)) {
      res.status(400).json({ 
        success: false, 
        error: 'Invalid lesson ID or user ID' 
      });
      return;
    }

    const progress = await prisma.userProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: userIdNum,
          lessonId: lessonIdNum
        }
      }
    });

    const response: ApiResponse = {
      success: true,
      data: progress
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Update lesson progress
router.put('/:lessonId/progress', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { lessonId } = req.params;
    const progressData = lessonProgressSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const lessonIdNum = parseInt(lessonId);
    if (isNaN(lessonIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid lesson ID' });
      return;
    }

    const progress = await prisma.userProgress.upsert({
      where: {
        userId_lessonId: {
          userId: req.user.id,
          lessonId: lessonIdNum
        }
      },
      update: {
        score: progressData.score,
        completed: progressData.completionPercentage === 100,
        ...(progressData.completionPercentage === 100 && {
          completedAt: new Date()
        })
      },
      create: {
        userId: req.user.id,
        lessonId: lessonIdNum,
        completed: progressData.completionPercentage === 100,
        score: progressData.score || 0,
        ...(progressData.completionPercentage === 100 && {
          completedAt: new Date()
        })
      }
    });

    // Queue progress sync for background processing (disabled)
    // await QueueService.syncProgress({
    //   userId: req.user.id,
    //   lessonId: lessonIdNum,
    //   progress: {
    //     completionPercentage: progressData.completionPercentage,
    //     score: progressData.score,
    //     timeSpent: progressData.timeSpent,
    //     exerciseResults: progressData.exerciseResults
    //   }
    // });

    // Invalidate related caches (disabled)
    // await CacheInvalidation.invalidateSearchCache();

    const response: ApiResponse = {
      success: true,
      data: progress
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Complete lesson and get recommendations
router.post('/:lessonId/complete', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { lessonId } = req.params;
    const { finalScore } = req.body;

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const lessonIdNum = parseInt(lessonId);
    if (isNaN(lessonIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid lesson ID' });
      return;
    }

    // Update lesson progress
    await prisma.userProgress.upsert({
      where: {
        userId_lessonId: {
          userId: req.user.id,
          lessonId: lessonIdNum
        }
      },
      update: {
        completed: true,
        score: finalScore,
        completedAt: new Date()
      },
      create: {
        userId: req.user.id,
        lessonId: lessonIdNum,
        completed: true,
        score: finalScore,
        completedAt: new Date()
      }
    });

    // Generate next recommendations
    const recommendations = await openaiService.generatePersonalizedRecommendations({
      userId: req.user.id.toString(),
      proficiencyLevel: req.user.proficiencyLevel,
      completedLessons: [lessonId],
      weakAreas: [],
      strongAreas: [],
      interests: [],
      learningGoals: [],
      recentPerformance: []
    });

    // Check for achievements (simplified)
    const achievements = [];
    const userProgress = await prisma.userProgress.count({
      where: { userId: req.user.id, completed: true }
    });

    if (userProgress === 1) achievements.push('First Lesson Completed!');
    if (userProgress === 10) achievements.push('Dedicated Learner - 10 Lessons!');
    if (finalScore >= 90) achievements.push('Perfect Score!');

    const response: ApiResponse = {
      success: true,
      data: {
        nextRecommendations: recommendations,
        achievements
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Adjust lesson difficulty
router.post('/:lessonId/adjust-difficulty', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { lessonId } = req.params;
    const { adjustment } = req.body; // 'easier' or 'harder'

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const lessonIdNum = parseInt(lessonId);
    if (isNaN(lessonIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid lesson ID' });
      return;
    }

    // Get lesson content
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonIdNum }
    });

    if (!lesson) {
      res.status(404).json({ success: false, error: 'Lesson not found' });
      return;
    }

    // Get user performance data
    const userProgress = await prisma.userProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: req.user.id,
          lessonId: lessonIdNum
        }
      }
    });

    const performanceData = {
      averageScore: userProgress?.score || 0,
      completionRate: userProgress?.completed ? 100 : 0,
      timeSpent: 0, // Not available in current schema
      commonMistakes: [] // Not available in current schema
    };

    // Adapt lesson content
    const adaptedContent = await openaiService.adaptLessonDifficulty(
      lesson.content,
      adjustment,
      performanceData
    );

    const response: ApiResponse = {
      success: true,
      data: adaptedContent
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get lesson paths
router.get('/paths', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { category, difficulty } = req.query;

    const where: any = {};
    if (category) where.category = category;
    if (difficulty) where.difficulty = difficulty;

    // For now, return mock lesson paths since we don't have the full schema yet
    const mockPaths = [
      {
        id: '1',
        name: 'English Grammar Fundamentals',
        description: 'Master the basics of English grammar',
        category: 'grammar',
        difficulty: 'beginner',
        estimatedDuration: 120, // 2 hours
        lessons: []
      },
      {
        id: '2',
        name: 'Conversational English',
        description: 'Learn practical conversation skills',
        category: 'conversation',
        difficulty: 'intermediate',
        estimatedDuration: 180, // 3 hours
        lessons: []
      }
    ];

    const response: ApiResponse = {
      success: true,
      data: mockPaths
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Generate lesson from conversation
router.post('/generate-from-conversation', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { conversationId } = req.body;

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Get conversation data
    const conversation = await prisma.conversationSession.findUnique({
      where: { id: parseInt(conversationId) }
    });

    if (!conversation) {
      res.status(404).json({ success: false, error: 'Conversation not found' });
      return;
    }

    // Generate lesson based on conversation
    const generatedLesson = await openaiService.generateLessonFromConversation(conversation);

    // Save lesson to database
    const lesson = await prisma.lesson.create({
      data: {
        title: generatedLesson.metadata.title,
        description: generatedLesson.metadata.description,
        language: 'English',
        difficultyLevel: 'Intermediate', // Default
        category: 'conversation',
        type: 'ai_generated',
        estimatedDuration: 15,
        content: generatedLesson.content
      }
    });

    const response: ApiResponse = {
      success: true,
      data: {
        lesson: {
          id: lesson.id.toString(),
          title: lesson.title,
          description: lesson.description,
          type: 'ai_generated',
          category: 'conversation',
          difficulty: lesson.difficultyLevel,
          estimatedDuration: lesson.estimatedDuration,
          tags: generatedLesson.metadata.tags || [],
          createdAt: lesson.createdAt,
          createdBy: 'ai'
        },
        content: generatedLesson.content
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get adaptive lesson modifications
router.get('/:lessonId/adaptive/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { lessonId, userId } = req.params;

    // Validate parameters
    const lessonIdNum = parseInt(lessonId);
    const userIdNum = parseInt(userId);

    if (isNaN(lessonIdNum) || isNaN(userIdNum)) {
      res.status(400).json({ 
        success: false, 
        error: 'Invalid lesson ID or user ID' 
      });
      return;
    }

    // Get user's performance on this lesson
    const userProgress = await prisma.userProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: userIdNum,
          lessonId: lessonIdNum
        }
      }
    });

    // Get lesson content
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonIdNum }
    });

    if (!lesson) {
      res.status(404).json({ success: false, error: 'Lesson not found' });
      return;
    }

    // Generate adaptive modifications based on performance
    const modifications = {
      difficultyAdjustment: userProgress?.score && userProgress.score < 70 ? 'easier' : 'maintain',
      suggestedExercises: [],
      focusAreas: userProgress?.score && userProgress.score < 70 ? ['review', 'practice'] : ['advance'],
      estimatedTime: lesson.estimatedDuration
    };

    const response: ApiResponse = {
      success: true,
      data: modifications
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get daily recommendations
router.get('/daily-recommendations/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { userId } = req.params;

    // Get user's recent activity
    const recentProgress = await prisma.userProgress.findMany({
      where: { userId: parseInt(userId) },
      include: { lesson: true },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Lessons that need review (completed but low score)
    const reviewLessons = recentProgress
      .filter(p => p.completed === true && (p.score || 0) < 80)
      .map(p => p.lesson)
      .slice(0, 3);

    // Get new lesson recommendations
    const recommendations = await openaiService.generatePersonalizedRecommendations({
      userId,
      proficiencyLevel: 'intermediate', // Would get from user
      completedLessons: recentProgress.map(p => p.lessonId.toString()),
      weakAreas: [],
      strongAreas: [],
      interests: [],
      learningGoals: [],
      recentPerformance: recentProgress.slice(0, 5)
    });

    const newLessons = recommendations.slice(0, 2);

    const response: ApiResponse = {
      success: true,
      data: {
        reviewLessons,
        newLessons,
        practiceExercises: [], // Could add specific exercises
        estimatedTime: (reviewLessons.length * 10) + (newLessons.length * 15)
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;