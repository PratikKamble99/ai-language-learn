# 🗄️ Database Schema Documentation

> Complete database schema and relationships for the AI Language Learning Assistant

## Overview

The application uses PostgreSQL with Prisma ORM for type-safe database operations. The schema is designed to support multi-language learning, user progress tracking, AI conversations, and subscription management.

## Schema Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    User     │────│ UserLesson  │────│   Lesson    │
│             │    │             │    │             │
│ - id        │    │ - userId    │    │ - id        │
│ - email     │    │ - lessonId  │    │ - title     │
│ - name      │    │ - completed │    │ - language  │
│ - language  │    │ - score     │    │ - level     │
└─────────────┘    └─────────────┘    └─────────────┘
       │                                      │
       │           ┌─────────────┐           │
       └───────────│Conversation │───────────┘
                   │             │
                   │ - id        │
                   │ - userId    │
                   │ - messages  │
                   └─────────────┘
```

## Tables

### Users
Stores user account information and learning preferences.

```sql
CREATE TABLE "User" (
  "id" SERIAL PRIMARY KEY,
  "email" TEXT UNIQUE NOT NULL,
  "password" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "targetLanguage" TEXT NOT NULL DEFAULT 'English',
  "proficiencyLevel" TEXT NOT NULL DEFAULT 'Beginner',
  "subscriptionTier" TEXT NOT NULL DEFAULT 'Free',
  "subscriptionStatus" TEXT NOT NULL DEFAULT 'Active',
  "totalPoints" INTEGER NOT NULL DEFAULT 0,
  "currentStreak" INTEGER NOT NULL DEFAULT 0,
  "longestStreak" INTEGER NOT NULL DEFAULT 0,
  "lastActiveDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
```

**Fields:**
- `id`: Primary key, auto-incrementing
- `email`: Unique user email for authentication
- `password`: Hashed password using bcrypt
- `name`: User's display name
- `targetLanguage`: Language they're learning (default: English)
- `proficiencyLevel`: Beginner, Intermediate, Advanced
- `subscriptionTier`: Free, Plus, Pro
- `subscriptionStatus`: Active, Cancelled, Expired
- `totalPoints`: Accumulated learning points
- `currentStreak`: Current daily learning streak
- `longestStreak`: Longest streak achieved
- `lastActiveDate`: Last time user was active

### Lessons
Contains learning content for different languages and levels.

```sql
CREATE TABLE "Lesson" (
  "id" SERIAL PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "language" TEXT NOT NULL,
  "difficultyLevel" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "estimatedDuration" INTEGER NOT NULL DEFAULT 15,
  "pointsReward" INTEGER NOT NULL DEFAULT 10,
  "isAIGenerated" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
```

**Content Structure (JSONB):**
```json
{
  "vocabulary": [
    {
      "word": "hello",
      "translation": "a greeting",
      "pronunciation": "/həˈloʊ/",
      "example": "Hello, how are you?"
    }
  ],
  "grammar": [
    {
      "rule": "Present Simple",
      "explanation": "Used for habits and facts",
      "examples": ["I work every day", "She likes coffee"]
    }
  ],
  "exercises": [
    {
      "type": "multiple_choice",
      "question": "Choose the correct form:",
      "options": ["go", "goes", "going", "gone"],
      "correctAnswer": "goes",
      "explanation": "Third person singular uses 'goes'"
    }
  ]
}
```

### UserLessons
Tracks user progress through lessons.

```sql
CREATE TABLE "UserLesson" (
  "id" SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "lessonId" INTEGER NOT NULL,
  "completed" BOOLEAN NOT NULL DEFAULT false,
  "score" INTEGER,
  "timeSpent" INTEGER NOT NULL DEFAULT 0,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastAttemptAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  
  CONSTRAINT "UserLesson_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,
  CONSTRAINT "UserLesson_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE
);
```

### Conversations
Stores AI conversation sessions and messages.

```sql
CREATE TABLE "Conversation" (
  "id" SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "title" TEXT NOT NULL DEFAULT 'New Conversation',
  "partnerName" TEXT NOT NULL DEFAULT 'AI Assistant',
  "partnerPersonality" TEXT NOT NULL DEFAULT 'Friendly and helpful',
  "messages" JSONB NOT NULL DEFAULT '[]',
  "language" TEXT NOT NULL DEFAULT 'English',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "totalMessages" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  
  CONSTRAINT "Conversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);
```

**Messages Structure (JSONB):**
```json
[
  {
    "id": "msg_1",
    "role": "user",
    "content": "Hello! How are you?",
    "timestamp": "2024-01-15T10:30:00Z",
    "corrections": []
  },
  {
    "id": "msg_2",
    "role": "assistant",
    "content": "Hello! I'm doing great, thank you for asking!",
    "timestamp": "2024-01-15T10:30:05Z",
    "suggestions": ["Great conversation starter!"]
  }
]
```

### Rewards
Tracks user achievements and badges.

```sql
CREATE TABLE "Reward" (
  "id" SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "points" INTEGER NOT NULL DEFAULT 0,
  "badgeIcon" TEXT,
  "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT "Reward_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);
```

**Reward Types:**
- `lesson_completed`: Completed a lesson
- `streak_milestone`: Reached streak milestone (7, 30, 100 days)
- `points_milestone`: Reached points milestone (100, 500, 1000)
- `conversation_milestone`: Had X conversations
- `perfect_score`: Got 100% on a lesson

### VoiceSessions
Tracks voice practice sessions and recordings.

```sql
CREATE TABLE "VoiceSession" (
  "id" SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "conversationId" INTEGER,
  "duration" INTEGER NOT NULL DEFAULT 0,
  "recordingUrl" TEXT,
  "transcription" TEXT,
  "pronunciationScore" DECIMAL(3,2),
  "feedback" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT "VoiceSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,
  CONSTRAINT "VoiceSession_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE SET NULL
);
```

## Indexes

```sql
-- Performance indexes
CREATE INDEX "User_email_idx" ON "User"("email");
CREATE INDEX "User_subscriptionTier_idx" ON "User"("subscriptionTier");
CREATE INDEX "Lesson_language_level_idx" ON "Lesson"("language", "difficultyLevel");
CREATE INDEX "UserLesson_userId_idx" ON "UserLesson"("userId");
CREATE INDEX "UserLesson_completed_idx" ON "UserLesson"("completed");
CREATE INDEX "Conversation_userId_active_idx" ON "Conversation"("userId", "isActive");
CREATE INDEX "Reward_userId_type_idx" ON "Reward"("userId", "type");
```

## Relationships

### One-to-Many
- `User` → `UserLesson` (A user can have many lesson attempts)
- `User` → `Conversation` (A user can have many conversations)
- `User` → `Reward` (A user can earn many rewards)
- `User` → `VoiceSession` (A user can have many voice sessions)
- `Lesson` → `UserLesson` (A lesson can be attempted by many users)
- `Conversation` → `VoiceSession` (A conversation can have voice sessions)

### Many-to-Many
- `User` ↔ `Lesson` (through `UserLesson`)

## Sample Data

### Default English Lessons
The database is seeded with 4 comprehensive English lessons:

1. **Basic Greetings and Introductions** (Beginner)
2. **Present Simple Tense** (Beginner) 
3. **Past Tense Conversations** (Intermediate)
4. **Business English Essentials** (Advanced)

Each lesson includes:
- Vocabulary with pronunciations
- Grammar explanations
- Interactive exercises
- Real-world examples

## Migrations

### Initial Migration
```bash
# Generate migration
npx prisma migrate dev --name init

# Apply to production
npx prisma migrate deploy
```

### Seed Database
```bash
# Run seed script
npm run db:seed
```

## Backup and Recovery

### Backup
```bash
# Create backup
pg_dump $DATABASE_URL > backup.sql

# Restore backup
psql $DATABASE_URL < backup.sql
```

### Environment-specific Databases
- **Development**: Local PostgreSQL or Docker
- **Testing**: In-memory SQLite or test database
- **Production**: Neon, Supabase, or managed PostgreSQL

## Performance Considerations

1. **Indexing**: Critical indexes on frequently queried fields
2. **JSONB**: Efficient storage for flexible content structures
3. **Pagination**: Implement cursor-based pagination for large datasets
4. **Connection Pooling**: Use Prisma's connection pooling
5. **Query Optimization**: Use Prisma's query optimization features

## Security

1. **Row Level Security**: Implement RLS for multi-tenant data
2. **Data Encryption**: Sensitive data encrypted at rest
3. **Access Control**: Role-based access through application layer
4. **Audit Logging**: Track data changes for compliance