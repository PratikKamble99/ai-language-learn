"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.use(auth_1.authenticate);
router.get('/', async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, error: 'User not authenticated' });
        }
        const { period = '7d' } = req.query;
        const userId = req.user.id;
        const now = new Date();
        let startDate = new Date();
        switch (period) {
            case '7d':
                startDate.setDate(now.getDate() - 7);
                break;
            case '30d':
                startDate.setDate(now.getDate() - 30);
                break;
            case '90d':
                startDate.setDate(now.getDate() - 90);
                break;
            case '1y':
                startDate.setFullYear(now.getFullYear() - 1);
                break;
            default:
                startDate.setDate(now.getDate() - 7);
        }
        const userStreak = await prisma.userStreak.findUnique({
            where: { userId }
        });
        const [totalLessons, completedLessons] = await Promise.all([
            prisma.lesson.count(),
            prisma.userProgress.count({
                where: {
                    userId,
                    completed: true
                }
            })
        ]);
        const lessonsInPeriod = await prisma.userProgress.findMany({
            where: {
                userId,
                completed: true,
                completedAt: {
                    gte: startDate
                }
            },
            include: {
                lesson: {
                    select: { estimatedDuration: true }
                }
            }
        });
        const studyTime = lessonsInPeriod.reduce((total, progress) => {
            return total + (progress.lesson.estimatedDuration || 15);
        }, 0);
        const avgScoreResult = await prisma.userProgress.aggregate({
            where: {
                userId,
                completed: true,
                score: { gt: 0 }
            },
            _avg: { score: true }
        });
        const conversationSessions = await prisma.conversationSession.count({
            where: {
                userId,
                createdAt: {
                    gte: startDate
                }
            }
        });
        const voiceSessions = await prisma.voiceSession.count({
            where: {
                userId,
                createdAt: {
                    gte: startDate
                }
            }
        });
        const achievements = await prisma.userReward.count({
            where: {
                userId,
                earnedAt: {
                    gte: startDate
                }
            }
        });
        const vocabularyLearned = completedLessons * 8;
        const weeklyData = [];
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dayStart = new Date(date.setHours(0, 0, 0, 0));
            const dayEnd = new Date(date.setHours(23, 59, 59, 999));
            const dayLessons = await prisma.userProgress.count({
                where: {
                    userId,
                    completed: true,
                    completedAt: {
                        gte: dayStart,
                        lte: dayEnd
                    }
                }
            });
            const dayProgress = await prisma.userProgress.findMany({
                where: {
                    userId,
                    completed: true,
                    completedAt: {
                        gte: dayStart,
                        lte: dayEnd
                    }
                },
                include: {
                    lesson: {
                        select: { estimatedDuration: true }
                    }
                }
            });
            const dayTime = dayProgress.reduce((total, progress) => {
                return total + (progress.lesson.estimatedDuration || 15);
            }, 0);
            const dayScoreAvg = dayProgress.length > 0
                ? dayProgress.reduce((sum, p) => sum + (p.score || 0), 0) / dayProgress.length
                : 0;
            weeklyData.push({
                day: days[date.getDay()],
                lessons: dayLessons,
                time: dayTime,
                score: Math.round(dayScoreAvg)
            });
        }
        const analyticsData = {
            totalLessons,
            completedLessons,
            studyTime,
            currentStreak: userStreak?.currentStreak || 0,
            longestStreak: userStreak?.longestStreak || 0,
            averageScore: Math.round(avgScoreResult._avg.score || 0),
            vocabularyLearned,
            conversationSessions,
            voiceSessions,
            achievements,
            weeklyData
        };
        return res.json({
            success: true,
            data: analyticsData
        });
    }
    catch (error) {
        console.error('Analytics error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to get analytics data'
        });
    }
});
exports.default = router;
//# sourceMappingURL=analytics.js.map