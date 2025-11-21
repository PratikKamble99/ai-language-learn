# ⚙️ Backend Guide

> Complete guide to the Node.js Express TypeScript backend

## Overview

The backend is built with Node.js, Express, and TypeScript, providing a robust REST API for the language learning platform. It integrates with PostgreSQL via Prisma ORM and includes OpenAI integration for AI-powered features.

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT tokens
- **Validation**: Zod schemas
- **AI Integration**: OpenAI GPT-3.5-turbo
- **Testing**: Jest + Supertest

## Project Structure

```
server/src/
├── config/             # Configuration files
│   ├── database.ts     # Database configuration
│   └── openai.ts       # OpenAI configuration
├── middleware/         # Express middleware
│   ├── auth.ts         # JWT authentication
│   ├── validation.ts   # Request validation
│   └── errorHandler.ts # Error handling
├── routes/             # API route handlers
│   ├── auth.ts         # Authentication routes
│   ├── lessons.ts      # Lesson management
│   ├── conversations.ts # AI conversations
│   ├── users.ts        # User management
│   ├── rewards.ts      # Gamification
│   └── voice.ts        # Voice features
├── services/           # Business logic
│   ├── authService.ts  # Authentication logic
│   ├── lessonService.ts # Lesson operations
│   ├── openai.ts       # OpenAI integration
│   └── rewardService.ts # Reward calculations
├── types/              # TypeScript definitions
│   └── index.ts
├── utils/              # Utility functions
│   └── helpers.ts
└── index.ts            # Server entry point
```

## Core Components

### Server Setup
```typescript
// src/index.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/conversations', conversationsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/voice', voiceRoutes);

// Error handling
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
```

### Authentication Middleware
```typescript
// src/middleware/auth.ts
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    name: string;
  };
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Access token required'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, name: true }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
};
```

### Validation Middleware
```typescript
// src/middleware/validation.ts
import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

export const validateRequest = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: error.errors
        });
      }
      next(error);
    }
  };
};

// Validation schemas
export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(1),
    targetLanguage: z.string().optional(),
    proficiencyLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional()
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1)
  })
});
```

## API Routes

### Authentication Routes
```typescript
// src/routes/auth.ts
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { validateRequest, registerSchema, loginSchema } from '../middleware/validation';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Register
router.post('/register', validateRequest(registerSchema), async (req, res) => {
  try {
    const { email, password, name, targetLanguage, proficiencyLevel } = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'User already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        targetLanguage: targetLanguage || 'English',
        proficiencyLevel: proficiencyLevel || 'Beginner'
      },
      select: {
        id: true,
        email: true,
        name: true,
        targetLanguage: true,
        proficiencyLevel: true
      }
    });

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      data: { user, token }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed'
    });
  }
});

// Login
router.post('/login', validateRequest(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Update last active date
    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveDate: new Date() }
    });

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: {
        user: userWithoutPassword,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed'
    });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        targetLanguage: true,
        proficiencyLevel: true,
        subscriptionTier: true,
        totalPoints: true,
        currentStreak: true,
        longestStreak: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user'
    });
  }
});

export default router;
```

### Conversation Routes
```typescript
// src/routes/conversations.ts
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { getChatResponse } from '../services/openai';

const router = express.Router();
const prisma = new PrismaClient();

// AI Chat endpoint
router.post('/chat', authenticateToken, async (req: any, res) => {
  try {
    const { message, partnerName, partnerPersonality, conversationHistory } = req.body;
    const userId = req.user.id;

    if (!message?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Get AI response
    const aiResponse = await getChatResponse({
      message: message.trim(),
      partnerName: partnerName || 'AI Assistant',
      partnerPersonality: partnerPersonality || 'Friendly and helpful',
      conversationHistory: conversationHistory || [],
      userLevel: req.user.proficiencyLevel || 'Beginner'
    });

    // Save conversation to database
    const conversation = await prisma.conversation.upsert({
      where: {
        userId_isActive: {
          userId,
          isActive: true
        }
      },
      update: {
        messages: {
          push: [
            {
              id: `msg_${Date.now()}`,
              role: 'user',
              content: message,
              timestamp: new Date().toISOString()
            },
            {
              id: `msg_${Date.now() + 1}`,
              role: 'assistant',
              content: aiResponse.response,
              timestamp: new Date().toISOString(),
              corrections: aiResponse.corrections,
              suggestions: aiResponse.suggestions
            }
          ]
        },
        totalMessages: { increment: 2 },
        updatedAt: new Date()
      },
      create: {
        userId,
        title: `Conversation with ${partnerName}`,
        partnerName: partnerName || 'AI Assistant',
        partnerPersonality: partnerPersonality || 'Friendly and helpful',
        messages: [
          {
            id: `msg_${Date.now()}`,
            role: 'user',
            content: message,
            timestamp: new Date().toISOString()
          },
          {
            id: `msg_${Date.now() + 1}`,
            role: 'assistant',
            content: aiResponse.response,
            timestamp: new Date().toISOString(),
            corrections: aiResponse.corrections,
            suggestions: aiResponse.suggestions
          }
        ],
        totalMessages: 2
      }
    });

    // Award points for conversation
    await prisma.user.update({
      where: { id: userId },
      data: {
        totalPoints: { increment: 5 }
      }
    });

    res.json({
      success: true,
      data: aiResponse
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process chat message'
    });
  }
});

// Get conversation history
router.get('/history', authenticateToken, async (req: any, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: 'desc' },
      take: 10
    });

    res.json({
      success: true,
      data: conversations
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get conversations'
    });
  }
});

export default router;
```

## OpenAI Integration

### OpenAI Service
```typescript
// src/services/openai.ts
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

interface ChatRequest {
  message: string;
  partnerName: string;
  partnerPersonality: string;
  conversationHistory: any[];
  userLevel: string;
}

export async function getChatResponse(request: ChatRequest) {
  try {
    const systemPrompt = `You are ${request.partnerName}, a ${request.partnerPersonality} English conversation partner. 
    The user is at ${request.userLevel} level. 
    
    Guidelines:
    - Respond naturally and encouragingly
    - Adapt your language complexity to the user's level
    - Provide gentle corrections when needed
    - Ask follow-up questions to keep the conversation flowing
    - Be supportive and patient
    
    If you notice grammar or vocabulary mistakes, provide corrections in a separate "corrections" array.
    Also provide helpful suggestions in a "suggestions" array.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...request.conversationHistory.slice(-10), // Last 10 messages for context
      { role: 'user', content: request.message }
    ];

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: messages as any,
      max_tokens: 300,
      temperature: 0.7
    });

    const response = completion.choices[0]?.message?.content || 'I apologize, but I couldn\'t generate a response. Please try again.';

    // Analyze for corrections (simplified - in production, use more sophisticated NLP)
    const corrections = analyzeForCorrections(request.message);
    const suggestions = generateSuggestions(request.message, response);

    return {
      response,
      corrections,
      suggestions
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw new Error('Failed to get AI response');
  }
}

function analyzeForCorrections(message: string) {
  // Simplified correction detection
  const corrections = [];
  
  // Common mistakes patterns
  if (message.includes('How you are')) {
    corrections.push({
      original: 'How you are',
      corrected: 'How are you',
      explanation: 'In English, we use "How are you?" as the correct word order for this question.'
    });
  }
  
  return corrections;
}

function generateSuggestions(userMessage: string, aiResponse: string) {
  const suggestions = [];
  
  if (userMessage.length < 10) {
    suggestions.push('Try to elaborate more in your responses to practice more vocabulary!');
  }
  
  if (!userMessage.includes('?') && aiResponse.includes('?')) {
    suggestions.push('Great! Try asking questions back to keep the conversation flowing.');
  }
  
  return suggestions;
}

// Generate AI lesson content
export async function generateLessonContent(topic: string, level: string, language: string) {
  try {
    const prompt = `Create a comprehensive ${level} level ${language} lesson about "${topic}".
    
    Include:
    1. 5-8 vocabulary words with definitions, pronunciations, and example sentences
    2. 2-3 grammar points with explanations and examples
    3. 3-5 interactive exercises (multiple choice, fill-in-the-blank, etc.)
    
    Format as JSON with this structure:
    {
      "vocabulary": [{"word": "", "definition": "", "pronunciation": "", "example": ""}],
      "grammar": [{"rule": "", "explanation": "", "examples": []}],
      "exercises": [{"type": "", "question": "", "options": [], "correctAnswer": "", "explanation": ""}]
    }`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1500,
      temperature: 0.3
    });

    const content = completion.choices[0]?.message?.content;
    return JSON.parse(content || '{}');
  } catch (error) {
    console.error('Lesson generation error:', error);
    throw new Error('Failed to generate lesson content');
  }
}
```

## Database Operations

### Prisma Client Usage
```typescript
// src/services/lessonService.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class LessonService {
  static async getUserLessons(userId: number) {
    return await prisma.lesson.findMany({
      include: {
        userLessons: {
          where: { userId },
          select: {
            completed: true,
            score: true,
            timeSpent: true,
            completedAt: true
          }
        }
      },
      orderBy: { createdAt: 'asc' }
    });
  }

  static async completeLesson(userId: number, lessonId: number, score: number, timeSpent: number) {
    // Update or create user lesson record
    const userLesson = await prisma.userLesson.upsert({
      where: {
        userId_lessonId: {
          userId,
          lessonId
        }
      },
      update: {
        completed: true,
        score,
        timeSpent,
        completedAt: new Date(),
        attempts: { increment: 1 }
      },
      create: {
        userId,
        lessonId,
        completed: true,
        score,
        timeSpent,
        completedAt: new Date(),
        attempts: 1
      }
    });

    // Award points and update user stats
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { pointsReward: true }
    });

    if (lesson) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          totalPoints: { increment: lesson.pointsReward }
        }
      });
    }

    return userLesson;
  }
}
```

## Error Handling

### Global Error Handler
```typescript
// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Error:', error);

  // Prisma errors
  if (error.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: 'Resource already exists'
    });
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: 'Invalid token'
    });
  }

  // Validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: error.details
    });
  }

  // Default error
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
};
```

## Testing

### API Testing with Jest
```typescript
// __tests__/auth.test.ts
import request from 'supertest';
import app from '../src/index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Authentication', () => {
  beforeEach(async () => {
    // Clean up test data
    await prisma.user.deleteMany({
      where: { email: { contains: 'test' } }
    });
  });

  test('POST /api/auth/register - should create new user', async () => {
    const userData = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe(userData.email);
    expect(response.body.data.token).toBeDefined();
  });

  test('POST /api/auth/login - should authenticate user', async () => {
    // Create user first
    await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123'
      })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
  });
});
```

## Deployment

### Environment Configuration
```env
# Production environment variables
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://user:password@host:port/database
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
OPENAI_API_KEY=sk-your-openai-api-key
STRIPE_SECRET_KEY=sk_live_your-stripe-secret-key
CLIENT_URL=https://your-frontend-domain.com
```

### Production Optimizations
- Enable compression middleware
- Use connection pooling for database
- Implement proper logging with Winston
- Set up health checks and monitoring
- Use Redis for session storage and caching
- Implement rate limiting per user
- Add request/response logging