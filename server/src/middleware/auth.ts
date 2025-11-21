import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, ApiResponse } from '../types';
import { AppError } from './errorHandler';
import prisma from '../config/database';

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response<ApiResponse>,
  next: NextFunction
) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      throw new AppError('Access denied. No token provided.', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: number };
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        targetLanguage: true,
        proficiencyLevel: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (planTypes: string[]) => {
  return async (
    req: AuthenticatedRequest,
    res: Response<ApiResponse>,
    next: NextFunction
  ) => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const subscription = await prisma.userSubscription.findUnique({
        where: { userId: req.user.id }
      });

      const userPlan = subscription?.planType || 'FREE';

      if (!planTypes.includes(userPlan)) {
        throw new AppError('Insufficient subscription level', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};