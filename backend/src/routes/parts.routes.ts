import { Router } from 'express';
import { createPart } from '../controllers/parts.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', requireAuth, requireRole('admin'), createPart);

export default router;
