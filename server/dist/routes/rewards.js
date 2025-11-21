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
        const { limit } = req.query;
        const userId = req.user.id;
        const rewards = await prisma.userReward.findMany({
            where: { userId },
            orderBy: { earnedAt: 'desc' },
            ...(limit && { take: parseInt(limit) })
        });
        return res.json({
            success: true,
            data: rewards,
            message: `Found ${rewards.length} rewards`
        });
    }
    catch (error) {
        console.error('Get rewards error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to get rewards'
        });
    }
});
exports.default = router;
//# sourceMappingURL=rewards.js.map