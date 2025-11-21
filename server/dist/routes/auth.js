"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const database_1 = __importDefault(require("../config/database"));
const router = (0, express_1.Router)();
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    name: zod_1.z.string().min(1),
    targetLanguage: zod_1.z.string().min(1),
    proficiencyLevel: zod_1.z.enum(['Beginner', 'Intermediate', 'Advanced']),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
router.post('/register', async (req, res, next) => {
    try {
        const validatedData = registerSchema.parse(req.body);
        const existingUser = await database_1.default.user.findUnique({
            where: { email: validatedData.email }
        });
        if (existingUser) {
            throw new errorHandler_1.AppError('User already exists', 409);
        }
        const passwordHash = await bcryptjs_1.default.hash(validatedData.password, 12);
        const user = await database_1.default.user.create({
            data: {
                email: validatedData.email,
                passwordHash,
                name: validatedData.name,
                targetLanguage: validatedData.targetLanguage,
                proficiencyLevel: validatedData.proficiencyLevel,
            },
            select: {
                id: true,
                email: true,
                name: true,
                targetLanguage: true,
                proficiencyLevel: true,
                createdAt: true,
            }
        });
        await database_1.default.userSubscription.create({
            data: {
                userId: user.id,
                planType: 'FREE',
            }
        });
        await database_1.default.userStreak.create({
            data: {
                userId: user.id,
            }
        });
        const token = jsonwebtoken_1.default.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        const response = {
            success: true,
            data: { user, token },
            message: 'User registered successfully'
        };
        res.status(201).json(response);
    }
    catch (error) {
        next(error);
    }
});
router.post('/login', async (req, res, next) => {
    try {
        console.log(req.body);
        const { email, password } = loginSchema.parse(req.body);
        const user = await database_1.default.user.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                targetLanguage: true,
                proficiencyLevel: true,
                passwordHash: true,
                createdAt: true,
            }
        });
        if (!user) {
            throw new errorHandler_1.AppError('Invalid credentials', 401);
        }
        const isValidPassword = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!isValidPassword) {
            throw new errorHandler_1.AppError('Invalid credentials', 401);
        }
        const token = jsonwebtoken_1.default.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        const { passwordHash, ...userWithoutPassword } = user;
        const response = {
            success: true,
            data: { user: userWithoutPassword, token },
            message: 'Login successful'
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
router.get('/me', auth_1.authenticate, async (req, res, next) => {
    try {
        const response = {
            success: true,
            data: req.user,
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map