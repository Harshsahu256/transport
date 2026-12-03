import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { TransporterController } from '../controllers/transporter.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { enforceTenant } from '../middleware/tenant';
import { upload } from '../middleware/upload';
import { ROLES } from '../constants';
import { validateRequest } from '../middleware/validate';
import {
  loginSchema,
  registerTransporterMobileSchema,
  changePasswordSchema,
  addVehicleSchema,
  addDriverSchema,
  assignFleetSchema,
  updateShipmentStatusSchema,
  verifyOtpSchema,
  respondConnectionSchema,
} from '../validators';

const router = Router();

/* ============================================================================
   1. PUBLIC ANDROID APP AUTH ROUTES (No JWT Required)
   ============================================================================ */
router.post(
  '/auth/signup',
  validateRequest({ body: registerTransporterMobileSchema }),
  AuthController.registerTransporterMobile
);
router.post('/auth/login', validateRequest({ body: loginSchema }), AuthController.login);

/* ============================================================================
   2. PROTECTED TRANSPORTER MOBILE APP ROUTES (JWT + Transporter Role Required)
   ============================================================================ */
router.use(authenticateJWT, authorizeRoles(ROLES.TRANSPORTER), enforceTenant);

// Home / Dashboard
router.get('/dashboard', TransporterController.getDashboard);

// Consignments (Shipments, Assign Truck & Driver, Status Updates, 4-Digit OTP Delivery & POD)
router.get('/shipments', TransporterController.getShipments);
router.get('/shipments/:id', TransporterController.getShipmentById);
router.post(
  '/shipments/:id/assign-fleet',
  validateRequest({ body: assignFleetSchema }),
  TransporterController.assignFleet
);
router.patch(
  '/shipments/:id/status',
  validateRequest({ body: updateShipmentStatusSchema }),
  TransporterController.updateShipmentStatus
);
router.post(
  '/shipments/:id/complete-delivery',
  validateRequest({ body: verifyOtpSchema }),
  TransporterController.completeDeliveryWithOtp
);
router.post('/shipments/:id/upload-pod', upload.single('pod'), TransporterController.uploadPod);

// Transport Tax Invoice (All Delivered Shipments Bill)
router.get('/invoices', TransporterController.getTaxInvoices);

// Connected Companies & Pending Requests
router.get('/companies', TransporterController.getCompanies);
router.post(
  '/companies/:id/respond',
  validateRequest({ body: respondConnectionSchema }),
  TransporterController.respondToCompanyRequest
);

// Fleet: Vehicles
router.get('/vehicles', TransporterController.getVehicles);
router.post('/vehicles', validateRequest({ body: addVehicleSchema }), TransporterController.addVehicle);
router.put('/vehicles/:id', TransporterController.updateVehicle);
router.patch('/vehicles/:id/deactivate', TransporterController.deactivateVehicle);
router.patch('/vehicles/:id/reactivate', TransporterController.reactivateVehicle);

// Fleet: Drivers
router.get('/drivers', TransporterController.getDrivers);
router.post('/drivers', validateRequest({ body: addDriverSchema }), TransporterController.addDriver);
router.put('/drivers/:id', TransporterController.updateDriver);
router.post('/drivers/:id/assign-vehicle', TransporterController.assignVehicleToDriver);
router.delete('/drivers/:id/assign-vehicle', TransporterController.unassignVehicleFromDriver);
router.patch('/drivers/:id/deactivate', TransporterController.deactivateDriver);
router.patch('/drivers/:id/reactivate', TransporterController.reactivateDriver);

// Billing Wallet, Packages & PhonePe V2 Android Recharge
router.get('/packages', TransporterController.getPackages);
router.post('/payments/create-order', TransporterController.createPackagePhonePeOrder);
router.post('/payments/verify', TransporterController.verifyPackagePhonePePayment);
router.post('/packages/purchase', TransporterController.purchasePackage);
router.get('/wallet', TransporterController.getWalletAndLedger);
router.get('/ledger', TransporterController.getWalletAndLedger);

// Notifications
router.get('/notifications', TransporterController.getNotifications);
router.patch('/notifications/:id/read', TransporterController.markNotificationRead);
router.patch('/notifications/read-all', TransporterController.markAllNotificationsRead);

// Profile & Security
router.get('/profile', TransporterController.getProfile);
router.put('/profile', TransporterController.updateProfile);
router.post(
  '/profile/change-password',
  validateRequest({ body: changePasswordSchema }),
  AuthController.changePassword
);

export default router;
