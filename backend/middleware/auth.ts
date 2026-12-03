import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';
import { UserModel } from '../models/User';
import { sendError } from '../utils/apiResponse';
import { AppRole } from '../constants';

export interface AuthUserPayload {
  id: string;
  loginId: string;
  email: string;
  role: AppRole;
  tenantId?: string;
  companyId?: string;
  transporterId?: string;
  name: string;
  mustChangePassword?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

export const authenticateJWT = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Authentication token missing or invalid format (Bearer token required).', 401);
      return;
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as AuthUserPayload;

    // Check user existence and suspension status in database
    const user = await UserModel.findById(decoded.id);
    if (!user) {
      sendError(res, 'User session not found or user has been deleted.', 401);
      return;
    }

    if (user.status === 'Suspended') {
      sendError(res, `Account suspended. Reason: ${user.suspensionReason || 'Operational policy violation'}. Action blocked.`, 403);
      return;
    }

    req.user = {
      id: user._id.toString(),
      loginId: user.loginId,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      companyId: user.companyId,
      transporterId: user.transporterId,
      name: user.name,
      mustChangePassword: user.mustChangePassword,
    };

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      sendError(res, 'Authentication token expired. Please log in again.', 401);
      return;
    }
    sendError(res, 'Invalid authentication token.', 401);
  }
};
