import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import lessonRoutes from './routes/lessons';
import lessonPathRoutes from './routes/lessonPaths';
import conversationRoutes from './routes/conversations';
import voiceRoutes from './routes/voice';
import audioRoutes from './routes/audio';
import analyticsRoutes from './routes/analytics';
import subscriptionRoutes from './routes/subscriptions';
import rewardRoutes from './routes/rewards';
import { errorHandler } from './middleware/errorHandler';
import { connectDatabase } from './config/database';
// import { testRedisConnection } from './config/redis';
// import { rabbitmq } from './config/rabbitmq';
// import QueueProcessors from './services/queueProcessors';
// import { cacheStats } from './middleware/cache';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false,
}));
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Request logging middleware for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`, {
    origin: req.get('Origin'),
    userAgent: req.get('User-Agent'),
    contentType: req.get('Content-Type')
  });
  next();
});

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Cache statistics endpoint (disabled)
// app.use(cacheStats);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/lesson-paths', lessonPathRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/audio', audioRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/rewards', rewardRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);

  // Initialize infrastructure
  console.log('🔧 Initializing infrastructure...');
  
  // Test database connection
  const dbConnected = await connectDatabase();
  if (!dbConnected) {
    console.log('⚠️  Server started but database is not connected');
    console.log('   Some features may not work until database is available');
  }

  // Redis and RabbitMQ temporarily disabled for development
  console.log('⚠️  Redis and RabbitMQ are disabled for development');
  console.log('   Caching and background processing are temporarily unavailable');
  
  // // Test Redis connection
  // const redisConnected = await testRedisConnection();
  // if (!redisConnected) {
  //   console.log('⚠️  Redis is not connected - caching will be disabled');
  //   console.log('   Install and start Redis: brew install redis && brew services start redis');
  // }

  // // Initialize RabbitMQ and queue processors
  // try {
  //   if (rabbitmq.isHealthy()) {
  //     await QueueProcessors.initialize();
  //     console.log('✅ Queue processors initialized');
  //   } else {
  //     console.log('⚠️  RabbitMQ is not connected - background processing will be disabled');
  //     console.log('   Install and start RabbitMQ: brew install rabbitmq && brew services start rabbitmq');
  //   }
  // } catch (error) {
  //   console.log('⚠️  Failed to initialize queue processors:', error);
  // }

  console.log('🎉 Server initialization complete!');
});