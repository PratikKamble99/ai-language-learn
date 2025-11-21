"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const database_1 = __importDefault(require("../config/database"));
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/:userId/learning-progress', async (req, res, next) => {
    try {
        const { userId } = req.params;
        const userIdNum = parseInt(userId);
        if (isNaN(userIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid user ID' });
            return;
        }
        const userProgress = await database_1.default.userProgress.findMany({
            where: { userId: userIdNum },
            include: { lesson: true }
        });
        const totalLessons = userProgress.length;
        const completedLessons = userProgress.filter(p => p.completed).length;
        const averageScore = totalLessons > 0
            ? userProgress.reduce((sum, p) => sum + (p.score || 0), 0) / totalLessons
            : 0;
        const progressByCategory = {};
        const categoryStats = {};
        userProgress.forEach(p => {
            const category = p.lesson.category || 'general';
            if (!categoryStats[category]) {
                categoryStats[category] = { completed: 0, total: 0 };
            }
            categoryStats[category].total++;
            if (p.completed) {
                categoryStats[category].completed++;
            }
        });
        Object.keys(categoryStats).forEach(category => {
            const stats = categoryStats[category];
            progressByCategory[category] = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0;
        });
        const weakAreas = userProgress
            .filter(p => (p.score || 0) < 70)
            .map(p => p.lesson.category || 'general')
            .filter((category, index, self) => self.indexOf(category) === index);
        const strongAreas = userProgress
            .filter(p => (p.score || 0) >= 85)
            .map(p => p.lesson.category || 'general')
            .filter((category, index, self) => self.indexOf(category) === index);
        const userStreak = await database_1.default.userStreak.findUnique({
            where: { userId: userIdNum }
        });
        const response = {
            success: true,
            data: {
                totalLessons,
                completedLessons,
                averageScore: Math.round(averageScore),
                timeSpent: 0,
                currentStreak: userStreak?.currentStreak || 0,
                weakAreas,
                strongAreas,
                progressByCategory
            }
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/:userId/learning-profile', async (req, res, next) => {
    try {
        const { userId } = req.params;
        const userIdNum = parseInt(userId);
        if (isNaN(userIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid user ID' });
            return;
        }
        const user = await database_1.default.user.findUnique({
            where: { id: userIdNum }
        });
        if (!user) {
            res.status(404).json({ success: false, error: 'User not found' });
            return;
        }
        const profile = {
            proficiencyLevel: user.proficiencyLevel,
            currentLevel: user.proficiencyLevel.toLowerCase(),
            interests: [],
            learningStyle: 'mixed',
            preferredDuration: 15,
            goals: []
        };
        const response = {
            success: true,
            data: profile
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/stats', async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const userId = req.user.id;
        const userProgress = await database_1.default.userProgress.findMany({
            where: { userId },
            include: { lesson: true }
        });
        const userStreak = await database_1.default.userStreak.findUnique({
            where: { userId }
        });
        const userRewards = await database_1.default.userReward.findMany({
            where: { userId },
            orderBy: { earnedAt: 'desc' }
        });
        const totalLessons = userProgress.length;
        const completedLessons = userProgress.filter(p => p.completed).length;
        const totalPoints = userRewards.reduce((sum, reward) => sum + reward.points, 0);
        const averageScore = totalLessons > 0
            ? Math.round(userProgress.reduce((sum, p) => sum + (p.score || 0), 0) / totalLessons)
            : 0;
        const weeklyTarget = 7;
        const currentWeekStart = new Date();
        currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
        const weeklyProgress = userProgress.filter(p => p.completedAt && p.completedAt >= currentWeekStart).length;
        const stats = {
            lessonsCompleted: completedLessons,
            currentStreak: userStreak?.currentStreak || 0,
            totalPoints,
            studyTime: '0h 0m',
            accuracy: averageScore,
            weeklyGoal: {
                current: weeklyProgress,
                target: weeklyTarget
            }
        };
        const response = {
            success: true,
            data: stats
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/:userId/daily-recommendations', async (req, res, next) => {
    try {
        const { userId } = req.params;
        const userIdNum = parseInt(userId);
        if (isNaN(userIdNum)) {
            res.status(400).json({ success: false, error: 'Invalid user ID' });
            return;
        }
        const recentProgress = await database_1.default.userProgress.findMany({
            where: { userId: userIdNum },
            include: { lesson: true },
            orderBy: { createdAt: 'desc' },
            take: 10
        });
        const reviewLessons = recentProgress
            .filter(p => p.completed === true && (p.score || 0) < 80)
            .map(p => ({
            id: p.lesson.id.toString(),
            title: p.lesson.title,
            description: p.lesson.description,
            category: p.lesson.category || 'general',
            difficulty: p.lesson.difficultyLevel.toLowerCase(),
            estimatedDuration: p.lesson.estimatedDuration,
            type: p.lesson.type || 'manual',
            tags: [],
            createdAt: p.lesson.createdAt
        }))
            .slice(0, 3);
        const completedLessonIds = recentProgress.map(p => p.lessonId);
        const newLessons = await database_1.default.lesson.findMany({
            where: {
                id: { notIn: completedLessonIds }
            },
            take: 2,
            orderBy: { createdAt: 'desc' }
        });
        const newLessonsFormatted = newLessons.map(lesson => ({
            id: lesson.id.toString(),
            title: lesson.title,
            description: lesson.description,
            category: lesson.category || 'general',
            difficulty: lesson.difficultyLevel.toLowerCase(),
            estimatedDuration: lesson.estimatedDuration,
            type: lesson.type || 'manual',
            tags: [],
            createdAt: lesson.createdAt
        }));
        const response = {
            success: true,
            data: {
                reviewLessons,
                newLessons: newLessonsFormatted,
                practiceExercises: [],
                estimatedTime: (reviewLessons.length * 10) + (newLessonsFormatted.length * 15)
            }
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map