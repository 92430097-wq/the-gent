import { Router } from 'express';
import { signup, login, me } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { signupRules, loginRules } from '../validators/authValidators.js';

const router = Router();

router.post('/signup', signupRules, validate, signup); // public
router.post('/login', loginRules, validate, login);    // public
router.get('/me', authenticate, me);                   // logged-in users

export default router;
