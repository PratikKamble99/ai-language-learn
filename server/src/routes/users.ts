import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../config/database';
import { cache } from '../middleware/cache';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get user learning progress
router.get('/:userId/learning-progress', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { userId } = req.params;

    const userIdNum = parseInt(userId);
    if (isNaN(userIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid user ID' });
      return;
    }

    // Get user's progress across all lessons
    const userProgress = await prisma.userProgress.findMany({
      where: { userId: userIdNum },
      include: { lesson: true }
    });

    const totalLessons = userProgress.length;
    const completedLessons = userProgress.filter(p => p.completed).length;
    const averageScore = totalLessons > 0 
      ? userProgress.reduce((sum, p) => sum + (p.score || 0), 0) / totalLessons 
      : 0;

    // Calculate progress by category
    const progressByCategory: Record<string, number> = {};
    const categoryStats: Record<string, { completed: number; total: number }> = {};

    userProgress.forEach(p => {
      const category = p.lesson.category || 'general';
      if (!categoryStats[category]) {
        categoryStats[category] = { completed: 0, total: 0 };
      }
      categoryStats[category].total++;
      if (p.completed) {
        categoryStats[category].completed++;
      }
    });

    Object.keys(categoryStats).forEach(category => {
      const stats = categoryStats[category];
      progressByCategory[category] = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0;
    });

    // Identify weak and strong areas
    const weakAreas = userProgress
      .filter(p => (p.score || 0) < 70)
      .map(p => p.lesson.category || 'general')
      .filter((category, index, self) => self.indexOf(category) === index);

    const strongAreas = userProgress
      .filter(p => (p.score || 0) >= 85)
      .map(p => p.lesson.category || 'general')
      .filter((category, index, self) => self.indexOf(category) === index);

    // Get user streak
    const userStreak = await prisma.userStreak.findUnique({
      where: { userId: userIdNum }
    });

    const response: ApiResponse = {
      success: true,
      data: {
        totalLessons,
        completedLessons,
        averageScore: Math.round(averageScore),
        timeSpent: 0, // Not available in current schema
        currentStreak: userStreak?.currentStreak || 0,
        weakAreas,
        strongAreas,
        progressByCategory
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get user learning profile
router.get('/:userId/learning-profile', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { userId } = req.params;

    const userIdNum = parseInt(userId);
    if (isNaN(userIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid user ID' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userIdNum }
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // For now, return default profile since we don't have user preferences table yet
    const profile = {
      proficiencyLevel: user.proficiencyLevel,
      currentLevel: user.proficiencyLevel.toLowerCase() as 'beginner' | 'intermediate' | 'advanced',
      interests: [], // Would come from user preferences
      learningStyle: 'mixed' as const,
      preferredDuration: 15,
      goals: [] // Would come from learning goals table
    };

    const response: ApiResponse = {
      success: true,
      data: profile
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get user stats for dashboard
router.get('/stats', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const userId = req.user.id;

    // Get user progress
    const userProgress = await prisma.userProgress.findMany({
      where: { userId },
      include: { lesson: true }
    });

    // Get user streak
    const userStreak = await prisma.userStreak.findUnique({
      where: { userId }
    });

    // Get user rewards
    const userRewards = await prisma.userReward.findMany({
      where: { userId },
      orderBy: { earnedAt: 'desc' }
    });

    // Calculate stats
    const totalLessons = userProgress.length;
    const completedLessons = userProgress.filter(p => p.completed).length;
    const totalPoints = userRewards.reduce((sum, reward) => sum + reward.points, 0);
    const averageScore = totalLessons > 0 
      ? Math.round(userProgress.reduce((sum, p) => sum + (p.score || 0), 0) / totalLessons)
      : 0;

    // Calculate weekly goal progress (simplified)
    const weeklyTarget = 7; // 7 lessons per week
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    
    const weeklyProgress = userProgress.filter(p => 
      p.completedAt && p.completedAt >= currentWeekStart
    ).length;

    const stats = {
      lessonsCompleted: completedLessons,
      currentStreak: userStreak?.currentStreak || 0,
      totalPoints,
      studyTime: '0h 0m', // Would need to track actual study time
      accuracy: averageScore,
      weeklyGoal: {
        current: weeklyProgress,
        target: weeklyTarget
      }
    };

    const response: ApiResponse = {
      success: true,
      data: stats
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get daily recommendations for user
router.get('/:userId/daily-recommendations', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { userId } = req.params;

    const userIdNum = parseInt(userId);
    if (isNaN(userIdNum)) {
      res.status(400).json({ success: false, error: 'Invalid user ID' });
      return;
    }

    // Get user's recent activity
    const recentProgress = await prisma.userProgress.findMany({
      where: { userId: userIdNum },
      include: { lesson: true },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Lessons that need review (completed but low score)
    const reviewLessons = recentProgress
      .filter(p => p.completed === true && (p.score || 0) < 80)
      .map(p => ({
        id: p.lesson.id.toString(),
        title: p.lesson.title,
        description: p.lesson.description,
        category: p.lesson.category || 'general',
        difficulty: p.lesson.difficultyLevel.toLowerCase(),
        estimatedDuration: p.lesson.estimatedDuration,
        type: p.lesson.type || 'manual',
        tags: [],
        createdAt: p.lesson.createdAt
      }))
      .slice(0, 3);

    // Get new lesson recommendations (lessons not yet attempted)
    const completedLessonIds = recentProgress.map(p => p.lessonId);
    const newLessons = await prisma.lesson.findMany({
      where: {
        id: { notIn: completedLessonIds }
      },
      take: 2,
      orderBy: { createdAt: 'desc' }
    });

    const newLessonsFormatted = newLessons.map(lesson => ({
      id: lesson.id.toString(),
      title: lesson.title,
      description: lesson.description,
      category: lesson.category || 'general',
      difficulty: lesson.difficultyLevel.toLowerCase(),
      estimatedDuration: lesson.estimatedDuration,
      type: lesson.type || 'manual',
      tags: [],
      createdAt: lesson.createdAt
    }));

    const response: ApiResponse = {
      success: true,
      data: {
        reviewLessons,
        newLessons: newLessonsFormatted,
        practiceExercises: [], // Could add specific exercises
        estimatedTime: (reviewLessons.length * 10) + (newLessonsFormatted.length * 15)
      }
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;