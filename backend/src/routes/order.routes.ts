import { Router } from 'express';
import {
  createOrder,
  listOrders,
  trackOrder,
  getOrderByNumber,
} from '../controllers/order.controller';

const router = Router();

router.get('/', listOrders);
router.get('/track', trackOrder);
router.get('/:orderNumber', getOrderByNumber);
router.post('/', createOrder);

export default router;
