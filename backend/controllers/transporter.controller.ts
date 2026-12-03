import { Request, Response } from 'express';
import { TransporterService } from '../services/transporter.service';
import { PaymentService } from '../services/payment.service';
import { BillingPackageModel } from '../models/BillingPackage';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class TransporterController {
  /**
   * GET /api/transporter/dashboard
   */
  static async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId;
      if (!transporterId) {
        sendError(res, 'Transporter ID missing from token context.', 403);
        return;
      }
      const data = await TransporterService.getDashboard(transporterId);
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  /**
   * GET /api/transporter/shipments (Consignments List)
   */
  static async getShipments(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const shipments = await TransporterService.getShipments(transporterId, req.query.status as string);
      sendSuccess(res, shipments);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  /**
   * GET /api/transporter/shipments/:id
   */
  static async getShipmentById(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const shipment = await TransporterService.getShipmentById(transporterId, req.params.id);
      sendSuccess(res, shipment);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 404);
    }
  }

  /**
   * POST /api/transporter/shipments/:id/assign-fleet (Assign Truck & Driver)
   */
  static async assignFleet(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const shipment = await TransporterService.assignFleetToShipment(
        transporterId,
        req.params.id,
        req.body.vehicleId,
        req.body.driverId,
        { name: req.user?.name, role: req.user?.role }
      );
      sendSuccess(res, shipment, 'Truck & Driver assigned to consignment successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * PATCH /api/transporter/shipments/:id/status (Picked Up / In Transit / Out for Delivery)
   */
  static async updateShipmentStatus(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const updated = await TransporterService.updateShipmentStatus(
        transporterId,
        req.params.id,
        req.body.status,
        { name: req.user?.name, role: req.user?.role },
        req.body.podUrl
      );
      sendSuccess(res, updated, `Shipment status updated to ${req.body.status}.`);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * POST /api/transporter/shipments/:id/complete-delivery (4-Digit OTP Verification)
   */
  static async completeDeliveryWithOtp(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const updated = await TransporterService.completeDeliveryWithOtp(
        transporterId,
        req.params.id,
        req.body.otp,
        { name: req.user?.name, role: req.user?.role },
        req.body.podUrl
      );
      sendSuccess(res, updated, 'Delivery confirmed and OTP verified successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * POST /api/transporter/shipments/:id/upload-pod
   */
  static async uploadPod(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      if (!req.file && !req.body.podUrl) {
        sendError(res, 'No POD file or URL provided.', 400);
        return;
      }
      const podUrl = req.file ? `/uploads/${req.file.filename}` : req.body.podUrl;
      const result = await TransporterService.uploadPod(transporterId, req.params.id, podUrl);
      sendSuccess(res, result, 'Proof of Delivery (POD) uploaded successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * GET /api/transporter/invoices (Transport Tax Invoice — Delivered Consignments Bill)
   */
  static async getTaxInvoices(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const data = await TransporterService.getTaxInvoiceData(transporterId, req.query.companyId as string);
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  /**
   * GET /api/transporter/companies (Pending & Connected Companies)
   */
  static async getCompanies(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const data = await TransporterService.getCompanyConnections(transporterId);
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  /**
   * POST /api/transporter/companies/:id/respond (Accept or Reject Company Request)
   */
  static async respondToCompanyRequest(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const result = await TransporterService.respondToCompanyRequest(
        transporterId,
        req.params.id,
        req.body.action
      );
      sendSuccess(
        res,
        result,
        req.body.action === 'accept' ? 'Company request accepted.' : 'Company request declined.'
      );
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * Fleet: Vehicles
   */
  static async getVehicles(req: Request, res: Response): Promise<void> {
    try {
      const vehicles = await TransporterService.getVehicles(req.tenant?.transporterId!);
      sendSuccess(res, vehicles);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async addVehicle(req: Request, res: Response): Promise<void> {
    try {
      const vehicle = await TransporterService.addVehicle(req.tenant?.transporterId!, req.body);
      sendSuccess(res, vehicle, 'Vehicle added to fleet successfully.', 201);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async updateVehicle(req: Request, res: Response): Promise<void> {
    try {
      const vehicle = await TransporterService.updateVehicle(req.tenant?.transporterId!, req.params.id, req.body);
      sendSuccess(res, vehicle, 'Vehicle updated successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async deactivateVehicle(req: Request, res: Response): Promise<void> {
    try {
      const vehicle = await TransporterService.setVehicleStatus(req.tenant?.transporterId!, req.params.id, 'Deactivated');
      sendSuccess(res, vehicle, 'Vehicle deactivated.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async reactivateVehicle(req: Request, res: Response): Promise<void> {
    try {
      const vehicle = await TransporterService.setVehicleStatus(req.tenant?.transporterId!, req.params.id, 'Available');
      sendSuccess(res, vehicle, 'Vehicle restored to Available status.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * Fleet: Drivers
   */
  static async getDrivers(req: Request, res: Response): Promise<void> {
    try {
      const drivers = await TransporterService.getDrivers(req.tenant?.transporterId!);
      sendSuccess(res, drivers);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async addDriver(req: Request, res: Response): Promise<void> {
    try {
      const driver = await TransporterService.addDriver(req.tenant?.transporterId!, req.body);
      sendSuccess(res, driver, 'Driver added to roster successfully.', 201);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async updateDriver(req: Request, res: Response): Promise<void> {
    try {
      const driver = await TransporterService.updateDriver(req.tenant?.transporterId!, req.params.id, req.body);
      sendSuccess(res, driver, 'Driver details updated.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async assignVehicleToDriver(req: Request, res: Response): Promise<void> {
    try {
      const driver = await TransporterService.assignVehicleToDriver(
        req.tenant?.transporterId!,
        req.params.id,
        req.body.vehicleReg
      );
      sendSuccess(res, driver, `Vehicle ${req.body.vehicleReg} assigned to ${driver.name}.`);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async unassignVehicleFromDriver(req: Request, res: Response): Promise<void> {
    try {
      const driver = await TransporterService.unassignVehicleFromDriver(req.tenant?.transporterId!, req.params.id);
      sendSuccess(res, driver, 'Vehicle unassigned from driver.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async deactivateDriver(req: Request, res: Response): Promise<void> {
    try {
      const driver = await TransporterService.setDriverStatus(req.tenant?.transporterId!, req.params.id, 'Deactivated');
      sendSuccess(res, driver, 'Driver deactivated.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async reactivateDriver(req: Request, res: Response): Promise<void> {
    try {
      const driver = await TransporterService.setDriverStatus(req.tenant?.transporterId!, req.params.id, 'Available');
      sendSuccess(res, driver, 'Driver restored to Available status.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  /**
   * Billing, Credit Wallet & PhonePe V2 Android SDK Purchase Endpoints
   */
  static async getPackages(_req: Request, res: Response): Promise<void> {
    try {
      const packages = await TransporterService.getPackages();
      sendSuccess(res, packages);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async createPackagePhonePeOrder(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const { packageId, mode } = req.body;
      const pkg = await BillingPackageModel.findOne({ id: packageId });
      if (!pkg) {
        sendError(res, 'Selected package not found.', 404);
        return;
      }

      if (mode === 'web') {
        const host = req.get('host');
        const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
        const baseUrl = host ? `${proto}://${host}` : 'http://localhost:3000';
        const order = await PaymentService.createCheckoutOrder({
          amount: pkg.price,
          type: 'package_purchase',
          packageId: pkg.id,
          transporterId,
          message: `${pkg.name} (${pkg.credits} LR Credits)`,
          redirectBaseUrl: baseUrl,
          notes: {
            packageName: pkg.name,
            credits: String(pkg.credits),
          },
        });
        sendSuccess(res, { order, package: pkg }, 'PhonePe Web checkout order created for package recharge.');
        return;
      }

      const order = await PaymentService.createAndroidSdkOrder({
        amount: pkg.price,
        type: 'package_purchase',
        packageId: pkg.id,
        transporterId,
        notes: {
          packageName: pkg.name,
          credits: String(pkg.credits),
        },
      });
      sendSuccess(res, { order, package: pkg }, 'PhonePe Android SDK order created for package recharge.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async verifyPackagePhonePePayment(req: Request, res: Response): Promise<void> {
    try {
      const merchantOrderId = String(req.body?.merchantOrderId || req.body?.orderId || '').trim();
      if (!merchantOrderId) {
        sendError(res, 'merchantOrderId is required to verify PhonePe payment.', 400);
        return;
      }
      const result = await PaymentService.checkAndFulfillOrderStatus(merchantOrderId, true);
      if (result.state !== 'COMPLETED') {
        sendError(res, result.message || `PhonePe payment status is ${result.state}.`, 400, result);
        return;
      }
      sendSuccess(res, result, result.message);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async purchasePackage(req: Request, res: Response): Promise<void> {
    try {
      const transporterId = req.tenant?.transporterId!;
      const result = await TransporterService.purchasePackage(
        transporterId,
        req.body.packageId,
        req.body.paymentId,
        req.body.orderId
      );
      sendSuccess(res, result, result.message);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getWalletAndLedger(req: Request, res: Response): Promise<void> {
    try {
      const data = await TransporterService.getWalletAndLedger(req.tenant?.transporterId!);
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  /**
   * Notifications & Profile
   */
  static async getNotifications(req: Request, res: Response): Promise<void> {
    try {
      const notifications = await TransporterService.getNotifications(req.tenant?.transporterId!);
      sendSuccess(res, notifications);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async markNotificationRead(req: Request, res: Response): Promise<void> {
    try {
      await TransporterService.markNotificationRead(req.tenant?.transporterId!, req.params.id);
      sendSuccess(res, null, 'Notification marked as read.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async markAllNotificationsRead(req: Request, res: Response): Promise<void> {
    try {
      await TransporterService.markAllNotificationsRead(req.tenant?.transporterId!);
      sendSuccess(res, null, 'All notifications marked as read.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const profile = await TransporterService.getProfile(req.tenant?.transporterId!);
      sendSuccess(res, profile);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 404);
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const profile = await TransporterService.updateProfile(req.tenant?.transporterId!, req.body);
      sendSuccess(res, profile, 'Transporter profile updated successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }
}
