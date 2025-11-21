# 🚀 Quick Start - Simple Auth System

## ✅ What You Have Now

A completely functional authentication system using:
- ✅ **Axios** (not fetch)
- ✅ **NO classes** - just simple functions
- ✅ **React Context** (not Redux)
- ✅ **Clean, simple code**

## 🎯 How to Use It

### Step 1: Update Your Main Entry Point

Open `client/src/main.tsx` and replace:

```typescript
import App from './App';
```

With:

```typescript
import NewApp from './NewApp';
```

Then use `<NewApp />` instead of `<App />`:

```typescript
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <NewApp />
  </React.StrictMode>
);
```

### Step 2: Start Your Servers

```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

### Step 3: Test the Login

1. Open http://localhost:5173
2. You'll be redirected to `/login`
3. Click **"🚀 Quick Login (Test Account)"**
4. You should see the dashboard!

## 📁 New File Structure

```
client/src/
├── services/
│   ├── fetchApi.ts          ← Simple axios functions (NO classes)
│   └── auth.ts              ← Auth functions (NO classes)
├── contexts/
│   └── AuthContext.tsx      ← React Context for auth state
├── components/
│   └── ProtectedRoute.tsx   ← Route protection
├── pages/
│   ├── LoginPage.tsx        ← Login form
│   ├── RegisterPage.tsx     ← Registration form
│   └── Dashboard.tsx        ← User dashboard
└── NewApp.tsx               ← Main app with routes
```

## 🔧 How It Works

### 1. API Calls (No Classes!)

```typescript
// Import the functions
import * as api from './services/fetchApi';

// Use them directly
const data = await api.get('/endpoint');
const result = await api.post('/endpoint', { data });
const full = await api.postFull('/endpoint', { data });
```

### 2. Authentication (No Classes!)

```typescript
// Import the functions
import { login, logout, getCurrentUser } from './services/auth';

// Use them directly
await login({ email, password });
const user = getCurrentUser();
logout();
```

### 3. Auth Context (No Redux!)

```typescript
// In your component
import { useAuth } from './contexts/AuthContext';

function MyComponent() {
  const { user, isAuthenticated, logout } = useAuth();
  
  return (
    <div>
      <p>Welcome {user?.name}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### 4. Protected Routes

```typescript
import ProtectedRoute from './components/ProtectedRoute';

<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

## 🧪 Test Accounts

### Quick Login (Built-in)
- Click the "🚀 Quick Login" button
- Uses: `test@example.com` / `Test123!@#`

### Manual Login
- Email: `test@example.com`
- Password: `Test123!@#`

### Register New Account
- Go to `/register`
- Fill in the form
- Create your own account

## 📊 Features

### Login Page
- ✅ Email/password fields
- ✅ Quick login button for testing
- ✅ Error handling
- ✅ Loading states
- ✅ Link to registration

### Register Page
- ✅ Full name, email, password
- ✅ Native language selection
- ✅ Target language selection
- ✅ Proficiency level
- ✅ Form validation
- ✅ Link to login

### Dashboard
- ✅ Welcome message with user name
- ✅ Stats cards (lessons, level, language)
- ✅ Quick action buttons
- ✅ Navigation to all features
- ✅ Logout button

### Protected Routes
- ✅ Auto redirect to login if not authenticated
- ✅ Loading spinner while checking auth
- ✅ Preserves intended destination
- ✅ Works with all existing pages

## 🎯 All Features Work

The new simple API works with:
- ✅ Conversations (`/conversations`)
- ✅ Real-time voice (`/conversations/realtime`)
- ✅ Lessons (`/lessons`)
- ✅ Voice practice (`/voice`)
- ✅ Analytics (`/analytics`)

## 🔄 Already Updated

These files already use the new simple API:
- ✅ `ConversationPage.tsx`
- ✅ `RealTimeConversationPage.tsx`

## 💡 Usage Examples

### Making API Calls

```typescript
import * as api from './services/fetchApi';

// GET request
const lessons = await api.get('/lessons');

// POST request
const result = await api.post('/conversations/chat', {
  message: 'Hello',
  partnerName: 'AI Tutor'
});

// POST with full response (for auth)
const authResponse = await api.postFull('/auth/login', {
  email: 'user@example.com',
  password: 'password123'
});

// Upload file
const formData = new FormData();
formData.append('audio', audioBlob);
const transcription = await api.postFormData('/audio/transcribe', formData);

// With AbortController
const controller = new AbortController();
const data = await api.get('/endpoint', controller.signal);
// Later: controller.abort();
```

### Using Auth

```typescript
import { login, register, logout, getCurrentUser, isAuthenticated } from './services/auth';

// Login
try {
  const { user, token } = await login({
    email: 'user@example.com',
    password: 'password123'
  });
  console.log('Logged in:', user);
} catch (error) {
  console.error('Login failed:', error.message);
}

// Register
try {
  const { user, token } = await register({
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
    nativeLanguage: 'English',
    targetLanguage: 'Spanish',
    proficiencyLevel: 'Beginner'
  });
  console.log('Registered:', user);
} catch (error) {
  console.error('Registration failed:', error.message);
}

// Check auth status
if (isAuthenticated()) {
  const user = getCurrentUser();
  console.log('Current user:', user);
}

// Logout
logout(); // Clears storage and redirects to login
```

### Using Auth Context

```typescript
import { useAuth } from './contexts/AuthContext';

function MyComponent() {
  const { user, isAuthenticated, loading, login, logout, refreshUser } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <div>Please login</div>;
  }

  return (
    <div>
      <h1>Welcome {user?.name}!</h1>
      <p>Email: {user?.email}</p>
      <p>Learning: {user?.targetLanguage}</p>
      <p>Level: {user?.proficiencyLevel}</p>
      <button onClick={logout}>Logout</button>
      <button onClick={refreshUser}>Refresh Profile</button>
    </div>
  );
}
```

## 🎉 That's It!

You now have a fully functional, simple authentication system with:
- ✅ No classes - just functions
- ✅ Axios for HTTP requests
- ✅ React Context for state
- ✅ Clean, maintainable code
- ✅ All features working

**Just update your main.tsx and start using it!** 🚀
