# 🎨 Frontend Guide

> Complete guide to the React TypeScript frontend application

## Overview

The frontend is built with React 18, TypeScript, and Vite for fast development. It uses Tailwind CSS for styling, Redux Toolkit for state management, and React Router for navigation.

## Tech Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: Redux Toolkit + RTK Query
- **Routing**: React Router v6
- **Icons**: Lucide React
- **HTTP Client**: Fetch API with RTK Query
- **Development**: ESLint, Prettier

## Project Structure

```
client/src/
├── components/          # Reusable UI components
│   ├── Layout.tsx      # Main app layout
│   ├── Navbar.tsx      # Navigation component
│   └── ui/             # Basic UI components
├── pages/              # Page components
│   ├── LandingPage.tsx # Public landing page
│   ├── LoginPage.tsx   # Authentication
│   ├── RegisterPage.tsx
│   ├── DashboardPage.tsx
│   ├── LessonsPage.tsx
│   ├── ConversationPage.tsx
│   ├── VoicePage.tsx
│   ├── AnalyticsPage.tsx
│   └── SubscriptionPage.tsx
├── store/              # Redux store
│   ├── index.ts        # Store configuration
│   └── slices/         # Redux slices
│       ├── authSlice.ts
│       ├── lessonsSlice.ts
│       └── conversationSlice.ts
├── services/           # API services
│   └── api.ts          # RTK Query API
├── types/              # TypeScript definitions
│   └── index.ts
├── utils/              # Utility functions
│   └── helpers.ts
├── App.tsx             # Main app component
└── main.tsx            # Entry point
```

## Key Components

### Layout Component
The main layout wrapper that provides consistent navigation and structure.

```typescript
// components/Layout.tsx
interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user } = useSelector((state: RootState) => state.auth);
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
};
```

### Authentication Pages

#### Login Page
```typescript
// pages/LoginPage.tsx
export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await dispatch(loginUser({ email, password }));
      if (result.type === 'auth/login/fulfilled') {
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full p-3 border rounded-lg"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full p-3 border rounded-lg"
          required
        />
        <button
          type="submit"
          className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700"
        >
          Login
        </button>
      </form>
    </div>
  );
};
```

### Learning Pages

#### Dashboard Page
Shows user progress, recent activities, and quick access to features.

```typescript
// pages/DashboardPage.tsx
export const DashboardPage: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const { data: lessons } = useGetLessonsQuery();
  const { data: rewards } = useGetRewardsQuery();

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h1 className="text-2xl font-bold mb-4">
          Welcome back, {user?.name}! 👋
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="Current Streak"
            value={user?.currentStreak || 0}
            icon={<Flame className="w-6 h-6 text-orange-500" />}
          />
          <StatCard
            title="Total Points"
            value={user?.totalPoints || 0}
            icon={<Star className="w-6 h-6 text-yellow-500" />}
          />
          <StatCard
            title="Lessons Completed"
            value={lessons?.filter(l => l.completed).length || 0}
            icon={<BookOpen className="w-6 h-6 text-blue-500" />}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <RecentLessons lessons={lessons} />
        <RecentRewards rewards={rewards} />
      </div>
    </div>
  );
};
```

#### Conversation Page
Real-time AI chat interface with message history and corrections.

```typescript
// pages/ConversationPage.tsx
export const ConversationPage: React.FC = () => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState('Emma');

  const sendMessage = async () => {
    if (!message.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/conversations/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          message: message,
          partnerName: selectedPartner,
          conversationHistory: messages
        })
      });

      const data = await response.json();
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.data.response,
        timestamp: new Date().toISOString(),
        corrections: data.data.corrections,
        suggestions: data.data.suggestions
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm h-[600px] flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              Conversation with {selectedPartner}
            </h2>
            <PartnerSelector
              selected={selectedPartner}
              onChange={setSelectedPartner}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          {isLoading && <TypingIndicator />}
        </div>

        <div className="p-4 border-t">
          <div className="flex space-x-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your message..."
              className="flex-1 p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !message.trim()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
```

## State Management

### Redux Store Configuration
```typescript
// store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import { api } from '../services/api';
import authSlice from './slices/authSlice';
import lessonsSlice from './slices/lessonsSlice';
import conversationSlice from './slices/conversationSlice';

export const store = configureStore({
  reducer: {
    auth: authSlice,
    lessons: lessonsSlice,
    conversation: conversationSlice,
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

### Auth Slice
```typescript
// store/slices/authSlice.ts
interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      localStorage.removeItem('token');
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        localStorage.setItem('token', action.payload.token);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});
```

## API Integration

### RTK Query Setup
```typescript
// services/api.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['User', 'Lesson', 'Conversation', 'Reward'],
  endpoints: (builder) => ({
    getUser: builder.query<User, void>({
      query: () => 'auth/me',
      providesTags: ['User'],
    }),
    getLessons: builder.query<Lesson[], void>({
      query: () => 'lessons',
      providesTags: ['Lesson'],
    }),
    generateLesson: builder.mutation<Lesson, GenerateLessonRequest>({
      query: (data) => ({
        url: 'lessons/generate',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Lesson'],
    }),
  }),
});

export const {
  useGetUserQuery,
  useGetLessonsQuery,
  useGenerateLessonMutation,
} = api;
```

## Styling with Tailwind CSS

### Configuration
```javascript
// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
```

### Component Styling Patterns
```typescript
// Consistent button styles
const buttonStyles = {
  base: 'px-4 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2',
  primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
  secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
};

// Usage
<button className={`${buttonStyles.base} ${buttonStyles.primary}`}>
  Click me
</button>
```

## Performance Optimization

### Code Splitting
```typescript
// Lazy load pages
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LessonsPage = lazy(() => import('./pages/LessonsPage'));

// In App.tsx
<Suspense fallback={<LoadingSpinner />}>
  <Routes>
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/lessons" element={<LessonsPage />} />
  </Routes>
</Suspense>
```

### Memoization
```typescript
// Memoize expensive calculations
const expensiveValue = useMemo(() => {
  return lessons.filter(lesson => lesson.completed).length;
}, [lessons]);

// Memoize callback functions
const handleLessonClick = useCallback((lessonId: number) => {
  navigate(`/lessons/${lessonId}`);
}, [navigate]);
```

## Testing

### Component Testing
```typescript
// __tests__/LoginPage.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { LoginPage } from '../pages/LoginPage';
import { store } from '../store';

test('renders login form', () => {
  render(
    <Provider store={store}>
      <LoginPage />
    </Provider>
  );
  
  expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
});
```

## Build and Deployment

### Development
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment Variables
```env
# .env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Production Build
The build process creates optimized static files in the `dist/` directory, ready for deployment to any static hosting service like Vercel, Netlify, or AWS S3.