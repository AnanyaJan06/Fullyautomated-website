import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import partRoutes from './part.routes';
import cartRoutes from './cart.routes';
import assistantRoutes from './assistant.routes';
import orderRoutes from './order.routes';
import adminRoutes from './admin.routes';
import paypalRoutes from './paypal.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/parts', partRoutes);
router.use('/cart', cartRoutes);
router.use('/assistant', assistantRoutes);
router.use('/orders', orderRoutes);
router.use('/admin', adminRoutes);
router.use('/payments/paypal', paypalRoutes);

export default router;
