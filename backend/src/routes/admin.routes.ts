import { Router } from 'express';
import { getAdminOverview } from '../controllers/admin.controller';
import { createAdminPart, updateAdminPart } from '../controllers/adminPart.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/dashboard/overview', requireAuth, requireRole('admin'), getAdminOverview);
router.post('/parts', requireAuth, requireRole('admin'), createAdminPart);
router.put('/parts/:id', requireAuth, requireRole('admin'), updateAdminPart);

export default router;
