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
router.get('/:pathId/next/:userId', async (req, res, next) => {
    try {
        const { pathId, userId } = req.params;
        const userProgress = await database_1.default.userProgress.findMany({
            where: {
                userId: parseInt(userId),
                completed: true
            },
            include: { lesson: true }
        });
        const completedLessonIds = userProgress.map(p => p.lessonId);
        const nextLesson = await database_1.default.lesson.findFirst({
            where: {
                id: { notIn: completedLessonIds }
            },
            orderBy: { id: 'asc' }
        });
        if (!nextLesson) {
            res.status(404).json({ success: false, error: 'No more lessons in path' });
            return;
        }
        const response = {
            success: true,
            data: {
                id: nextLesson.id.toString(),
                title: nextLesson.title,
                description: nextLesson.description,
                category: nextLesson.category || 'general',
                difficulty: nextLesson.difficultyLevel.toLowerCase(),
                estimatedDuration: nextLesson.estimatedDuration,
                type: nextLesson.type || 'manual',
                tags: [],
                createdAt: nextLesson.createdAt
            }
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/create-personalized', async (req, res, next) => {
    try {
        const { userId, goals, timeCommitment } = req.body;
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const user = await database_1.default.user.findUnique({
            where: { id: parseInt(userId) },
            include: {
                progress: {
                    include: { lesson: true }
                }
            }
        });
        if (!user) {
            res.status(404).json({ success: false, error: 'User not found' });
            return;
        }
        const personalizedPath = {
            id: `personalized-${userId}-${Date.now()}`,
            name: `Personalized Path for ${user.name}`,
            description: `Custom learning path based on your goals: ${goals.join(', ')}`,
            category: 'mixed',
            difficulty: user.proficiencyLevel.toLowerCase(),
            isAdaptive: true,
            estimatedDuration: timeCommitment,
            lessons: [],
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const response = {
            success: true,
            data: personalizedPath
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=lessonPaths.js.map