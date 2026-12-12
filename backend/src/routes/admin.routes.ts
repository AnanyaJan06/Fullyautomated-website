import { Router } from 'express';
import { getAdminOverview } from '../controllers/admin.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/dashboard/overview', requireAuth, requireRole('admin'), getAdminOverview);

export default router;
