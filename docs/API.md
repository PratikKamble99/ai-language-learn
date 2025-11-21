# 📋 API Documentation

> Comprehensive API reference for the AI Language Learning Assistant

## Base URL
```
Development: http://localhost:5000/api
Production: https://your-domain.com/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Response Format

All API responses follow this structure:
```json
{
  "success": boolean,
  "data": any,
  "error": string,
  "message": string
}
```

## Endpoints

### 🔐 Authentication

#### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "targetLanguage": "English",
  "proficiencyLevel": "Beginner"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "John Doe",
      "targetLanguage": "English",
      "proficiencyLevel": "Beginner"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login User
```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Get Current User
```http
GET /auth/me
```
*Requires authentication*

### 💬 Conversations

#### Get AI Chat Response
```http
POST /conversations/chat
```
*Requires authentication*

**Request Body:**
```json
{
  "message": "Hello, how are you?",
  "partnerName": "Emma",
  "partnerPersonality": "Friendly and encouraging",
  "conversationHistory": [
    {
      "role": "user",
      "content": "Hi there!"
    },
    {
      "role": "assistant",
      "content": "Hello! How can I help you today?"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "response": "I'm doing great, thank you! How are you feeling today?",
    "corrections": [
      {
        "original": "How you are?",
        "corrected": "How are you?",
        "explanation": "In English, we use 'How are you?' as the correct word order for this question."
      }
    ],
    "suggestions": [
      "Great conversation starter!",
      "Try adding more details about your day"
    ]
  }
}
```

#### Get Conversation History
```http
GET /conversations/history
```
*Requires authentication*

### 📚 Lessons

#### Get All Lessons
```http
GET /lessons
```
*Requires authentication*

**Query Parameters:**
- `language` (optional): Filter by language
- `level` (optional): Filter by difficulty level

#### Get English Lessons Preview
```http
GET /lessons/english/preview
```
*Public endpoint*

#### Generate AI Lesson
```http
POST /lessons/generate
```
*Requires authentication*

**Request Body:**
```json
{
  "topic": "Past Tense Verbs",
  "level": "Intermediate",
  "language": "English"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 123,
    "title": "Mastering Past Tense Verbs",
    "description": "Learn regular and irregular past tense verbs",
    "language": "English",
    "difficultyLevel": "Intermediate",
    "content": {
      "vocabulary": [
        {
          "word": "walked",
          "translation": "past tense of walk",
          "pronunciation": "/wɔːkt/",
          "example": "I walked to the store yesterday."
        }
      ],
      "examples": [
        "She studied English last night.",
        "They visited Paris in 2020."
      ],
      "exercises": [
        {
          "type": "multiple_choice",
          "question": "What is the past tense of 'go'?",
          "options": ["goed", "went", "gone", "going"],
          "correctAnswer": "went",
          "explanation": "'Went' is the irregular past tense form of 'go'."
        }
      ]
    }
  }
}
```

#### Get Lesson by ID
```http
GET /lessons/:id
```
*Requires authentication*

### 👤 Users

#### Get User Profile
```http
GET /users/profile
```
*Requires authentication*

### 🏆 Rewards

#### Get User Rewards
```http
GET /rewards
```
*Requires authentication*

### 💳 Subscriptions

#### Get Subscription Info
```http
GET /subscriptions
```
*Requires authentication*

### 🎙️ Voice

#### Voice Practice Endpoints
```http
GET /voice
```
*Requires authentication*

## Error Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **AI Endpoints**: 20 requests per minute per user
- **Authentication**: 5 requests per minute per IP

## Examples

### Complete Conversation Flow
```javascript
// 1. Login
const loginResponse = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const { token } = await loginResponse.json();

// 2. Start conversation
const chatResponse = await fetch('/api/conversations/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    message: 'Hello! I want to practice English.',
    partnerName: 'Emma'
  })
});

const chatData = await chatResponse.json();
console.log(chatData.data.response);
```

### Generate Custom Lesson
```javascript
const lessonResponse = await fetch('/api/lessons/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    topic: 'Business Presentations',
    level: 'Advanced',
    language: 'English'
  })
});

const lesson = await lessonResponse.json();
```