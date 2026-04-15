import { Router } from 'express';
import {
  getPlans,
  createCheckout,
  createPortal,
  stripeWebhook,
  getSubscription,
} from '../controllers/paymentController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Webhook needs raw body - must be before express.json()
router.post('/webhook', stripeWebhook);

router.get('/plans', getPlans);
router.use(requireAuth);
router.get('/subscription', getSubscription);
router.post('/checkout', createCheckout);
router.post('/portal', createPortal);

export default router;
