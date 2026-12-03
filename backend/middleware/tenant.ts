import { Request, Response, NextFunction } from 'express';
import { ROLES } from '../constants';
import { sendError } from '../utils/apiResponse';

export interface TenantContext {
  companyId?: string;
  transporterId?: string;
}

declare global {
  namespace Express {
    interface Request {
      tenant?: TenantContext;
    }
  }
}

export const enforceTenant = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    sendError(res, 'Authentication required before tenant enforcement.', 401);
    return;
  }

  const { role, companyId, transporterId, tenantId } = req.user;

  if (role === ROLES.SUPER_ADMIN) {
    // Super admin can specify tenantId in query/body or inspect all
    req.tenant = {
      companyId: (req.query.companyId as string) || (req.body.companyId as string),
      transporterId: (req.query.transporterId as string) || (req.body.transporterId as string),
    };
    return next();
  }

  if (role === ROLES.COMPANY_ADMIN) {
    const activeCompanyId = companyId || tenantId;
    if (!activeCompanyId) {
      sendError(res, 'Company tenant configuration missing on user account.', 403);
      return;
    }
    req.tenant = { companyId: activeCompanyId };
    return next();
  }

  if (role === ROLES.TRANSPORTER) {
    const activeTransporterId = transporterId || tenantId;
    if (!activeTransporterId) {
      sendError(res, 'Transporter tenant configuration missing on user account.', 403);
      return;
    }
    req.tenant = { transporterId: activeTransporterId, companyId };
    return next();
  }

  sendError(res, 'Unrecognized user role for tenant scoping.', 403);
};
