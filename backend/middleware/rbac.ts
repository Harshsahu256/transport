import { Request, Response, NextFunction } from 'express';
import { AppRole } from '../constants';
import { sendError } from '../utils/apiResponse';

export const authorizeRoles = (...allowedRoles: AppRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Unauthorized. Please login first.', 401);
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Required: [${allowedRoles.join(', ')}]`,
        403
      );
      return;
    }

    next();
  };
};
