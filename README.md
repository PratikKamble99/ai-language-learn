# AI Language Learning Assistant

A comprehensive language learning platform with AI-powered conversation, gamification, and subscription plans. **Specializing in English learning** with support for 12+ languages.

## Features

- 🇺🇸 **English Learning Focus** - Specialized content for English learners worldwide
- 🧠 AI Conversation Tutor with real-time chat
- 📚 Personalized lesson library with quizzes (English + 12 languages)
- 🎮 Gamified reward system with streaks and badges
- 🧩 AI Voice Coach with pronunciation scoring
- 💎 Freemium subscription model
- 📊 Learning analytics dashboard
- 💼 Business English, Academic English, and Conversational English tracks

## Tech Stack

**Frontend:** React + TypeScript + Tailwind CSS + Redux Toolkit
**Backend:** Node.js + Express + TypeScript + Zod validation
**Database:** PostgreSQL with Prisma ORM
**AI Services:** OpenAI API, Whisper API

## Quick Start

✅ **Database is already configured and seeded with English lessons!**

```bash
# 1. Install dependencies
npm run install-all

# 2. Test the setup (optional)
node test-setup.js

# 3. Start development servers
npm run dev
```

Visit http://localhost:3000 to see the application!

### 🎯 What's Ready:
- ✅ Database connected (Neon PostgreSQL)
- ✅ English lessons seeded (4 lessons across all levels)
- ✅ Reward system configured
- ✅ API endpoints working
- ✅ Frontend and backend builds successful

### 🧪 Test API:
```bash
# Test English lessons preview
curl http://localhost:4000/api/lessons/english/preview

# Test health check
curl http://localhost:4000/api/health
```

## Project Structure

```
├── client/                 # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── store/          # Redux store and slices
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript type definitions
│   │   └── utils/          # Utility functions
├── server/                 # Node.js + TypeScript backend
│   ├── src/
│   │   ├── routes/         # API route handlers
│   │   ├── middleware/     # Express middleware
│   │   ├── services/       # Business logic services
│   │   └── types/          # TypeScript type definitions

└── docs/                   # Documentation
```

## Environment Setup

### Backend (.env)
```
DATABASE_URL="postgresql://username:password@localhost:5432/ai_language_tutor"
JWT_SECRET=your-super-secret-jwt-key-here
OPENAI_API_KEY=your-openai-api-key-here
STRIPE_SECRET_KEY=your-stripe-secret-key-here
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## 📖 Documentation

- [🏗️ Architecture Overview](./docs/ARCHITECTURE.md)
- [📋 API Documentation](./docs/API.md)
- [🗄️ Database Schema](./docs/DATABASE.md)
- [🎨 Frontend Guide](./docs/FRONTEND.md)
- [⚙️ Backend Guide](./docs/BACKEND.md)
- [🚀 Deployment Guide](./docs/DEPLOYMENT.md)
- [🧪 Testing Guide](./docs/TESTING.md)
- [🤝 Contributing Guide](./docs/CONTRIBUTING.md)