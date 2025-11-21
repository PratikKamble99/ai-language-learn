import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate } from '../middleware/auth';
import { openaiService } from '../services/openai';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for audio file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept audio files
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  },
});

// Serve audio files
router.get('/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filepath = path.join(process.cwd(), 'uploads', 'audio', filename);
    
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({
        success: false,
        error: 'Audio file not found'
      });
    }

    // Set appropriate headers for audio streaming
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Accept-Ranges', 'bytes');
    
    const stat = fs.statSync(filepath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Handle range requests for audio streaming
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', chunksize);
      
      const stream = fs.createReadStream(filepath, { start, end });
      stream.pipe(res);
      return;
    } else {
      res.setHeader('Content-Length', fileSize);
      const stream = fs.createReadStream(filepath);
      stream.pipe(res);
      return;
    }
  } catch (error) {
    console.error('Audio serve error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to serve audio file'
    });
  }
});

// Generate speech from text
router.post('/generate-speech', authenticate, async (req: any, res) => {
  try {
    const { text, voice, speed, model } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Text is required'
      });
    }

    if (text.length > 4096) {
      return res.status(400).json({
        success: false,
        error: 'Text too long (max 4096 characters)'
      });
    }

    const voiceSettings = {
      voice: voice || 'nova',
      speed: speed || 1.0,
      model: model || 'tts-1'
    };

    const audioUrl = await openaiService.generateSpeech(text, voiceSettings);

    return res.json({
      success: true,
      data: {
        audioUrl,
        text,
        voiceSettings
      }
    });
  } catch (error) {
    console.error('Speech generation error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate speech'
    });
  }
});

// Transcribe audio to text
router.post('/transcribe', authenticate, upload.single('audio'), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Audio file is required'
      });
    }

    const transcription = await openaiService.transcribeAudio(
      req.file.buffer,
      req.file.originalname
    );

    // Save transcription to database for analytics
    await prisma.voiceSession.create({
      data: {
        userId: req.user.id,
        textPrompt: 'Audio transcription',
        pronunciationScore: transcription.confidence,
        feedback: JSON.stringify({
          corrections: transcription.corrections,
          confidence: transcription.confidence
        })
      }
    });

    return res.json({
      success: true,
      data: transcription
    });
  } catch (error) {
    console.error('Audio transcription error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to transcribe audio'
    });
  }
});

// Audio conversation endpoint
router.post('/conversation', authenticate, upload.single('audio'), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Audio file is required'
      });
    }

    const { partnerName, partnerPersonality, conversationId } = req.body;

    // Get conversation context
    let conversation;
    if (conversationId) {
      conversation = await prisma.conversationSession.findFirst({
        where: {
          id: parseInt(conversationId),
          userId: req.user.id
        }
      });
    }

    // Get user profile for context
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { proficiencyLevel: true }
    });

    const context = {
      partnerName: partnerName || 'AI Assistant',
      partnerPersonality: partnerPersonality || 'Friendly and encouraging',
      userProficiencyLevel: user?.proficiencyLevel || 'Beginner',
      conversationHistory: (conversation?.messages as any[]) || []
    };

    // Get voice settings for the partner
    const voiceOptions = openaiService.getVoiceOptions();
    const partnerKey = partnerName?.toLowerCase().replace(' ', '_') + '_friendly';
    const voiceSettings = voiceOptions[partnerKey] || voiceOptions['emma_friendly'];

    // Process audio conversation
    const result = await openaiService.generateConversationAudio(
      req.file.buffer,
      req.file.originalname,
      context,
      voiceSettings
    );

    // Update or create conversation in database
    const updatedConversation = await prisma.conversationSession.upsert({
      where: {
        id: conversationId ? parseInt(conversationId) : -1
      },
      update: {
        messages: [
          ...(conversation?.messages as any[] || []),
          {
            id: `msg_${Date.now()}`,
            role: 'user',
            content: result.transcription.text,
            timestamp: new Date().toISOString(),
            audioTranscription: true,
            corrections: JSON.stringify(result.transcription.corrections)
          },
          {
            id: `msg_${Date.now() + 1}`,
            role: 'assistant',
            content: result.aiResponse.response,
            timestamp: new Date().toISOString(),
            audioUrl: result.aiResponse.audioUrl,
            suggestions: JSON.stringify(result.aiResponse.suggestions)
          }
        ],
        correctionsCount: { increment: result.transcription.corrections?.length || 0 }
      },
      create: {
        userId: req.user.id,
        messages: [
          {
            id: `msg_${Date.now()}`,
            role: 'user',
            content: result.transcription.text,
            timestamp: new Date().toISOString(),
            audioTranscription: true,
            corrections: JSON.stringify(result.transcription.corrections)
          },
          {
            id: `msg_${Date.now() + 1}`,
            role: 'assistant',
            content: result.aiResponse.response,
            timestamp: new Date().toISOString(),
            audioUrl: result.aiResponse.audioUrl,
            suggestions: JSON.stringify(result.aiResponse.suggestions)
          }
        ],
        correctionsCount: result.transcription.corrections?.length || 0
      }
    });

    // Create voice session record
    await prisma.voiceSession.create({
      data: {
        userId: req.user.id,
        textPrompt: result.transcription.text,
        pronunciationScore: result.transcription.confidence,
        feedback: JSON.stringify({
          corrections: result.transcription.corrections,
          suggestions: result.aiResponse.suggestions,
          confidence: result.transcription.confidence
        })
      }
    });

    // Award points for audio conversation
    await prisma.userReward.create({
      data: {
        userId: req.user.id,
        action: 'audio_conversation',
        points: 15,
        description: 'Completed audio conversation practice'
      }
    });

    return res.json({
      success: true,
      data: {
        conversationId: updatedConversation.id,
        transcription: result.transcription,
        aiResponse: result.aiResponse,
        voiceSettings
      }
    });
  } catch (error) {
    console.error('Audio conversation error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process audio conversation'
    });
  }
});

// Get available voice options
router.get('/voices', authenticate, (req, res) => {
  try {
    const voiceOptions = openaiService.getVoiceOptions();
    
    res.json({
      success: true,
      data: {
        voices: voiceOptions,
        partners: [
          {
            name: 'Emma',
            personality: 'Friendly and encouraging',
            voice: 'emma_friendly',
            description: 'A warm and supportive conversation partner'
          },
          {
            name: 'Alex',
            personality: 'Casual and relaxed',
            voice: 'alex_casual',
            description: 'Easy-going partner for natural conversations'
          },
          {
            name: 'Sarah',
            personality: 'Professional and clear',
            voice: 'sarah_professional',
            description: 'Perfect for business English practice'
          },
          {
            name: 'Mike',
            personality: 'Energetic and motivating',
            voice: 'mike_energetic',
            description: 'Enthusiastic partner to boost your confidence'
          },
          {
            name: 'Lisa',
            personality: 'Calm and patient',
            voice: 'lisa_calm',
            description: 'Gentle partner for beginners'
          },
          {
            name: 'David',
            personality: 'Warm and understanding',
            voice: 'david_warm',
            description: 'Supportive partner for all levels'
          }
        ]
      }
    });
  } catch (error) {
    console.error('Get voices error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get voice options'
    });
  }
});

// Get user's voice session history
router.get('/sessions', authenticate, async (req: any, res) => {
  try {
    const sessions = await prisma.voiceSession.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get voice sessions'
    });
  }
});

export default router;