import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../config/database';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get next lesson in a path for a user
router.get('/:pathId/next/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { pathId, userId } = req.params;

    // For now, return a mock response since we don't have the full lesson path system yet
    // In a full implementation, this would:
    // 1. Get the user's progress in the path
    // 2. Find the next uncompleted lesson
    // 3. Return the lesson metadata

    // Get user's completed lessons
    const userProgress = await prisma.userProgress.findMany({
      where: { 
        userId: parseInt(userId),
        completed: true
      },
      include: { lesson: true }
    });

    const completedLessonIds = userProgress.map(p => p.lessonId);

    // Get next available lesson (simplified logic)
    const nextLesson = await prisma.lesson.findFirst({
      where: {
        id: { notIn: completedLessonIds }
      },
      orderBy: { id: 'asc' }
    });

    if (!nextLesson) {
      res.status(404).json({ success: false, error: 'No more lessons in path' });
      return;
    }

    const response: ApiResponse = {
      success: true,
      data: {
        id: nextLesson.id.toString(),
        title: nextLesson.title,
        description: nextLesson.description,
        category: nextLesson.category || 'general',
        difficulty: nextLesson.difficultyLevel.toLowerCase(),
        estimatedDuration: nextLesson.estimatedDuration,
        type: nextLesson.type || 'manual',
        tags: [],
        createdAt: nextLesson.createdAt
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Create personalized learning path
router.post('/create-personalized', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { userId, goals, timeCommitment } = req.body;

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    // Get user's current progress and preferences
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) },
      include: {
        progress: {
          include: { lesson: true }
        }
      }
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Create a personalized path based on goals and current level
    const personalizedPath = {
      id: `personalized-${userId}-${Date.now()}`,
      name: `Personalized Path for ${user.name}`,
      description: `Custom learning path based on your goals: ${goals.join(', ')}`,
      category: 'mixed',
      difficulty: user.proficiencyLevel.toLowerCase(),
      isAdaptive: true,
      estimatedDuration: timeCommitment, // in hours
      lessons: [], // Would be populated with actual lesson selection logic
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const response: ApiResponse = {
      success: true,
      data: personalizedPath
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;