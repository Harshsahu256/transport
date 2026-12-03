import { Router } from 'express';
import { CompanyController } from '../controllers/company.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { enforceTenant } from '../middleware/tenant';
import { ROLES } from '../constants';
import { validateRequest } from '../middleware/validate';
import {
  createShipmentSchema,
  addTransporterSchema,
  sendConnectionRequestSchema,
} from '../validators';

const router = Router();

// Enforce Company Manager role + Tenant scoping
router.use(authenticateJWT, authorizeRoles(ROLES.COMPANY_ADMIN), enforceTenant);

// Operations Dashboard
router.get('/dashboard', CompanyController.getDashboard);

// Shipments & Electronic LR
router.get('/shipments', CompanyController.getShipments);
router.post('/shipments', validateRequest({ body: createShipmentSchema }), CompanyController.createShipment);
router.post('/shipments/:id/cancel', CompanyController.cancelShipment);

// Transporter Network & Unique ID Connection Requests
router.get('/transporters', CompanyController.getTransporters);
router.post('/transporters', validateRequest({ body: addTransporterSchema }), CompanyController.addTransporter);
router.post('/transporters/:id/reset-password', CompanyController.resetTransporterPassword);
router.get('/connections', CompanyController.getConnectionRequests);
router.post(
  '/connections/request',
  validateRequest({ body: sendConnectionRequestSchema }),
  CompanyController.sendConnectionRequest
);

// Transport Tax Invoices (Delivered Consignments)
router.get('/invoices', CompanyController.getTransportInvoices);

// ERP / SAP / Tally Sync
router.post('/erp/sync', CompanyController.syncErp);

export default router;
