"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const auth_1 = require("../middleware/auth");
const openai_1 = require("../services/openai");
const database_1 = __importDefault(require("../config/database"));
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const lessonSearchSchema = zod_1.z.object({
    search: zod_1.z.string().optional(),
    category: zod_1.z.enum(['grammar', 'vocabulary', 'conversation', 'pronunciation', 'listening', 'reading', 'writing']).optional(),
    difficulty: zod_1.z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    type: zod_1.z.enum(['manual', 'ai_generated', 'adaptive', 'personalized']).optional(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    duration: zod_1.z.object({
        min: zod_1.z.number().optional(),
        max: zod_1.z.number().optional()
    }).optional()
});
const aiLessonRequestSchema = zod_1.z.object({
    topic: zod_1.z.string().min(1),
    difficulty: zod_1.z.enum(['beginner', 'intermediate', 'advanced']),
    category: zod_1.z.enum(['grammar', 'vocabulary', 'conversation', 'pronunciation', 'listening', 'reading', 'writing']),
    userLevel: zod_1.z.string(),
    userInterests: zod_1.z.array(zod_1.z.string()).default([]),
    weakAreas: zod_1.z.array(zod_1.z.string()).default([]),
    preferredStyle: zod_1.z.enum(['visual', 'auditory', 'kinesthetic', 'mixed']).default('mixed'),
    duration: zod_1.z.number().min(5).max(60).default(15)
});
const lessonProgressSchema = zod_1.z.object({
    lessonId: zod_1.z.string(),
    completionPercentage: zod_1.z.number().min(0).max(100),
    score: zod_1.z.number().min(0).max(100).optional(),
    timeSpent: zod_1.z.number().min(0),
    exerciseResults: zod_1.z.array(zod_1.z.object({
        exerciseId: zod_1.z.string(),
        isCorrect: zod_1.z.boolean(),
        userAnswer: zod_1.z.union([zod_1.z.string(), zod_1.z.array(zod_1.z.string())]),
        timeSpent: zod_1.z.number(),
        hintsUsed: zod_1.z.number().default(0),
        attempts: zod_1.z.number().default(1)
    })).default([])
});
router.get('/', async (req, res, next) => {
    try {
        const { category, difficulty, type, limit = 20, offset = 0 } = req.query;
        const where = {};
        if (category)
            where.category = category;
        if (difficulty)
            where.difficultyLevel = difficulty;
        if (type)
            where.type = type;
        const lessons = await database_1.default.lesson.findMany({
            where,
            take: parseInt(limit),
            skip: parseInt(offset),
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { progress: true }
                }
            }
        });
        const response = {
            success: true,
            data: lessons
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/search', async (req, res, next) => {
    try {
        const searchParams = lessonSearchSchema.parse(req.body);
        const where = {};
        if (searchParams.search) {
            where.OR = [
                { title: { contains: searchParams.search, mode: 'insensitive' } },
                { description: { contains: searchParams.search, mode: 'insensitive' } }
            ];
        }
        if (searchParams.category)
            where.category = searchParams.category;
        if (searchParams.difficulty)
            where.difficultyLevel = searchParams.difficulty;
        if (searchParams.type)
            where.type = searchParams.type;
        if (searchParams.duration) {
            if (searchParams.duration.min)
                where.estimatedDuration = { gte: searchParams.duration.min };
            if (searchParams.duration.max) {
                where.estimatedDuration = {
                    ...where.estimatedDuration,
                    lte: searchParams.duration.max
                };
            }
        }
        const lessons = await database_1.default.lesson.findMany({
            where,
            take: 50,
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { progress: true }
                }
            }
        });
        const response = {
            success: true,
            data: lessons
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/recommendations/:userId', async (req, res, next) => {
    try {
        const { userId } = req.params;
        const user = await database_1.default.user.findUnique({
            where: { id: parseInt(userId) },
            include: {
                progress: {
                    include: { lesson: true },
                    orderBy: { createdAt: 'desc' },
                    take: 20
                },
                conversations: {
                    orderBy: { createdAt: 'desc' },
                    take: 10
                }
            }
        });
        if (!user) {
            res.status(404).json({ success: false, error: 'User not found' });
            return;
        }
        const completedLessons = user.progress
            .filter((p) => p.completed === true)
            .map((p) => p.lesson.id.toString());
        const averageScore = user.progress.length > 0
            ? user.progress.reduce((sum, p) => sum + (p.score || 0), 0) / user.progress.length
            : 0;
        const weakAreas = user.progress
            .filter((p) => (p.score || 0) < 70)
            .map((p) => p.lesson.category || 'general')
            .filter((category, index, self) => self.indexOf(category) === index);
        const strongAreas = user.progress
            .filter((p) => (p.score || 0) >= 85)
            .map((p) => p.lesson.category || 'general')
            .filter((category, index, self) => self.indexOf(category) === index);
        const availableLessons = await database_1.default.lesson.findMany({
            where: {
                id: {
                    notIn: completedLessons.map((id) => parseInt(id))
                }
            },
            take: 10
        });
        let recommendations = [];
        if (availableLessons.length > 0) {
            recommendations = availableLessons.map((lesson) => ({
                lessonId: lesson.id.toString(),
                title: lesson.title,
                category: lesson.category,
                difficulty: lesson.difficultyLevel.toLowerCase(),
                priority: 'high',
                reason: `Recommended based on your ${user.proficiencyLevel} level`,
                confidence: 0.85,
                estimatedDuration: lesson.estimatedDuration,
                focusAreas: [lesson.category],
                adaptations: []
            }));
        }
        else {
            const userProfile = {
                userId,
                proficiencyLevel: user.proficiencyLevel,
                completedLessons,
                weakAreas,
                strongAreas,
                interests: [],
                learningGoals: [],
                recentPerformance: user.progress.slice(0, 5)
            };
            try {
                recommendations = await openai_1.openaiService.generatePersonalizedRecommendations(userProfile);
                recommendations = recommendations.map((rec) => ({
                    ...rec,
                    lessonId: availableLessons[0]?.id.toString() || '1'
                }));
            }
            catch (error) {
                console.error('AI recommendations failed:', error);
                recommendations = [];
            }
        }
        const response = {
            success: true,
            data: recommendations
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/generate-ai', async (req, res, next) => {
    try {
        const request = aiLessonRequestSchema.parse(req.body);
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const queued = false;
        if (!queued) {
            const generatedLesson = await openai_1.openaiService.generateAdvancedLesson(request);
            const lesson = await database_1.default.lesson.create({
                data: {
                    title: generatedLesson.metadata.title,
                    description: generatedLesson.metadata.description,
                    language: 'English',
                    difficultyLevel: request.difficulty === 'beginner' ? 'Beginner' :
                        request.difficulty === 'intermediate' ? 'Intermediate' : 'Advanced',
                    category: request.category,
                    type: 'ai_generated',
                    estimatedDuration: request.duration,
                    content: generatedLesson.content
                }
            });
            const response = {
                success: true,
                data: {
                    lesson: {
                        id: lesson.id.toString(),
                        title: lesson.title,
                        description: lesson.description,
                        type: 'ai_generated',
                        category: request.category,
                        difficulty: lesson.difficultyLevel,
                        estimatedDuration: lesson.estimatedDuration,
                        tags: generatedLesson.metadata.tags || [],
                        createdAt: lesson.createdAt,
                        createdBy: 'ai'
                    },
                    content: generatedLesson.content
                }
            };
            return res.json(response);
        }
        const response = {
            success: true,
            data: {
                message: 'Lesson generation queued successfully',
                status: 'processing',
                estimatedTime: '2-3 minutes'
            }
        };
        return res.json(response);
    }
    catch (error) {
        return next(error);
    }
});
router.get('/:lessonId/content', async (req, res, next) => {
    try {
        const { lessonId } = req.params;
        const lessonIdNum = parseInt(lessonId);
        if (isNaN(lessonIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid lesson ID' });
            return;
        }
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonIdNum }
        });
        if (!lesson) {
            res.status(404).json({ success: false, error: 'Lesson not found' });
            return;
        }
        const response = {
            success: true,
            data: lesson.content
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/:lessonId/progress/:userId', async (req, res, next) => {
    try {
        const { lessonId, userId } = req.params;
        const lessonIdNum = parseInt(lessonId);
        const userIdNum = parseInt(userId);
        if (isNaN(lessonIdNum) || isNaN(userIdNum)) {
            res.status(400).json({
                success: false,
                error: 'Invalid lesson ID or user ID'
            });
            return;
        }
        const progress = await database_1.default.userProgress.findUnique({
            where: {
                userId_lessonId: {
                    userId: userIdNum,
                    lessonId: lessonIdNum
                }
            }
        });
        const response = {
            success: true,
            data: progress
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.put('/:lessonId/progress', async (req, res, next) => {
    try {
        const { lessonId } = req.params;
        const progressData = lessonProgressSchema.parse(req.body);
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const lessonIdNum = parseInt(lessonId);
        if (isNaN(lessonIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid lesson ID' });
            return;
        }
        const progress = await database_1.default.userProgress.upsert({
            where: {
                userId_lessonId: {
                    userId: req.user.id,
                    lessonId: lessonIdNum
                }
            },
            update: {
                score: progressData.score,
                completed: progressData.completionPercentage === 100,
                ...(progressData.completionPercentage === 100 && {
                    completedAt: new Date()
                })
            },
            create: {
                userId: req.user.id,
                lessonId: lessonIdNum,
                completed: progressData.completionPercentage === 100,
                score: progressData.score || 0,
                ...(progressData.completionPercentage === 100 && {
                    completedAt: new Date()
                })
            }
        });
        const response = {
            success: true,
            data: progress
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/:lessonId/complete', async (req, res, next) => {
    try {
        const { lessonId } = req.params;
        const { finalScore } = req.body;
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const lessonIdNum = parseInt(lessonId);
        if (isNaN(lessonIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid lesson ID' });
            return;
        }
        await database_1.default.userProgress.upsert({
            where: {
                userId_lessonId: {
                    userId: req.user.id,
                    lessonId: lessonIdNum
                }
            },
            update: {
                completed: true,
                score: finalScore,
                completedAt: new Date()
            },
            create: {
                userId: req.user.id,
                lessonId: lessonIdNum,
                completed: true,
                score: finalScore,
                completedAt: new Date()
            }
        });
        const recommendations = await openai_1.openaiService.generatePersonalizedRecommendations({
            userId: req.user.id.toString(),
            proficiencyLevel: req.user.proficiencyLevel,
            completedLessons: [lessonId],
            weakAreas: [],
            strongAreas: [],
            interests: [],
            learningGoals: [],
            recentPerformance: []
        });
        const achievements = [];
        const userProgress = await database_1.default.userProgress.count({
            where: { userId: req.user.id, completed: true }
        });
        if (userProgress === 1)
            achievements.push('First Lesson Completed!');
        if (userProgress === 10)
            achievements.push('Dedicated Learner - 10 Lessons!');
        if (finalScore >= 90)
            achievements.push('Perfect Score!');
        const response = {
            success: true,
            data: {
                nextRecommendations: recommendations,
                achievements
            }
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/:lessonId/adjust-difficulty', async (req, res, next) => {
    try {
        const { lessonId } = req.params;
        const { adjustment } = req.body;
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const lessonIdNum = parseInt(lessonId);
        if (isNaN(lessonIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid lesson ID' });
            return;
        }
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonIdNum }
        });
        if (!lesson) {
            res.status(404).json({ success: false, error: 'Lesson not found' });
            return;
        }
        const userProgress = await database_1.default.userProgress.findUnique({
            where: {
                userId_lessonId: {
                    userId: req.user.id,
                    lessonId: lessonIdNum
                }
            }
        });
        const performanceData = {
            averageScore: userProgress?.score || 0,
            completionRate: userProgress?.completed ? 100 : 0,
            timeSpent: 0,
            commonMistakes: []
        };
        const adaptedContent = await openai_1.openaiService.adaptLessonDifficulty(lesson.content, adjustment, performanceData);
        const response = {
            success: true,
            data: adaptedContent
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/paths', async (req, res, next) => {
    try {
        const { category, difficulty } = req.query;
        const where = {};
        if (category)
            where.category = category;
        if (difficulty)
            where.difficulty = difficulty;
        const mockPaths = [
            {
                id: '1',
                name: 'English Grammar Fundamentals',
                description: 'Master the basics of English grammar',
                category: 'grammar',
                difficulty: 'beginner',
                estimatedDuration: 120,
                lessons: []
            },
            {
                id: '2',
                name: 'Conversational English',
                description: 'Learn practical conversation skills',
                category: 'conversation',
                difficulty: 'intermediate',
                estimatedDuration: 180,
                lessons: []
            }
        ];
        const response = {
            success: true,
            data: mockPaths
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/generate-from-conversation', async (req, res, next) => {
    try {
        const { conversationId } = req.body;
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const conversation = await database_1.default.conversationSession.findUnique({
            where: { id: parseInt(conversationId) }
        });
        if (!conversation) {
            res.status(404).json({ success: false, error: 'Conversation not found' });
            return;
        }
        const generatedLesson = await openai_1.openaiService.generateLessonFromConversation(conversation);
        const lesson = await database_1.default.lesson.create({
            data: {
                title: generatedLesson.metadata.title,
                description: generatedLesson.metadata.description,
                language: 'English',
                difficultyLevel: 'Intermediate',
                category: 'conversation',
                type: 'ai_generated',
                estimatedDuration: 15,
                content: generatedLesson.content
            }
        });
        const response = {
            success: true,
            data: {
                lesson: {
                    id: lesson.id.toString(),
                    title: lesson.title,
                    description: lesson.description,
                    type: 'ai_generated',
                    category: 'conversation',
                    difficulty: lesson.difficultyLevel,
                    estimatedDuration: lesson.estimatedDuration,
                    tags: generatedLesson.metadata.tags || [],
                    createdAt: lesson.createdAt,
                    createdBy: 'ai'
                },
                content: generatedLesson.content
            }
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/:lessonId/adaptive/:userId', async (req, res, next) => {
    try {
        const { lessonId, userId } = req.params;
        const lessonIdNum = parseInt(lessonId);
        const userIdNum = parseInt(userId);
        if (isNaN(lessonIdNum) || isNaN(userIdNum)) {
            res.status(400).json({
                success: false,
                error: 'Invalid lesson ID or user ID'
            });
            return;
        }
        const userProgress = await database_1.default.userProgress.findUnique({
            where: {
                userId_lessonId: {
                    userId: userIdNum,
                    lessonId: lessonIdNum
                }
            }
        });
        const lesson = await database_1.default.lesson.findUnique({
            where: { id: lessonIdNum }
        });
        if (!lesson) {
            res.status(404).json({ success: false, error: 'Lesson not found' });
            return;
        }
        const modifications = {
            difficultyAdjustment: userProgress?.score && userProgress.score < 70 ? 'easier' : 'maintain',
            suggestedExercises: [],
            focusAreas: userProgress?.score && userProgress.score < 70 ? ['review', 'practice'] : ['advance'],
            estimatedTime: lesson.estimatedDuration
        };
        const response = {
            success: true,
            data: modifications
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/daily-recommendations/:userId', async (req, res, next) => {
    try {
        const { userId } = req.params;
        const recentProgress = await database_1.default.userProgress.findMany({
            where: { userId: parseInt(userId) },
            include: { lesson: true },
            orderBy: { createdAt: 'desc' },
            take: 10
        });
        const reviewLessons = recentProgress
            .filter(p => p.completed === true && (p.score || 0) < 80)
            .map(p => p.lesson)
            .slice(0, 3);
        const recommendations = await openai_1.openaiService.generatePersonalizedRecommendations({
            userId,
            proficiencyLevel: 'intermediate',
            completedLessons: recentProgress.map(p => p.lessonId.toString()),
            weakAreas: [],
            strongAreas: [],
            interests: [],
            learningGoals: [],
            recentPerformance: recentProgress.slice(0, 5)
        });
        const newLessons = recommendations.slice(0, 2);
        const response = {
            success: true,
            data: {
                reviewLessons,
                newLessons,
                practiceExercises: [],
                estimatedTime: (reviewLessons.length * 10) + (newLessons.length * 15)
            }
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=lessons.js.map