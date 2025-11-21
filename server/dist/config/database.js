"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = exports.connectDatabase = void 0;
const client_1 = require("@prisma/client");
let prisma;
if (process.env.NODE_ENV === 'production') {
    exports.prisma = prisma = new client_1.PrismaClient();
}
else {
    if (!global.__prisma) {
        global.__prisma = new client_1.PrismaClient({
            log: ['query', 'error', 'warn'],
        });
    }
    exports.prisma = prisma = global.__prisma;
}
const connectDatabase = async () => {
    try {
        await prisma.$connect();
        console.log('📊 Connected to PostgreSQL database');
        return true;
    }
    catch (error) {
        console.error('❌ Database connection failed:', error);
        console.log('\n🔧 To fix this:');
        console.log('1. Start PostgreSQL: docker-compose up -d postgres');
        console.log('2. Or install PostgreSQL locally');
        console.log('3. Update DATABASE_URL in server/.env');
        console.log('4. Run: npm run db:push\n');
        return false;
    }
};
exports.connectDatabase = connectDatabase;
exports.default = prisma;
//# sourceMappingURL=database.js.map