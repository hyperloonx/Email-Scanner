import { Router } from 'express';
import {
  getEmails,
  getEmailById,
  triggerScan,
  analyzeEmailById,
  getDashboardStats,
  getPriorityInbox,
} from '../controllers/emailController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', getEmails);
router.get('/stats', getDashboardStats);
router.get('/priority', getPriorityInbox);
router.get('/:id', getEmailById);
router.post('/scan', triggerScan);
router.post('/:id/analyze', analyzeEmailById);

export default router;
