import { PrismaClient } from '@prisma/client';
declare let prisma: PrismaClient;
declare global {
    var __prisma: PrismaClient | undefined;
}
export declare const connectDatabase: () => Promise<boolean>;
export { prisma };
export default prisma;
//# sourceMappingURL=database.d.ts.map