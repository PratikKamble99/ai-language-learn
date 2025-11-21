import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../types';
export declare const authenticate: (req: AuthenticatedRequest, res: Response<ApiResponse>, next: NextFunction) => Promise<void>;
export declare const authorize: (planTypes: string[]) => (req: AuthenticatedRequest, res: Response<ApiResponse>, next: NextFunction) => Promise<void>;
//# sourceMappingURL=auth.d.ts.map