import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ApiResponse, AuthenticatedRequest } from '../types';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import prisma from '../config/database';

const router = Router();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  targetLanguage: z.string().min(1),
  proficiencyLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Register
router.post('/register', async (req, res, next) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email }
    });
    
    if (existingUser) {
      throw new AppError('User already exists', 409);
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(validatedData.password, 12);
    
    // Create user
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        passwordHash,
        name: validatedData.name,
        targetLanguage: validatedData.targetLanguage,
        proficiencyLevel: validatedData.proficiencyLevel,
      },
      select: {
        id: true,
        email: true,
        name: true,
        targetLanguage: true,
        proficiencyLevel: true,
        createdAt: true,
      }
    });
    
    // Create default subscription
    await prisma.userSubscription.create({
      data: {
        userId: user.id,
        planType: 'FREE',
      }
    });
    
    // Create streak record
    await prisma.userStreak.create({
      data: {
        userId: user.id,
      }
    });
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );
    
    const response: ApiResponse = {
      success: true,
      data: { user, token },
      message: 'User registered successfully'
    };
    
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
});

// Login
router.post('/login', async (req, res, next) => {
  try {
  console.log(req.body)

    const { email, password } = loginSchema.parse(req.body);
    
    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        targetLanguage: true,
        proficiencyLevel: true,
        passwordHash: true,
        createdAt: true,
      }
    });
    
    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }
    
    // Check password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new AppError('Invalid credentials', 401);
    }
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );
    
    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = user;
    
    const response: ApiResponse = {
      success: true,
      data: { user: userWithoutPassword, token },
      message: 'Login successful'
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get current user
router.get('/me', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const response: ApiResponse = {
      success: true,
      data: req.user,
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
});

export default router;