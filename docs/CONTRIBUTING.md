# 🤝 Contributing Guide

> Guidelines for contributing to the AI Language Learning Assistant project

## Welcome Contributors! 🎉

Thank you for your interest in contributing to the AI Language Learning Assistant! This guide will help you get started with contributing to our open-source language learning platform.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Issue Guidelines](#issue-guidelines)
- [Testing Requirements](#testing-requirements)
- [Documentation](#documentation)

## Code of Conduct

### Our Pledge

We are committed to making participation in this project a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity and expression, level of experience, nationality, personal appearance, race, religion, or sexual identity and orientation.

### Our Standards

**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints and experiences
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes:**
- Harassment, trolling, or discriminatory comments
- Publishing others' private information without permission
- Other conduct which could reasonably be considered inappropriate

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL (or Docker)
- Git
- OpenAI API key (for AI features)

### Fork and Clone

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/ai-language-tutor.git
   cd ai-language-tutor
   ```

3. **Add upstream remote**:
   ```bash
   git remote add upstream https://github.com/ORIGINAL_OWNER/ai-language-tutor.git
   ```

### Initial Setup

1. **Install dependencies**:
   ```bash
   npm run install-all
   ```

2. **Set up environment variables**:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   # Edit the .env files with your configuration
   ```

3. **Set up database**:
   ```bash
   cd server
   npm run db:push
   npm run db:seed
   cd ..
   ```

4. **Run tests** to ensure everything works:
   ```bash
   npm test
   ```

5. **Start development servers**:
   ```bash
   npm run dev
   ```

## Development Workflow

### Branch Strategy

We use **Git Flow** with the following branches:

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `bugfix/*` - Bug fixes
- `hotfix/*` - Critical production fixes

### Creating a Feature Branch

```bash
# Update your local develop branch
git checkout develop
git pull upstream develop

# Create and switch to feature branch
git checkout -b feature/your-feature-name

# Make your changes and commit
git add .
git commit -m "feat: add new feature description"

# Push to your fork
git push origin feature/your-feature-name
```

### Keeping Your Fork Updated

```bash
# Fetch upstream changes
git fetch upstream

# Update develop branch
git checkout develop
git merge upstream/develop
git push origin develop

# Rebase your feature branch (if needed)
git checkout feature/your-feature-name
git rebase develop
```

## Coding Standards

### TypeScript/JavaScript

We follow **strict TypeScript** configuration with these guidelines:

#### Code Style
```typescript
// ✅ Good - Use explicit types
interface User {
  id: number;
  email: string;
  name: string;
}

const createUser = (userData: Omit<User, 'id'>): User => {
  return {
    id: generateId(),
    ...userData
  };
};

// ✅ Good - Use meaningful names
const getUserLessons = async (userId: number): Promise<Lesson[]> => {
  return await lessonService.findByUserId(userId);
};

// ❌ Bad - Avoid any types
const processData = (data: any) => {
  return data.something;
};
```

#### React Components
```typescript
// ✅ Good - Functional components with proper typing
interface LessonCardProps {
  lesson: Lesson;
  onComplete: (lessonId: number) => void;
  isCompleted?: boolean;
}

export const LessonCard: React.FC<LessonCardProps> = ({
  lesson,
  onComplete,
  isCompleted = false
}) => {
  const handleClick = useCallback(() => {
    onComplete(lesson.id);
  }, [lesson.id, onComplete]);

  return (
    <div className="lesson-card">
      <h3>{lesson.title}</h3>
      <button onClick={handleClick} disabled={isCompleted}>
        {isCompleted ? 'Completed' : 'Start Lesson'}
      </button>
    </div>
  );
};
```

### CSS/Styling

We use **Tailwind CSS** with these conventions:

```typescript
// ✅ Good - Use Tailwind classes with consistent patterns
<div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm border border-gray-200">
  <h2 className="text-xl font-semibold text-gray-900">Title</h2>
  <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
    Action
  </button>
</div>

// ✅ Good - Extract complex styles to components
const buttonStyles = {
  primary: 'px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500',
  secondary: 'px-4 py-2 bg-gray-200 text-gray-900 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500'
};
```

### Backend API

```typescript
// ✅ Good - Consistent API response format
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ✅ Good - Proper error handling
export const createLesson = async (req: Request, res: Response) => {
  try {
    const { title, description, content } = req.body;
    
    const lesson = await prisma.lesson.create({
      data: { title, description, content }
    });

    res.status(201).json({
      success: true,
      data: lesson,
      message: 'Lesson created successfully'
    });
  } catch (error) {
    logger.error('Failed to create lesson:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create lesson'
    });
  }
};
```

### Database

```typescript
// ✅ Good - Use Prisma with proper types
const getUserWithLessons = async (userId: number) => {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userLessons: {
        include: {
          lesson: true
        },
        orderBy: {
          completedAt: 'desc'
        }
      }
    }
  });
};

// ✅ Good - Handle database errors
const updateUserProgress = async (userId: number, points: number) => {
  try {
    return await prisma.user.update({
      where: { id: userId },
      data: {
        totalPoints: { increment: points },
        lastActiveDate: new Date()
      }
    });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new Error('User not found');
    }
    throw error;
  }
};
```

## Commit Guidelines

We follow **Conventional Commits** specification:

### Commit Message Format
```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Examples
```bash
# Feature commits
git commit -m "feat(auth): add JWT token refresh functionality"
git commit -m "feat(lessons): implement AI lesson generation"

# Bug fix commits
git commit -m "fix(api): handle missing user in conversation endpoint"
git commit -m "fix(ui): correct responsive layout on mobile devices"

# Documentation commits
git commit -m "docs: update API documentation for conversation endpoints"
git commit -m "docs(readme): add installation instructions for Windows"

# Breaking changes
git commit -m "feat(api)!: change user authentication to use OAuth2

BREAKING CHANGE: The authentication system now requires OAuth2 tokens instead of JWT tokens."
```

## Pull Request Process

### Before Submitting

1. **Update your branch** with the latest changes:
   ```bash
   git checkout develop
   git pull upstream develop
   git checkout your-feature-branch
   git rebase develop
   ```

2. **Run all tests**:
   ```bash
   npm test
   npm run test:e2e
   ```

3. **Check code quality**:
   ```bash
   npm run lint
   npm run type-check
   ```

4. **Update documentation** if needed

### PR Template

When creating a pull request, use this template:

```markdown
## Description
Brief description of what this PR does.

## Type of Change
- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] E2E tests pass
- [ ] Manual testing completed

## Screenshots (if applicable)
Add screenshots to help explain your changes.

## Checklist
- [ ] My code follows the project's coding standards
- [ ] I have performed a self-review of my code
- [ ] I have commented my code, particularly in hard-to-understand areas
- [ ] I have made corresponding changes to the documentation
- [ ] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally with my changes
```

### Review Process

1. **Automated checks** must pass (CI/CD pipeline)
2. **Code review** by at least one maintainer
3. **Testing** in staging environment
4. **Approval** from project maintainer

## Issue Guidelines

### Bug Reports

Use the bug report template:

```markdown
**Describe the bug**
A clear and concise description of what the bug is.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected behavior**
A clear and concise description of what you expected to happen.

**Screenshots**
If applicable, add screenshots to help explain your problem.

**Environment:**
- OS: [e.g. iOS]
- Browser [e.g. chrome, safari]
- Version [e.g. 22]

**Additional context**
Add any other context about the problem here.
```

### Feature Requests

Use the feature request template:

```markdown
**Is your feature request related to a problem? Please describe.**
A clear and concise description of what the problem is.

**Describe the solution you'd like**
A clear and concise description of what you want to happen.

**Describe alternatives you've considered**
A clear and concise description of any alternative solutions or features you've considered.

**Additional context**
Add any other context or screenshots about the feature request here.
```

## Testing Requirements

### Required Tests

All contributions must include appropriate tests:

1. **Unit Tests** for new functions/components
2. **Integration Tests** for API endpoints
3. **E2E Tests** for new user workflows

### Test Examples

```typescript
// Unit test example
describe('LessonCard Component', () => {
  test('renders lesson title and description', () => {
    const mockLesson = {
      id: 1,
      title: 'Test Lesson',
      description: 'Test Description'
    };

    render(<LessonCard lesson={mockLesson} onComplete={jest.fn()} />);
    
    expect(screen.getByText('Test Lesson')).toBeInTheDocument();
    expect(screen.getByText('Test Description')).toBeInTheDocument();
  });
});

// Integration test example
describe('POST /api/lessons', () => {
  test('creates new lesson with valid data', async () => {
    const lessonData = {
      title: 'New Lesson',
      description: 'Lesson description',
      language: 'English',
      difficultyLevel: 'Beginner'
    };

    const response = await request(app)
      .post('/api/lessons')
      .set('Authorization', `Bearer ${authToken}`)
      .send(lessonData)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe(lessonData.title);
  });
});
```

## Documentation

### Code Documentation

```typescript
/**
 * Generates AI-powered lesson content based on topic and difficulty level
 * 
 * @param topic - The lesson topic (e.g., "Past Tense Verbs")
 * @param level - Difficulty level: "Beginner" | "Intermediate" | "Advanced"
 * @param language - Target language for the lesson
 * @returns Promise<LessonContent> - Generated lesson with vocabulary, grammar, and exercises
 * 
 * @example
 * ```typescript
 * const lesson = await generateLessonContent(
 *   "Business English", 
 *   "Intermediate", 
 *   "English"
 * );
 * ```
 */
export async function generateLessonContent(
  topic: string,
  level: DifficultyLevel,
  language: string
): Promise<LessonContent> {
  // Implementation
}
```

### README Updates

When adding new features, update relevant documentation:

- API endpoints in `docs/API.md`
- Database changes in `docs/DATABASE.md`
- Frontend components in `docs/FRONTEND.md`
- Deployment steps in `docs/DEPLOYMENT.md`

## Recognition

### Contributors

All contributors will be recognized in:
- `CONTRIBUTORS.md` file
- GitHub contributors section
- Release notes for significant contributions

### Contribution Types

We recognize various types of contributions:
- 💻 Code
- 📖 Documentation
- 🐛 Bug reports
- 💡 Ideas & suggestions
- 🎨 Design
- 🌍 Translation
- 📢 Outreach

## Getting Help

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and ideas
- **Discord**: Real-time chat (link in README)
- **Email**: maintainers@ai-language-tutor.com

### Mentorship

New contributors can request mentorship:
- Comment on issues with "I'd like to work on this"
- Tag maintainers for guidance
- Join our Discord for real-time help

## License

By contributing to this project, you agree that your contributions will be licensed under the same license as the project (MIT License).

---

**Thank you for contributing to the AI Language Learning Assistant! 🚀**

Your contributions help make language learning accessible to everyone around the world.