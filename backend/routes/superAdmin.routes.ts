import { Router } from 'express';
import { SuperAdminController } from '../controllers/superAdmin.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { ROLES } from '../constants';
import { validateRequest } from '../middleware/validate';
import { suspendTransporterSchema } from '../validators';

const router = Router();

// Enforce Super Admin role across all SaaS Admin routes
router.use(authenticateJWT, authorizeRoles(ROLES.SUPER_ADMIN));

// Dashboard
router.get('/dashboard', SuperAdminController.getDashboard);

// Companies Management
router.get('/companies', SuperAdminController.getCompanies);
router.post('/companies', SuperAdminController.onboardCompany);
router.put('/companies/:id', SuperAdminController.updateCompany);
router.post('/companies/:id/suspend', SuperAdminController.suspendCompany);
router.post('/companies/:id/activate', SuperAdminController.activateCompany);
router.post('/companies/:id/reactivate', SuperAdminController.activateCompany);

// Transporters Directory
router.get('/transporters', SuperAdminController.getTransporters);
router.post(
  '/transporters/:id/suspend',
  validateRequest({ body: suspendTransporterSchema }),
  SuperAdminController.suspendTransporter
);
router.post('/transporters/:id/activate', SuperAdminController.activateTransporter);
router.post('/transporters/:id/reactivate', SuperAdminController.activateTransporter);

// Billing Packages Manager
router.get('/packages', SuperAdminController.getPackages);
router.post('/packages', SuperAdminController.createPackage);
router.put('/packages/:id', SuperAdminController.updatePackage);
router.patch('/packages/:id/toggle', SuperAdminController.togglePackageStatus);

// Platform Config (Registration Fee)
router.put('/config/registration-fee', SuperAdminController.updateRegistrationFee);

// Revenue Ledger & System Activity Logs
router.get('/ledger', SuperAdminController.getLedger);
router.get('/logs', SuperAdminController.getLogs);

// Reports
router.get('/reports/:reportType', SuperAdminController.getReports);

// Registration Payment Verification
router.post('/payments/verify-registration', SuperAdminController.verifyPaymentWebhook);

export default router;
