"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = __importDefault(require("./routes/auth"));
const users_1 = __importDefault(require("./routes/users"));
const lessons_1 = __importDefault(require("./routes/lessons"));
const lessonPaths_1 = __importDefault(require("./routes/lessonPaths"));
const conversations_1 = __importDefault(require("./routes/conversations"));
const voice_1 = __importDefault(require("./routes/voice"));
const audio_1 = __importDefault(require("./routes/audio"));
const analytics_1 = __importDefault(require("./routes/analytics"));
const subscriptions_1 = __importDefault(require("./routes/subscriptions"));
const rewards_1 = __importDefault(require("./routes/rewards"));
const errorHandler_1 = require("./middleware/errorHandler");
const database_1 = require("./config/database");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 4000;
app.use((0, helmet_1.default)({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
}));
app.use((0, cors_1.default)({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`, {
        origin: req.get('Origin'),
        userAgent: req.get('User-Agent'),
        contentType: req.get('Content-Type')
    });
    next();
});
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use('/api/auth', auth_1.default);
app.use('/api/users', users_1.default);
app.use('/api/lessons', lessons_1.default);
app.use('/api/lesson-paths', lessonPaths_1.default);
app.use('/api/conversations', conversations_1.default);
app.use('/api/voice', voice_1.default);
app.use('/api/audio', audio_1.default);
app.use('/api/analytics', analytics_1.default);
app.use('/api/subscriptions', subscriptions_1.default);
app.use('/api/rewards', rewards_1.default);
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV
    });
});
app.use(errorHandler_1.errorHandler);
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Route not found' });
});
app.listen(PORT, async () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
    console.log('🔧 Initializing infrastructure...');
    const dbConnected = await (0, database_1.connectDatabase)();
    if (!dbConnected) {
        console.log('⚠️  Server started but database is not connected');
        console.log('   Some features may not work until database is available');
    }
    console.log('⚠️  Redis and RabbitMQ are disabled for development');
    console.log('   Caching and background processing are temporarily unavailable');
    console.log('🎉 Server initialization complete!');
});
//# sourceMappingURL=index.js.map