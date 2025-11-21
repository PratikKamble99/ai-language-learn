import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth';
import { openaiService } from '../services/openai';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../config/database';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const conversationRequestSchema = z.object({
  message: z.string().min(1),
  partnerName: z.string(),
  partnerPersonality: z.string(),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string()
  })).optional().default([]),
  generateAudio: z.boolean().optional().default(false),
  voiceSettings: z.object({
    voice: z.enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']).optional(),
    speed: z.number().min(0.25).max(4.0).optional(),
    model: z.enum(['tts-1', 'tts-1-hd']).optional()
  }).optional()
});

// Get conversation response from AI
router.post('/chat', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { message, partnerName, partnerPersonality, conversationHistory, generateAudio, voiceSettings } = 
      conversationRequestSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return 
    }

    const aiResponse = await openaiService.generateConversationResponse(message, {
      partnerName,
      partnerPersonality,
      userProficiencyLevel: req.user.proficiencyLevel,
      conversationHistory
    }, generateAudio, voiceSettings as any);

    // Save conversation session
    await prisma.conversationSession.create({
      data: {
        userId: req.user.id,
        messages: [
          ...conversationHistory,
          { role: 'user', content: message, timestamp: new Date() },
          { role: 'assistant', content: aiResponse.response, timestamp: new Date() }
        ],
        correctionsCount: aiResponse.corrections.length
      }
    });

    const response: ApiResponse = {
      success: true,
      data: aiResponse
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get conversation history
router.get('/history', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return
    }

    const sessions = await prisma.conversationSession.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    const response: ApiResponse = {
      success: true,
      data: sessions
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;