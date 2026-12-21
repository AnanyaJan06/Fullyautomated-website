import { Router } from 'express';
import {
  getPayPalConfig,
  createPayPalCheckoutOrder,
  capturePayPalCheckoutOrder,
  getPayPalOrderStatus,
  handlePayPalWebhook,
} from '../controllers/paypal.controller';

const router = Router();

router.get('/config', getPayPalConfig);
router.post('/create-order', createPayPalCheckoutOrder);
router.post('/capture-order', capturePayPalCheckoutOrder);
router.get('/orders/:paypalOrderId/status', getPayPalOrderStatus);
router.post('/webhook', handlePayPalWebhook);

export default router;
