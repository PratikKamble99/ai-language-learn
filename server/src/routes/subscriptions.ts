import { Router } from 'express';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Subscription endpoints
router.get('/', (req, res) => {
  res.json({ success: true, message: 'Subscriptions endpoint' });
});

export default router;