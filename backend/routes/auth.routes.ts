import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateRequest } from '../middleware/validate';
import { loginSchema, registerCompanySchema, changePasswordSchema } from '../validators';
import { authenticateJWT } from '../middleware/auth';

const router = Router();

router.post('/login', validateRequest({ body: loginSchema }), AuthController.login);
router.post('/register-company', validateRequest({ body: registerCompanySchema }), AuthController.registerCompany);
router.post('/change-password', authenticateJWT, validateRequest({ body: changePasswordSchema }), AuthController.changePassword);
router.get('/me', authenticateJWT, AuthController.getMe);

export default router;
