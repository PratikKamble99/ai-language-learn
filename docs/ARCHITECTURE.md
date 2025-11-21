# 🏗️ Architecture Documentation

> Comprehensive system architecture and design decisions for the AI Language Learning Assistant

## System Overview

The AI Language Learning Assistant is a full-stack web application designed with a modern, scalable architecture that supports real-time AI conversations, personalized learning paths, and comprehensive progress tracking.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
├─────────────────────────────────────────────────────────────────┤
│  React SPA (TypeScript)  │  Mobile App (Future)  │  Admin Panel │
│  - Vite Build System     │  - React Native       │  - Management │
│  - Tailwind CSS          │  - Expo Platform      │  - Analytics  │
│  - Redux Toolkit         │                       │               │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTPS/REST API
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                         │
├─────────────────────────────────────────────────────────────────┤
│  Express.js Server (TypeScript)                                │
│  - Authentication Middleware (JWT)                             │
│  - Rate Limiting & Security                                    │
│  - Request Validation (Zod)                                    │
│  - Error Handling & Logging                                    │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Business Logic Layer                       │
├─────────────────────────────────────────────────────────────────┤
│  Services & Controllers                                        │
│  ├── Auth Service          ├── Lesson Service                  │
│  ├── User Service          ├── Conversation Service            │
│  ├── OpenAI Service        ├── Reward Service                  │
│  └── Analytics Service     └── Subscription Service            │
└─────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   Data Layer    │ │ External APIs   │ │  File Storage   │
├─────────────────┤ ├─────────────────┤ ├─────────────────┤
│ PostgreSQL      │ │ OpenAI GPT-3.5  │ │ AWS S3 / Local  │
│ - Prisma ORM    │ │ Stripe Payments │ │ - Audio Files   │
│ - Connection    │ │ SendGrid Email  │ │ - User Uploads  │
│   Pooling       │ │ Analytics APIs  │ │ - Backups       │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

## Architecture Principles

### 1. Separation of Concerns
- **Frontend**: Pure presentation layer with state management
- **Backend**: Business logic and data orchestration
- **Database**: Data persistence and integrity
- **External Services**: Specialized functionality (AI, payments)

### 2. Scalability
- **Horizontal Scaling**: Stateless API servers
- **Database Optimization**: Indexing and query optimization
- **Caching Strategy**: Redis for session and API response caching
- **CDN Integration**: Static asset delivery

### 3. Security
- **Authentication**: JWT tokens with refresh mechanism
- **Authorization**: Role-based access control (RBAC)
- **Data Protection**: Encryption at rest and in transit
- **Input Validation**: Comprehensive request validation

### 4. Maintainability
- **TypeScript**: Type safety across the stack
- **Modular Design**: Clear service boundaries
- **Testing Strategy**: Comprehensive test coverage
- **Documentation**: Living documentation

## Frontend Architecture

### Component Architecture

```
src/
├── components/              # Reusable UI components
│   ├── ui/                 # Basic UI elements (Button, Input, etc.)
│   ├── forms/              # Form components with validation
│   ├── layout/             # Layout components (Header, Sidebar)
│   └── features/           # Feature-specific components
├── pages/                  # Route-level components
├── hooks/                  # Custom React hooks
├── store/                  # Redux store and slices
├── services/               # API communication layer
├── utils/                  # Utility functions
└── types/                  # TypeScript type definitions
```

### State Management Strategy

```typescript
// Redux Toolkit with RTK Query for API state
interface RootState {
  auth: AuthState;           // User authentication state
  ui: UIState;              // UI-specific state (modals, loading)
  lessons: LessonsState;    // Lesson progress and data
  conversation: ConversationState; // Chat state and history
}

// RTK Query for server state management
const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) headers.set('authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['User', 'Lesson', 'Conversation'],
  endpoints: (builder) => ({
    // API endpoints defined here
  }),
});
```

### Component Design Patterns

#### 1. Container/Presentational Pattern
```typescript
// Container Component (Smart)
const LessonPageContainer: React.FC = () => {
  const { data: lessons, isLoading } = useGetLessonsQuery();
  const [completeLesson] = useCompleteLessonMutation();

  const handleLessonComplete = useCallback(async (lessonId: number, score: number) => {
    await completeLesson({ lessonId, score });
  }, [completeLesson]);

  return (
    <LessonPage
      lessons={lessons}
      isLoading={isLoading}
      onLessonComplete={handleLessonComplete}
    />
  );
};

// Presentational Component (Dumb)
interface LessonPageProps {
  lessons?: Lesson[];
  isLoading: boolean;
  onLessonComplete: (lessonId: number, score: number) => void;
}

const LessonPage: React.FC<LessonPageProps> = ({ lessons, isLoading, onLessonComplete }) => {
  // Pure UI rendering logic
};
```

#### 2. Custom Hooks Pattern
```typescript
// Custom hook for lesson management
const useLessonProgress = (userId: number) => {
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  
  const updateProgress = useCallback((lessonId: number, score: number) => {
    setProgress(prev => prev.map(p => 
      p.lessonId === lessonId 
        ? { ...p, score, completed: true }
        : p
    ));
  }, []);

  return { progress, updateProgress };
};
```

## Backend Architecture

### Layered Architecture

```
src/
├── controllers/            # Request/Response handling
├── services/              # Business logic
├── repositories/          # Data access layer
├── middleware/            # Express middleware
├── routes/               # API route definitions
├── types/                # TypeScript interfaces
├── utils/                # Utility functions
└── config/               # Configuration files
```

### Service Layer Design

```typescript
// Service interface for dependency injection
interface ILessonService {
  createLesson(data: CreateLessonDto): Promise<Lesson>;
  getUserLessons(userId: number): Promise<UserLesson[]>;
  completeLesson(userId: number, lessonId: number, score: number): Promise<UserLesson>;
}

// Implementation with dependency injection
class LessonService implements ILessonService {
  constructor(
    private readonly lessonRepository: ILessonRepository,
    private readonly userRepository: IUserRepository,
    private readonly rewardService: IRewardService
  ) {}

  async completeLesson(userId: number, lessonId: number, score: number): Promise<UserLesson> {
    // Business logic implementation
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) throw new NotFoundError('Lesson not found');

    const userLesson = await this.lessonRepository.completeUserLesson(userId, lessonId, score);
    
    // Award points and check for rewards
    await this.rewardService.processLessonCompletion(userId, lesson, score);
    
    return userLesson;
  }
}
```

### API Design Patterns

#### 1. RESTful API Design
```typescript
// Consistent API response format
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: PaginationInfo;
}

// Resource-based routing
router.get('/lessons', getLessons);           // GET /api/lessons
router.post('/lessons', createLesson);        // POST /api/lessons
router.get('/lessons/:id', getLessonById);    // GET /api/lessons/123
router.put('/lessons/:id', updateLesson);     // PUT /api/lessons/123
router.delete('/lessons/:id', deleteLesson);  // DELETE /api/lessons/123
```

#### 2. Error Handling Strategy
```typescript
// Custom error classes
class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public isOperational: boolean = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

class ValidationError extends AppError {
  constructor(message: string, public details?: any) {
    super(message, 400);
  }
}

// Global error handler
const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      error: error.message,
      ...(error instanceof ValidationError && { details: error.details })
    });
  }

  // Log unexpected errors
  logger.error('Unexpected error:', error);
  
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
};
```

## Database Architecture

### Schema Design Principles

#### 1. Normalization Strategy
- **3NF Compliance**: Eliminate data redundancy
- **Strategic Denormalization**: For performance-critical queries
- **JSONB Usage**: For flexible, schema-less data (lesson content)

#### 2. Relationship Design
```sql
-- One-to-Many: User -> Conversations
User ||--o{ Conversation

-- Many-to-Many: User <-> Lesson (through UserLesson)
User ||--o{ UserLesson }o--|| Lesson

-- One-to-Many: Conversation -> VoiceSession
Conversation ||--o{ VoiceSession
```

#### 3. Indexing Strategy
```sql
-- Performance indexes
CREATE INDEX CONCURRENTLY idx_user_email ON "User"(email);
CREATE INDEX CONCURRENTLY idx_lesson_language_level ON "Lesson"(language, "difficultyLevel");
CREATE INDEX CONCURRENTLY idx_userlesson_user_completed ON "UserLesson"("userId", completed);
CREATE INDEX CONCURRENTLY idx_conversation_user_active ON "Conversation"("userId", "isActive");

-- Composite indexes for common queries
CREATE INDEX CONCURRENTLY idx_lesson_search ON "Lesson" 
  USING GIN(to_tsvector('english', title || ' ' || description));
```

### Data Access Patterns

#### 1. Repository Pattern
```typescript
interface ILessonRepository {
  findById(id: number): Promise<Lesson | null>;
  findByUserId(userId: number): Promise<UserLesson[]>;
  create(data: CreateLessonDto): Promise<Lesson>;
  update(id: number, data: UpdateLessonDto): Promise<Lesson>;
}

class PrismaLessonRepository implements ILessonRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUserId(userId: number): Promise<UserLesson[]> {
    return this.prisma.userLesson.findMany({
      where: { userId },
      include: {
        lesson: {
          select: {
            id: true,
            title: true,
            description: true,
            difficultyLevel: true,
            pointsReward: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }
}
```

#### 2. Query Optimization
```typescript
// Efficient pagination with cursor-based approach
const getLessonsWithPagination = async (cursor?: number, limit: number = 20) => {
  return prisma.lesson.findMany({
    take: limit,
    ...(cursor && {
      skip: 1,
      cursor: { id: cursor }
    }),
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { userLessons: true }
      }
    }
  });
};

// Optimized user dashboard query
const getUserDashboardData = async (userId: number) => {
  const [user, recentLessons, totalStats] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        totalPoints: true,
        currentStreak: true,
        longestStreak: true
      }
    }),
    prisma.userLesson.findMany({
      where: { userId },
      take: 5,
      orderBy: { updatedAt: 'desc' },
      include: { lesson: true }
    }),
    prisma.userLesson.aggregate({
      where: { userId },
      _count: { completed: true },
      _avg: { score: true }
    })
  ]);

  return { user, recentLessons, totalStats };
};
```

## AI Integration Architecture

### OpenAI Service Design

```typescript
interface AIServiceConfig {
  model: string;
  maxTokens: number;
  temperature: number;
  timeout: number;
}

class OpenAIService {
  private readonly client: OpenAI;
  private readonly config: AIServiceConfig;
  private readonly cache: Map<string, CachedResponse> = new Map();

  constructor(apiKey: string, config: AIServiceConfig) {
    this.client = new OpenAI({ apiKey });
    this.config = config;
  }

  async generateConversationResponse(request: ConversationRequest): Promise<ConversationResponse> {
    const cacheKey = this.generateCacheKey(request);
    
    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached && !this.isCacheExpired(cached)) {
      return cached.response;
    }

    try {
      const completion = await this.client.chat.completions.create({
        model: this.config.model,
        messages: this.buildMessages(request),
        max_tokens: this.config.maxTokens,
        temperature: this.config.temperature,
      });

      const response = this.parseResponse(completion);
      
      // Cache the response
      this.cache.set(cacheKey, {
        response,
        timestamp: Date.now()
      });

      return response;
    } catch (error) {
      logger.error('OpenAI API error:', error);
      throw new AIServiceError('Failed to generate AI response');
    }
  }

  private buildMessages(request: ConversationRequest): ChatCompletionMessageParam[] {
    const systemPrompt = this.buildSystemPrompt(request);
    const conversationHistory = request.history.slice(-10); // Last 10 messages
    
    return [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: request.message }
    ];
  }
}
```

### Conversation Flow Architecture

```typescript
// Conversation state machine
enum ConversationState {
  IDLE = 'idle',
  PROCESSING = 'processing',
  WAITING_FOR_USER = 'waiting_for_user',
  ERROR = 'error'
}

interface ConversationContext {
  userId: number;
  partnerId: string;
  language: string;
  proficiencyLevel: string;
  sessionId: string;
  state: ConversationState;
  history: Message[];
  metadata: ConversationMetadata;
}

class ConversationManager {
  private readonly sessions: Map<string, ConversationContext> = new Map();

  async processMessage(sessionId: string, message: string): Promise<ConversationResponse> {
    const context = this.getOrCreateSession(sessionId);
    
    try {
      context.state = ConversationState.PROCESSING;
      
      // Add user message to history
      context.history.push({
        role: 'user',
        content: message,
        timestamp: new Date()
      });

      // Generate AI response
      const aiResponse = await this.aiService.generateResponse({
        message,
        context: context.metadata,
        history: context.history
      });

      // Add AI response to history
      context.history.push({
        role: 'assistant',
        content: aiResponse.content,
        timestamp: new Date(),
        metadata: aiResponse.metadata
      });

      context.state = ConversationState.WAITING_FOR_USER;
      
      // Save to database
      await this.saveConversation(context);
      
      return aiResponse;
    } catch (error) {
      context.state = ConversationState.ERROR;
      throw error;
    }
  }
}
```

## Security Architecture

### Authentication & Authorization

```typescript
// JWT Token Strategy
interface JWTPayload {
  userId: number;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

class AuthService {
  generateTokens(user: User): TokenPair {
    const accessToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, tokenVersion: user.tokenVersion },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
  }

  async refreshAccessToken(refreshToken: string): Promise<string> {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as any;
    
    const user = await this.userRepository.findById(payload.userId);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    return this.generateAccessToken(user);
  }
}
```

### Data Protection

```typescript
// Encryption service for sensitive data
class EncryptionService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly key: Buffer;

  constructor(secretKey: string) {
    this.key = crypto.scryptSync(secretKey, 'salt', 32);
  }

  encrypt(text: string): EncryptedData {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(this.algorithm, this.key);
    cipher.setAAD(Buffer.from('additional-data'));

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  decrypt(data: EncryptedData): string {
    const decipher = crypto.createDecipher(this.algorithm, this.key);
    decipher.setAAD(Buffer.from('additional-data'));
    decipher.setAuthTag(Buffer.from(data.authTag, 'hex'));

    let decrypted = decipher.update(data.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}
```

## Performance Architecture

### Caching Strategy

```typescript
// Multi-layer caching
interface CacheLayer {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

class CacheManager {
  constructor(
    private readonly memoryCache: CacheLayer,    // L1: In-memory cache
    private readonly redisCache: CacheLayer,     // L2: Redis cache
    private readonly dbCache: CacheLayer         // L3: Database cache
  ) {}

  async get<T>(key: string): Promise<T | null> {
    // Try L1 cache first
    let value = await this.memoryCache.get<T>(key);
    if (value) return value;

    // Try L2 cache
    value = await this.redisCache.get<T>(key);
    if (value) {
      // Populate L1 cache
      await this.memoryCache.set(key, value, 300); // 5 minutes
      return value;
    }

    // Try L3 cache (database)
    value = await this.dbCache.get<T>(key);
    if (value) {
      // Populate L1 and L2 caches
      await Promise.all([
        this.memoryCache.set(key, value, 300),
        this.redisCache.set(key, value, 3600) // 1 hour
      ]);
    }

    return value;
  }
}
```

### Database Performance

```typescript
// Connection pooling configuration
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  },
  log: ['query', 'info', 'warn', 'error'],
});

// Query optimization middleware
const queryOptimizer = (query: string, params: any[]) => {
  // Add query hints for complex queries
  if (query.includes('JOIN') && query.includes('ORDER BY')) {
    return `${query} /*+ USE_INDEX(primary) */`;
  }
  return query;
};

// Batch operations for better performance
class BatchProcessor {
  private readonly batchSize = 100;
  private readonly queue: BatchOperation[] = [];

  async addOperation(operation: BatchOperation): Promise<void> {
    this.queue.push(operation);
    
    if (this.queue.length >= this.batchSize) {
      await this.processBatch();
    }
  }

  private async processBatch(): Promise<void> {
    const batch = this.queue.splice(0, this.batchSize);
    
    await prisma.$transaction(async (tx) => {
      for (const operation of batch) {
        await operation.execute(tx);
      }
    });
  }
}
```

## Monitoring & Observability

### Logging Architecture

```typescript
// Structured logging with Winston
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      return JSON.stringify({
        timestamp,
        level,
        message,
        ...meta,
        traceId: meta.traceId || 'unknown'
      });
    })
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Request correlation middleware
const correlationMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const traceId = req.headers['x-trace-id'] || uuidv4();
  req.traceId = traceId;
  res.setHeader('x-trace-id', traceId);
  
  logger.info('Request started', {
    traceId,
    method: req.method,
    url: req.url,
    userAgent: req.headers['user-agent']
  });
  
  next();
};
```

### Metrics Collection

```typescript
// Application metrics
class MetricsCollector {
  private readonly metrics: Map<string, Metric> = new Map();

  incrementCounter(name: string, labels?: Record<string, string>): void {
    const key = this.buildKey(name, labels);
    const metric = this.metrics.get(key) || { type: 'counter', value: 0 };
    metric.value++;
    this.metrics.set(key, metric);
  }

  recordHistogram(name: string, value: number, labels?: Record<string, string>): void {
    const key = this.buildKey(name, labels);
    const metric = this.metrics.get(key) || { 
      type: 'histogram', 
      values: [],
      sum: 0,
      count: 0
    };
    
    metric.values.push(value);
    metric.sum += value;
    metric.count++;
    this.metrics.set(key, metric);
  }

  getMetrics(): Record<string, any> {
    const result: Record<string, any> = {};
    
    for (const [key, metric] of this.metrics) {
      if (metric.type === 'histogram') {
        result[key] = {
          count: metric.count,
          sum: metric.sum,
          avg: metric.sum / metric.count,
          p95: this.calculatePercentile(metric.values, 0.95),
          p99: this.calculatePercentile(metric.values, 0.99)
        };
      } else {
        result[key] = metric.value;
      }
    }
    
    return result;
  }
}
```

This architecture documentation provides a comprehensive overview of the system design, ensuring maintainability, scalability, and reliability of the AI Language Learning Assistant platform.