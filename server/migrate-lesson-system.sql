-- Migration script for Enhanced Lesson System
-- This script safely migrates existing data to the new schema

BEGIN;

-- Add new columns to lessons table with default values
ALTER TABLE lessons 
ADD COLUMN IF NOT EXISTS category VARCHAR(255) DEFAULT 'general',
ADD COLUMN IF NOT EXISTS type VARCHAR(255) DEFAULT 'manual',
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS prerequisites INTEGER[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS created_by INTEGER,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Update existing lessons with appropriate values
UPDATE lessons SET 
  category = CASE 
    WHEN title ILIKE '%grammar%' THEN 'grammar'
    WHEN title ILIKE '%vocabulary%' THEN 'vocabulary'
    WHEN title ILIKE '%conversation%' THEN 'conversation'
    ELSE 'general'
  END,
  type = 'manual',
  updated_at = NOW()
WHERE category = 'general';

-- Rename difficulty_level column to match new schema
ALTER TABLE lessons RENAME COLUMN difficulty_level TO difficulty_level_old;
ALTER TABLE lessons ADD COLUMN difficulty_level VARCHAR(255);

-- Convert enum values to strings
UPDATE lessons SET difficulty_level = 
  CASE difficulty_level_old
    WHEN 'Beginner' THEN 'beginner'
    WHEN 'Intermediate' THEN 'intermediate' 
    WHEN 'Advanced' THEN 'advanced'
    ELSE 'beginner'
  END;

-- Add new columns to user_progress table
ALTER TABLE user_progress 
ADD COLUMN IF NOT EXISTS status VARCHAR(255) DEFAULT 'not_started',
ADD COLUMN IF NOT EXISTS completion_percentage INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS time_spent INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS exercise_results JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS started_at TIMESTAMP DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMP DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS attempts INTEGER DEFAULT 1;

-- Update existing progress records
UPDATE user_progress SET 
  status = CASE 
    WHEN completed = true THEN 'completed'
    ELSE 'not_started'
  END,
  completion_percentage = CASE 
    WHEN completed = true THEN 100
    ELSE 0
  END,
  started_at = created_at,
  last_accessed_at = COALESCE(completed_at, created_at);

-- Create new tables for enhanced lesson system
CREATE TABLE IF NOT EXISTS lesson_paths (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(255) NOT NULL,
  difficulty VARCHAR(255) NOT NULL,
  is_adaptive BOOLEAN DEFAULT false,
  estimated_duration INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lesson_path_items (
  id SERIAL PRIMARY KEY,
  path_id INTEGER NOT NULL REFERENCES lesson_paths(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  is_optional BOOLEAN DEFAULT false,
  UNIQUE(path_id, lesson_id),
  UNIQUE(path_id, order_index)
);

CREATE TABLE IF NOT EXISTS user_lesson_paths (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  path_id INTEGER NOT NULL REFERENCES lesson_paths(id) ON DELETE CASCADE,
  current_lesson_id INTEGER,
  progress INTEGER DEFAULT 0,
  started_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  UNIQUE(user_id, path_id)
);

CREATE TABLE IF NOT EXISTS learning_goals (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(255) NOT NULL,
  target_date TIMESTAMP,
  is_completed BOOLEAN DEFAULT false,
  progress INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  learning_style VARCHAR(255) DEFAULT 'mixed',
  preferred_duration INTEGER DEFAULT 15,
  interests TEXT[] DEFAULT '{}',
  weak_areas TEXT[] DEFAULT '{}',
  strong_areas TEXT[] DEFAULT '{}',
  daily_goal INTEGER DEFAULT 30,
  reminder_time VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lesson_recommendations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(255) NOT NULL,
  difficulty VARCHAR(255) NOT NULL,
  priority VARCHAR(255) NOT NULL,
  reason TEXT NOT NULL,
  confidence FLOAT NOT NULL,
  is_generated BOOLEAN DEFAULT false,
  is_viewed BOOLEAN DEFAULT false,
  is_accepted BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP
);

-- Add foreign key constraint for lesson creator
ALTER TABLE lessons 
ADD CONSTRAINT fk_lesson_creator 
FOREIGN KEY (created_by) REFERENCES users(id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_lessons_category ON lessons(category);
CREATE INDEX IF NOT EXISTS idx_lessons_difficulty ON lessons(difficulty_level);
CREATE INDEX IF NOT EXISTS idx_lessons_type ON lessons(type);
CREATE INDEX IF NOT EXISTS idx_user_progress_status ON user_progress(status);
CREATE INDEX IF NOT EXISTS idx_lesson_recommendations_user ON lesson_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user ON user_preferences(user_id);

COMMIT;