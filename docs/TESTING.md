# 🧪 Testing Guide

> Comprehensive testing strategy for the AI Language Learning Assistant

## Overview

This guide covers testing strategies, tools, and best practices for ensuring code quality and reliability across the full-stack application.

## Testing Strategy

### Testing Pyramid

```
    ┌─────────────────┐
    │   E2E Tests     │  ← Few, High-level, Slow
    │   (Playwright)  │
    ├─────────────────┤
    │ Integration     │  ← Some, API + DB, Medium
    │ Tests (Jest)    │
    ├─────────────────┤
    │   Unit Tests    │  ← Many, Fast, Isolated
    │ (Jest + RTL)    │
    └─────────────────┘
```

### Test Types

1. **Unit Tests**: Individual functions and components
2. **Integration Tests**: API endpoints with database
3. **End-to-End Tests**: Complete user workflows
4. **Performance Tests**: Load and stress testing
5. **Security Tests**: Authentication and authorization

## Frontend Testing

### Setup

```bash
# Install testing dependencies
cd client
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event vitest jsdom
```

### Vitest Configuration

```typescript
// client/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
  },
});
```

### Test Setup

```typescript
// client/src/test/setup.ts
import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock environment variables
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
```

### Component Testing

#### Testing React Components

```typescript
// client/src/components/__tests__/Layout.test.tsx
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Layout } from '../Layout';
import authSlice from '../../store/slices/authSlice';

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authSlice,
    },
    preloadedState: initialState,
  });
};

const renderWithProviders = (
  ui: React.ReactElement,
  { initialState = {}, ...renderOptions } = {}
) => {
  const store = createMockStore(initialState);
  
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </Provider>
  );

  return render(ui, { wrapper: Wrapper, ...renderOptions });
};

describe('Layout Component', () => {
  test('renders navigation for authenticated user', () => {
    const initialState = {
      auth: {
        user: { id: 1, name: 'John Doe', email: 'john@example.com' },
        token: 'mock-token',
        isLoading: false,
        error: null,
      },
    };

    renderWithProviders(
      <Layout>
        <div>Test Content</div>
      </Layout>,
      { initialState }
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Lessons')).toBeInTheDocument();
    expect(screen.getByText('Conversation')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  test('renders login link for unauthenticated user', () => {
    const initialState = {
      auth: {
        user: null,
        token: null,
        isLoading: false,
        error: null,
      },
    };

    renderWithProviders(
      <Layout>
        <div>Test Content</div>
      </Layout>,
      { initialState }
    );

    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Register')).toBeInTheDocument();
  });
});
```

#### Testing Pages with User Interactions

```typescript
// client/src/pages/__tests__/LoginPage.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { LoginPage } from '../LoginPage';
import { store } from '../../store';

const renderLoginPage = () => {
  return render(
    <Provider store={store}>
      <BrowserRouter>
        <LoginPage />
      </BrowserRouter>
    </Provider>
  );
};

describe('LoginPage', () => {
  test('renders login form elements', () => {
    renderLoginPage();

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
  });

  test('shows validation errors for empty fields', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const loginButton = screen.getByRole('button', { name: /login/i });
    await user.click(loginButton);

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  test('submits form with valid data', async () => {
    const user = userEvent.setup();
    
    // Mock fetch
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        success: true,
        data: {
          user: { id: 1, email: 'test@example.com', name: 'Test User' },
          token: 'mock-token'
        }
      })
    });

    renderLoginPage();

    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });
    });
  });
});
```

### Redux Testing

```typescript
// client/src/store/slices/__tests__/authSlice.test.ts
import { configureStore } from '@reduxjs/toolkit';
import authSlice, { loginUser, logout } from '../authSlice';

describe('authSlice', () => {
  let store: ReturnType<typeof configureStore>;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authSlice,
      },
    });
  });

  test('should handle initial state', () => {
    const state = store.getState().auth;
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  test('should handle logout', () => {
    // Set initial authenticated state
    store.dispatch({
      type: 'auth/loginUser/fulfilled',
      payload: {
        user: { id: 1, email: 'test@example.com' },
        token: 'mock-token'
      }
    });

    // Logout
    store.dispatch(logout());

    const state = store.getState().auth;
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
  });

  test('should handle login pending', () => {
    store.dispatch({ type: 'auth/loginUser/pending' });

    const state = store.getState().auth;
    expect(state.isLoading).toBe(true);
    expect(state.error).toBeNull();
  });

  test('should handle login fulfilled', () => {
    const userData = {
      user: { id: 1, email: 'test@example.com', name: 'Test User' },
      token: 'mock-token'
    };

    store.dispatch({
      type: 'auth/loginUser/fulfilled',
      payload: userData
    });

    const state = store.getState().auth;
    expect(state.isLoading).toBe(false);
    expect(state.user).toEqual(userData.user);
    expect(state.token).toBe(userData.token);
    expect(state.error).toBeNull();
  });
});
```

## Backend Testing

### Setup

```bash
# Install testing dependencies
cd server
npm install --save-dev jest supertest @types/jest @types/supertest ts-jest
```

### Jest Configuration

```javascript
// server/jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
  ],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  testTimeout: 10000,
};
```

### Test Database Setup

```typescript
// server/src/test/setup.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_db'
    }
  }
});

beforeAll(async () => {
  // Connect to test database
  await prisma.$connect();
});

beforeEach(async () => {
  // Clean up database before each test
  await prisma.user.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.conversation.deleteMany();
});

afterAll(async () => {
  // Disconnect from database
  await prisma.$disconnect();
});

export { prisma };
```

### API Testing

#### Authentication Tests

```typescript
// server/src/routes/__tests__/auth.test.ts
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../../index';
import { prisma } from '../../test/setup';

describe('Authentication Routes', () => {
  describe('POST /api/auth/register', () => {
    test('should create new user with valid data', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        targetLanguage: 'English',
        proficiencyLevel: 'Beginner'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(userData.email);
      expect(response.body.data.user.name).toBe(userData.name);
      expect(response.body.data.token).toBeDefined();

      // Verify user was created in database
      const user = await prisma.user.findUnique({
        where: { email: userData.email }
      });
      expect(user).toBeTruthy();
      expect(user?.name).toBe(userData.name);
    });

    test('should return error for duplicate email', async () => {
      // Create user first
      await prisma.user.create({
        data: {
          email: 'test@example.com',
          password: await bcrypt.hash('password123', 12),
          name: 'Existing User'
        }
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'New User'
        })
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('User already exists');
    });

    test('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: '123' // too short
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create test user
      await prisma.user.create({
        data: {
          email: 'test@example.com',
          password: await bcrypt.hash('password123', 12),
          name: 'Test User'
        }
      });
    });

    test('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('test@example.com');
      expect(response.body.data.token).toBeDefined();
    });

    test('should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid credentials');
    });
  });
});
```

#### Conversation Tests

```typescript
// server/src/routes/__tests__/conversations.test.ts
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../index';
import { prisma } from '../../test/setup';
import * as openaiService from '../../services/openai';

// Mock OpenAI service
jest.mock('../../services/openai');
const mockGetChatResponse = openaiService.getChatResponse as jest.MockedFunction<typeof openaiService.getChatResponse>;

describe('Conversation Routes', () => {
  let authToken: string;
  let userId: number;

  beforeEach(async () => {
    // Create test user
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        password: 'hashedpassword',
        name: 'Test User'
      }
    });
    userId = user.id;

    // Generate auth token
    authToken = jwt.sign({ userId }, process.env.JWT_SECRET!);
  });

  describe('POST /api/conversations/chat', () => {
    test('should process chat message and return AI response', async () => {
      // Mock OpenAI response
      mockGetChatResponse.mockResolvedValue({
        response: 'Hello! How can I help you today?',
        corrections: [],
        suggestions: ['Great conversation starter!']
      });

      const response = await request(app)
        .post('/api/conversations/chat')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          message: 'Hello, how are you?',
          partnerName: 'Emma',
          partnerPersonality: 'Friendly and encouraging'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.response).toBe('Hello! How can I help you today?');
      expect(response.body.data.suggestions).toContain('Great conversation starter!');

      // Verify conversation was saved
      const conversation = await prisma.conversation.findFirst({
        where: { userId }
      });
      expect(conversation).toBeTruthy();
      expect(conversation?.totalMessages).toBe(2);
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .post('/api/conversations/chat')
        .send({
          message: 'Hello'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access token required');
    });

    test('should validate message content', async () => {
      const response = await request(app)
        .post('/api/conversations/chat')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          message: '   ', // empty/whitespace message
          partnerName: 'Emma'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Message is required');
    });
  });

  describe('GET /api/conversations/history', () => {
    test('should return user conversation history', async () => {
      // Create test conversations
      await prisma.conversation.createMany({
        data: [
          {
            userId,
            title: 'Conversation 1',
            partnerName: 'Emma',
            messages: [
              { id: 'msg1', role: 'user', content: 'Hello', timestamp: new Date().toISOString() }
            ],
            totalMessages: 1
          },
          {
            userId,
            title: 'Conversation 2',
            partnerName: 'Alex',
            messages: [
              { id: 'msg2', role: 'user', content: 'Hi there', timestamp: new Date().toISOString() }
            ],
            totalMessages: 1
          }
        ]
      });

      const response = await request(app)
        .get('/api/conversations/history')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].title).toBe('Conversation 2'); // Most recent first
    });
  });
});
```

### Service Testing

```typescript
// server/src/services/__tests__/openai.test.ts
import { getChatResponse, generateLessonContent } from '../openai';

// Mock OpenAI
jest.mock('openai', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: jest.fn()
        }
      }
    }))
  };
});

describe('OpenAI Service', () => {
  describe('getChatResponse', () => {
    test('should generate appropriate response for beginner level', async () => {
      const mockCompletion = {
        choices: [{
          message: {
            content: 'Hello! I\'m doing great, thank you for asking! How are you feeling today?'
          }
        }]
      };

      const OpenAI = require('openai').default;
      const mockCreate = OpenAI().chat.completions.create;
      mockCreate.mockResolvedValue(mockCompletion);

      const result = await getChatResponse({
        message: 'Hello, how are you?',
        partnerName: 'Emma',
        partnerPersonality: 'Friendly and encouraging',
        conversationHistory: [],
        userLevel: 'Beginner'
      });

      expect(result.response).toBe('Hello! I\'m doing great, thank you for asking! How are you feeling today?');
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-3.5-turbo',
          max_tokens: 300,
          temperature: 0.7
        })
      );
    });

    test('should handle OpenAI API errors gracefully', async () => {
      const OpenAI = require('openai').default;
      const mockCreate = OpenAI().chat.completions.create;
      mockCreate.mockRejectedValue(new Error('API Error'));

      await expect(getChatResponse({
        message: 'Hello',
        partnerName: 'Emma',
        partnerPersonality: 'Friendly',
        conversationHistory: [],
        userLevel: 'Beginner'
      })).rejects.toThrow('Failed to get AI response');
    });
  });
});
```

## End-to-End Testing

### Playwright Setup

```bash
# Install Playwright
npm install --save-dev @playwright/test
npx playwright install
```

### Playwright Configuration

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### E2E Test Examples

```typescript
// e2e/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('user can register and login', async ({ page }) => {
    // Go to registration page
    await page.goto('/register');

    // Fill registration form
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.fill('[data-testid="name-input"]', 'Test User');
    await page.selectOption('[data-testid="language-select"]', 'English');
    await page.selectOption('[data-testid="level-select"]', 'Beginner');

    // Submit form
    await page.click('[data-testid="register-button"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('h1')).toContainText('Welcome back, Test User!');
  });

  test('user can logout and login again', async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.click('[data-testid="login-button"]');

    // Verify logged in
    await expect(page).toHaveURL('/dashboard');

    // Logout
    await page.click('[data-testid="user-menu"]');
    await page.click('[data-testid="logout-button"]');

    // Should redirect to landing page
    await expect(page).toHaveURL('/');
  });
});
```

```typescript
// e2e/conversation.spec.ts
import { test, expect } from '@playwright/test';

test.describe('AI Conversation', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.click('[data-testid="login-button"]');
    await expect(page).toHaveURL('/dashboard');
  });

  test('user can have conversation with AI', async ({ page }) => {
    // Go to conversation page
    await page.goto('/conversation');

    // Select AI partner
    await page.selectOption('[data-testid="partner-select"]', 'Emma');

    // Send message
    await page.fill('[data-testid="message-input"]', 'Hello, how are you today?');
    await page.click('[data-testid="send-button"]');

    // Wait for AI response
    await expect(page.locator('[data-testid="ai-message"]')).toBeVisible();
    
    // Verify message appears in chat
    await expect(page.locator('[data-testid="user-message"]')).toContainText('Hello, how are you today?');
  });

  test('user receives corrections for grammar mistakes', async ({ page }) => {
    await page.goto('/conversation');

    // Send message with grammar mistake
    await page.fill('[data-testid="message-input"]', 'How you are today?');
    await page.click('[data-testid="send-button"]');

    // Wait for response with corrections
    await expect(page.locator('[data-testid="correction-panel"]')).toBeVisible();
    await expect(page.locator('[data-testid="correction-panel"]')).toContainText('How are you');
  });
});
```

## Performance Testing

### Load Testing with Artillery

```bash
# Install Artillery
npm install --save-dev artillery
```

```yaml
# artillery-config.yml
config:
  target: 'http://localhost:5000'
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"
    - duration: 120
      arrivalRate: 50
      name: "Load test"
  defaults:
    headers:
      Content-Type: 'application/json'

scenarios:
  - name: "API Load Test"
    flow:
      - post:
          url: "/api/auth/login"
          json:
            email: "test@example.com"
            password: "password123"
          capture:
            - json: "$.data.token"
              as: "authToken"
      - post:
          url: "/api/conversations/chat"
          headers:
            Authorization: "Bearer {{ authToken }}"
          json:
            message: "Hello, how are you?"
            partnerName: "Emma"
```

### Frontend Performance Testing

```typescript
// client/src/test/performance.test.ts
import { render } from '@testing-library/react';
import { performance } from 'perf_hooks';
import { DashboardPage } from '../pages/DashboardPage';

describe('Performance Tests', () => {
  test('Dashboard renders within performance budget', () => {
    const start = performance.now();
    
    render(<DashboardPage />);
    
    const end = performance.now();
    const renderTime = end - start;
    
    // Should render within 100ms
    expect(renderTime).toBeLessThan(100);
  });
});
```

## Test Scripts

### Package.json Scripts

```json
{
  "scripts": {
    "test": "npm run test:unit && npm run test:integration && npm run test:e2e",
    "test:unit": "vitest run",
    "test:unit:watch": "vitest",
    "test:integration": "cd server && npm test",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:performance": "artillery run artillery-config.yml",
    "test:coverage": "vitest run --coverage",
    "test:ci": "npm run test:unit && npm run test:integration"
  }
}
```

## Continuous Integration

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
    - uses: actions/checkout@v3

    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'

    - name: Install dependencies
      run: |
        npm ci
        cd server && npm ci
        cd ../client && npm ci

    - name: Run backend tests
      env:
        TEST_DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
        JWT_SECRET: test-secret-key
      run: |
        cd server
        npx prisma migrate deploy
        npm test

    - name: Run frontend tests
      run: |
        cd client
        npm run test:unit

    - name: Run E2E tests
      run: |
        npm run build
        npm run test:e2e

    - name: Upload coverage reports
      uses: codecov/codecov-action@v3
```

## Best Practices

### Testing Guidelines

1. **Write tests first** (TDD approach when possible)
2. **Test behavior, not implementation**
3. **Keep tests simple and focused**
4. **Use descriptive test names**
5. **Mock external dependencies**
6. **Test edge cases and error conditions**
7. **Maintain test data isolation**
8. **Regular test maintenance**

### Code Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: Cover all API endpoints
- **E2E Tests**: Cover critical user journeys
- **Performance Tests**: Key user interactions

### Test Data Management

```typescript
// test/factories/userFactory.ts
export const createTestUser = (overrides = {}) => ({
  email: 'test@example.com',
  password: 'password123',
  name: 'Test User',
  targetLanguage: 'English',
  proficiencyLevel: 'Beginner',
  ...overrides
});

export const createTestLesson = (overrides = {}) => ({
  title: 'Test Lesson',
  description: 'A test lesson',
  language: 'English',
  difficultyLevel: 'Beginner',
  content: {
    vocabulary: [],
    exercises: []
  },
  ...overrides
});
```

This comprehensive testing guide ensures robust quality assurance across the entire application stack.