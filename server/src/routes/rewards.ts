import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

// All routes require authentication
router.use(authenticate);

// Get user rewards/achievements
router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'User not authenticated' });
    }

    const { limit } = req.query;
    const userId = req.user.id;

    const rewards = await prisma.userReward.findMany({
      where: { userId },
      orderBy: { earnedAt: 'desc' },
      ...(limit && { take: parseInt(limit as string) })
    });

    return res.json({ 
      success: true, 
      data: rewards,
      message: `Found ${rewards.length} rewards`
    });
  } catch (error) {
    console.error('Get rewards error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to get rewards' 
    });
  }
});

export default router;