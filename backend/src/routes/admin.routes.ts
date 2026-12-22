import { Router } from 'express';
import { getAdminOrderDetails, getAdminOrders, getAdminOverview } from '../controllers/admin.controller';
import { createAdminPart, updateAdminPart } from '../controllers/adminPart.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/dashboard/overview', requireAuth, requireRole('admin'), getAdminOverview);
router.get('/orders', requireAuth, requireRole('admin'), getAdminOrders);
router.get('/orders/:orderNumber', requireAuth, requireRole('admin'), getAdminOrderDetails);
router.post('/parts', requireAuth, requireRole('admin'), createAdminPart);
router.put('/parts/:id', requireAuth, requireRole('admin'), updateAdminPart);

export default router;
