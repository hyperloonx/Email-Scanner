import { Router } from 'express';
import {
  googleLogin,
  googleCallback,
  getMe,
  logout,
} from '../controllers/authController';

const router = Router();

router.get('/google', googleLogin);
router.get('/google/callback', googleCallback);
router.get('/me', getMe);
router.post('/logout', logout);

export default router;
