import { Router } from 'express';
import { getStats } from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// Every route in this file is admin only.
router.use(authenticate, authorize('admin'));

router.get('/stats', getStats);

export default router;
