import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class AuthController {
  /**
   * POST /api/auth/login (Universal: Super Admin, Company Manager, Transporter Mobile App)
   */
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.login(req.body.loginId, req.body.password);
      sendSuccess(res, result, 'Login successful.');
    } catch (err: any) {
      sendError(res, err.message || 'Authentication failed.', err.statusCode || 401);
    }
  }

  /**
   * POST /api/auth/register-company (SaaS Company Registration)
   */
  static async registerCompany(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.registerCompany(req.body);
      sendSuccess(
        res,
        result,
        'Company registered successfully. Please proceed to registration fee payment.',
        201
      );
    } catch (err: any) {
      sendError(res, err.message || 'Company registration failed.', err.statusCode || 400);
    }
  }

  /**
   * POST /api/transporter/auth/signup (Android Transporter Mobile App Sign Up)
   */
  static async registerTransporterMobile(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.registerTransporterMobile(req.body);
      sendSuccess(
        res,
        result,
        `Transporter account created! Unique ID: ${result.uniqueId}`,
        201
      );
    } catch (err: any) {
      sendError(res, err.message || 'Transporter signup failed.', err.statusCode || 400);
    }
  }

  /**
   * POST /api/auth/change-password
   */
  static async changePassword(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'Unauthorized', 401);
        return;
      }
      await AuthService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
      sendSuccess(res, null, 'Password updated successfully.');
    } catch (err: any) {
      sendError(res, err.message || 'Password change failed.', err.statusCode || 400);
    }
  }

  /**
   * GET /api/auth/me
   */
  static async getMe(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'Unauthorized', 401);
        return;
      }
      const user = await AuthService.getMe(req.user.id);
      sendSuccess(res, user);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to load profile.', err.statusCode || 404);
    }
  }
}
