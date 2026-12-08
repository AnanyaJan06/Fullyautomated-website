import { Router } from 'express';
import { chatWithPartAssistant } from '../controllers/assistant.controller';

const router = Router();
router.post('/chat', chatWithPartAssistant);

export default router;
