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
const conversationRequestSchema = zod_1.z.object({
    message: zod_1.z.string().min(1),
    partnerName: zod_1.z.string(),
    partnerPersonality: zod_1.z.string(),
    conversationHistory: zod_1.z.array(zod_1.z.object({
        role: zod_1.z.enum(['user', 'assistant']),
        content: zod_1.z.string()
    })).optional().default([]),
    generateAudio: zod_1.z.boolean().optional().default(false),
    voiceSettings: zod_1.z.object({
        voice: zod_1.z.enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']).optional(),
        speed: zod_1.z.number().min(0.25).max(4.0).optional(),
        model: zod_1.z.enum(['tts-1', 'tts-1-hd']).optional()
    }).optional()
});
router.post('/chat', async (req, res, next) => {
    try {
        const { message, partnerName, partnerPersonality, conversationHistory, generateAudio, voiceSettings } = conversationRequestSchema.parse(req.body);
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const aiResponse = await openai_1.openaiService.generateConversationResponse(message, {
            partnerName,
            partnerPersonality,
            userProficiencyLevel: req.user.proficiencyLevel,
            conversationHistory
        }, generateAudio, voiceSettings);
        await database_1.default.conversationSession.create({
            data: {
                userId: req.user.id,
                messages: [
                    ...conversationHistory,
                    { role: 'user', content: message, timestamp: new Date() },
                    { role: 'assistant', content: aiResponse.response, timestamp: new Date() }
                ],
                correctionsCount: aiResponse.corrections.length
            }
        });
        const response = {
            success: true,
            data: aiResponse
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/history', async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401).json({ success: false, error: 'User not authenticated' });
            return;
        }
        const sessions = await database_1.default.conversationSession.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
            take: 10
        });
        const response = {
            success: true,
            data: sessions
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=conversations.js.map