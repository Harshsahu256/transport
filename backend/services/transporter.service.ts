import { TransporterModel } from '../models/Transporter';
import { CompanyModel } from '../models/Company';
import { CompanyConnectionModel } from '../models/CompanyConnection';
import { ShipmentModel } from '../models/Shipment';
import { VehicleModel } from '../models/Vehicle';
import { DriverModel } from '../models/Driver';
import { BillingPackageModel } from '../models/BillingPackage';
import { PackagePurchaseModel } from '../models/PackagePurchase';
import { CreditLogModel } from '../models/CreditLedger';
import { NotificationModel } from '../models/Notification';
import { ShipmentService } from './shipment.service';
import { OtpService } from './otp.service';
import { PaymentService } from './payment.service';
import { createActivityLog, createNotification } from './notification.service';
import { ROLES, ShipmentStatusType } from '../constants';

export class TransporterService {
  /**
   * Mobile App Home / Dashboard Summary
   */
  static async getDashboard(transporterId: string) {
    const [transporter, shipments, vehicles, drivers, pendingRequests] = await Promise.all([
      TransporterModel.findOne({ id: transporterId }).lean(),
      ShipmentModel.find({ transporterId }).sort({ createdAt: -1 }).lean(),
      VehicleModel.find({ transporterId, status: { $ne: 'Deactivated' } }).lean(),
      DriverModel.find({ transporterId, status: { $ne: 'Deactivated' } }).lean(),
      CompanyConnectionModel.countDocuments({ transporterId, status: 'Pending' }),
    ]);

    if (!transporter) {
      const err: any = new Error('Transporter record not found.');
      err.statusCode = 404;
      throw err;
    }

    const activeConsignments = shipments.filter((s) => s.status !== 'Delivered' && s.status !== 'Cancelled');
    const deliveredConsignments = shipments.filter((s) => s.status === 'Delivered');

    return {
      transporter,
      summary: {
        totalConsignments: shipments.length,
        activeConsignments: activeConsignments.length,
        deliveredConsignments: deliveredConsignments.length,
        creditsRemaining: (transporter as any).creditsRemaining || 0,
        vehiclesCount: vehicles.length,
        availableVehicles: vehicles.filter((v) => v.status === 'Available').length,
        driversCount: drivers.length,
        availableDrivers: drivers.filter((d) => d.status === 'Available').length,
        pendingCompanyRequests: pendingRequests,
      },
      consignments: shipments,
    };
  }

  /**
   * Consignments (Shipments) List for Android App
   */
  static async getShipments(transporterId: string, status?: string) {
    const query: any = { transporterId };
    if (status && status !== 'All') {
      query.status = status;
    }
    return ShipmentModel.find(query).sort({ createdAt: -1 }).lean();
  }

  /**
   * Single Consignment Details
   */
  static async getShipmentById(transporterId: string, shipmentId: string) {
    const shipment = await ShipmentModel.findOne({ id: shipmentId, transporterId }).lean();
    if (!shipment) {
      const err: any = new Error('Consignment not found.');
      err.statusCode = 404;
      throw err;
    }
    return shipment;
  }

  /**
   * Assign Truck & Driver to an Allocated Consignment (Android App Modal Action)
   */
  static async assignFleetToShipment(
    transporterId: string,
    shipmentId: string,
    vehicleId: string,
    driverId: string,
    actor: { name?: string; role?: string }
  ) {
    const [shipment, vehicle, driver] = await Promise.all([
      ShipmentModel.findOne({ id: shipmentId, transporterId }),
      VehicleModel.findOne({
        transporterId,
        $or: [{ id: vehicleId }, { regNumber: vehicleId.toUpperCase() }],
      }),
      DriverModel.findOne({
        transporterId,
        $or: [{ id: driverId }, { name: driverId }],
      }),
    ]);

    if (!shipment) {
      const err: any = new Error('Shipment not found for this transporter.');
      err.statusCode = 404;
      throw err;
    }
    if (!vehicle) {
      const err: any = new Error('Selected truck not found in your fleet.');
      err.statusCode = 404;
      throw err;
    }
    if (!driver) {
      const err: any = new Error('Selected driver not found in your roster.');
      err.statusCode = 404;
      throw err;
    }

    // Release previous vehicle/driver if reassigning
    if (shipment.assignedVehicleId && shipment.assignedVehicleId !== vehicle.id) {
      await VehicleModel.updateOne(
        { id: shipment.assignedVehicleId },
        { status: 'Available', currentTripLr: '' }
      );
    }
    if (shipment.assignedDriverId && shipment.assignedDriverId !== driver.id) {
      await DriverModel.updateOne({ id: shipment.assignedDriverId }, { status: 'Available' });
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);

    shipment.assignedVehicleId = vehicle.id;
    shipment.assignedVehicleReg = vehicle.regNumber;
    shipment.truckNo = vehicle.regNumber;
    shipment.assignedDriverId = driver.id;
    shipment.assignedDriverName = driver.name;
    shipment.status = 'Allocated';
    shipment.statusHistory.push({
      status: 'Allocated',
      timestamp,
      updatedBy: actor.name || shipment.transporterName,
      role: actor.role || ROLES.TRANSPORTER,
    });
    await shipment.save();

    await Promise.all([
      VehicleModel.updateOne({ id: vehicle.id }, { status: 'On Trip', currentTripLr: shipment.lrNumber }),
      DriverModel.updateOne({ id: driver.id }, { status: 'On Trip', assignedTruckReg: vehicle.regNumber }),
      createActivityLog({
        type: 'Shipment Updated',
        description: `Assigned Truck ${vehicle.regNumber} & Driver ${driver.name} to LR #${shipment.lrNumber}`,
        role: ROLES.TRANSPORTER,
      }),
      createNotification({
        title: `Fleet Assigned: LR #${shipment.lrNumber}`,
        message: `Truck ${vehicle.regNumber} & Driver ${driver.name} assigned for ${shipment.origin} → ${shipment.destination}.`,
        type: 'shipment',
        transporterId,
        companyId: shipment.companyId,
      }),
    ]);

    return shipment;
  }

  /**
   * Update Consignment Status (Picked Up, In Transit, Out for Delivery)
   */
  static async updateShipmentStatus(
    transporterId: string,
    shipmentId: string,
    status: ShipmentStatusType,
    actor: { name?: string; role?: string },
    podUrl?: string
  ) {
    const shipment = await ShipmentModel.findOne({ id: shipmentId, transporterId });
    if (!shipment) {
      const err: any = new Error('Shipment not found for this transporter.');
      err.statusCode = 404;
      throw err;
    }

    return ShipmentService.updateStatus(
      shipmentId,
      status,
      actor.name || shipment.transporterName,
      actor.role || ROLES.TRANSPORTER,
      { podUrl }
    );
  }

  /**
   * Complete Delivery with 4-Digit OTP Verification
   */
  static async completeDeliveryWithOtp(
    transporterId: string,
    shipmentId: string,
    otp: string,
    actor: { name?: string; role?: string },
    podUrl?: string
  ) {
    const shipment = await ShipmentModel.findOne({ id: shipmentId, transporterId }).select('+deliveryOtpHash');
    if (!shipment) {
      const err: any = new Error('Shipment not found for this transporter.');
      err.statusCode = 404;
      throw err;
    }

    const otpResult = await OtpService.verifyOtp(shipment, otp);
    if (!otpResult.valid) {
      const err: any = new Error(otpResult.message);
      err.statusCode = 400;
      throw err;
    }

    return ShipmentService.updateStatus(
      shipmentId,
      'Delivered',
      actor.name || shipment.transporterName,
      actor.role || ROLES.TRANSPORTER,
      { podUrl }
    );
  }

  /**
   * Upload Proof of Delivery (POD)
   */
  static async uploadPod(transporterId: string, shipmentId: string, podUrl: string) {
    const shipment = await ShipmentModel.findOne({ id: shipmentId, transporterId });
    if (!shipment) {
      const err: any = new Error('Shipment not found for this transporter.');
      err.statusCode = 404;
      throw err;
    }

    shipment.podUrl = podUrl;
    await shipment.save();
    return { shipmentId: shipment.id, lrNumber: shipment.lrNumber, podUrl };
  }

  /**
   * Transport Tax Invoice Data (Delivered Shipments Bill for Android App & PDF View)
   */
  static async getTaxInvoiceData(transporterId: string, companyId?: string) {
    const transporter = await TransporterModel.findOne({ id: transporterId }).lean();
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    const query: any = { transporterId, status: 'Delivered' };
    if (companyId) query.companyId = companyId;

    const deliveredShipments = await ShipmentModel.find(query).sort({ createdAt: -1 }).lean();

    const targetCompanyId = companyId || deliveredShipments[0]?.companyId || (transporter as any).companyId;
    const company = targetCompanyId
      ? await CompanyModel.findOne({ id: targetCompanyId }).lean()
      : null;

    const items = deliveredShipments.map((s: any, index: number) => ({
      slNo: index + 1,
      shipmentId: s.id,
      lrNumber: s.lrNumber,
      lrDate: s.lrDate || s.createdAt,
      route: `${s.origin} → ${s.destination}`,
      origin: s.origin,
      destination: s.destination,
      truckNo: s.assignedVehicleReg || s.truckNo || '',
      driverName: s.assignedDriverName || '',
      consigneeName: s.consigneeName || '',
      invoiceNumber: s.invoiceNumber || '',
      packagesText: s.packagesText || `${s.packageCount || 1} Boxes`,
      weightMt: s.weightMt,
      billingStatus: s.tbbText || 'To Be Billed',
      freightAmount: Number(s.freightAmount) || 0,
    }));

    const grandTotal = items.reduce((sum, row) => sum + row.freightAmount, 0);

    return {
      invoiceDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      transporter: {
        id: (transporter as any).id,
        name: (transporter as any).name,
        code: (transporter as any).code,
        gstin: (transporter as any).gstin,
        pan: (transporter as any).pan,
        address: (transporter as any).address,
        phone: (transporter as any).phone,
        email: (transporter as any).email,
      },
      buyerCompany: company
        ? {
            id: (company as any).id,
            name: (company as any).name,
            gstin: (company as any).gstin,
            address: (company as any).address,
            phone: (company as any).phone,
            email: (company as any).email,
          }
        : null,
      deliveredCount: items.length,
      grandTotal,
      items,
    };
  }

  /**
   * Company Connections (Pending Requests & Connected Companies)
   */
  static async getCompanyConnections(transporterId: string) {
    const transporter = await TransporterModel.findOne({ id: transporterId }).lean();
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    const code = (transporter as any).code;
    const requests = await CompanyConnectionModel.find({
      $or: [{ transporterId }, ...(code ? [{ transporterUniqueId: code }] : [])],
    })
      .sort({ createdAt: -1 })
      .lean();

    return {
      uniqueId: code,
      pending: requests.filter((r: any) => r.status === 'Pending'),
      connected: requests.filter((r: any) => r.status === 'Connected'),
      rejected: requests.filter((r: any) => r.status === 'Rejected'),
    };
  }

  static async respondToCompanyRequest(
    transporterId: string,
    requestId: string,
    action: 'accept' | 'reject'
  ) {
    const reqDoc = await CompanyConnectionModel.findOne({ id: requestId });
    if (!reqDoc) {
      const err: any = new Error('Connection request not found.');
      err.statusCode = 404;
      throw err;
    }

    reqDoc.status = action === 'accept' ? 'Connected' : 'Rejected';
    reqDoc.transporterId = transporterId;
    await reqDoc.save();

    if (action === 'accept') {
      await TransporterModel.updateOne(
        { id: transporterId },
        { companyId: reqDoc.companyId, companyName: reqDoc.companyName }
      );
    }

    return reqDoc;
  }

  /**
   * Fleet: Vehicles CRUD
   */
  static async getVehicles(transporterId: string) {
    return VehicleModel.find({ transporterId }).sort({ createdAt: -1 }).lean();
  }

  static async addVehicle(transporterId: string, payload: any) {
    const transporter = await TransporterModel.findOne({ id: transporterId });
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    const vehicle = await VehicleModel.create({
      id: `veh-${Date.now()}`,
      regNumber: payload.regNumber.toUpperCase().trim(),
      truckType: payload.truckType,
      capacityMt: Number(payload.capacityMt),
      fitnessExpiry: payload.fitnessExpiry,
      status: 'Available',
      transporterId: transporter.id,
      transporterName: transporter.name,
    });

    transporter.activeTrucks = await VehicleModel.countDocuments({
      transporterId,
      status: { $ne: 'Deactivated' },
    });
    await transporter.save();

    return vehicle;
  }

  static async updateVehicle(transporterId: string, vehicleId: string, payload: any) {
    const vehicle = await VehicleModel.findOneAndUpdate(
      { id: vehicleId, transporterId },
      { $set: payload },
      { returnDocument: 'after' }
    );
    if (!vehicle) {
      const err: any = new Error('Vehicle not found.');
      err.statusCode = 404;
      throw err;
    }
    return vehicle;
  }

  static async setVehicleStatus(transporterId: string, vehicleId: string, status: string) {
    const vehicle = await VehicleModel.findOneAndUpdate(
      { id: vehicleId, transporterId },
      { $set: { status } },
      { returnDocument: 'after' }
    );
    if (!vehicle) {
      const err: any = new Error('Vehicle not found.');
      err.statusCode = 404;
      throw err;
    }
    const activeTrucks = await VehicleModel.countDocuments({
      transporterId,
      status: { $ne: 'Deactivated' },
    });
    await TransporterModel.updateOne({ id: transporterId }, { activeTrucks });
    return vehicle;
  }

  /**
   * Fleet: Drivers CRUD
   */
  static async getDrivers(transporterId: string) {
    return DriverModel.find({ transporterId }).sort({ createdAt: -1 }).lean();
  }

  static async addDriver(transporterId: string, payload: any) {
    const transporter = await TransporterModel.findOne({ id: transporterId });
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    const driver = await DriverModel.create({
      id: `drv-${Date.now()}`,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      dlNumber: payload.dlNumber.toUpperCase().trim(),
      dlExpiry: payload.dlExpiry,
      experienceYears: Number(payload.experienceYears) || 1,
      assignedTruckReg: payload.assignedTruckReg ? payload.assignedTruckReg.toUpperCase() : undefined,
      status: 'Available',
      transporterId: transporter.id,
      transporterName: transporter.name,
    });

    transporter.driversCount = await DriverModel.countDocuments({
      transporterId,
      status: { $ne: 'Deactivated' },
    });
    await transporter.save();

    return driver;
  }

  static async updateDriver(transporterId: string, driverId: string, payload: any) {
    const driver = await DriverModel.findOneAndUpdate(
      { id: driverId, transporterId },
      { $set: payload },
      { returnDocument: 'after' }
    );
    if (!driver) {
      const err: any = new Error('Driver not found.');
      err.statusCode = 404;
      throw err;
    }
    return driver;
  }

  static async assignVehicleToDriver(transporterId: string, driverId: string, vehicleReg: string) {
    const driver = await DriverModel.findOneAndUpdate(
      { id: driverId, transporterId },
      { $set: { assignedTruckReg: vehicleReg.toUpperCase() } },
      { returnDocument: 'after' }
    );
    if (!driver) {
      const err: any = new Error('Driver not found.');
      err.statusCode = 404;
      throw err;
    }
    return driver;
  }

  static async unassignVehicleFromDriver(transporterId: string, driverId: string) {
    const driver = await DriverModel.findOneAndUpdate(
      { id: driverId, transporterId },
      { $unset: { assignedTruckReg: '' } },
      { returnDocument: 'after' }
    );
    if (!driver) {
      const err: any = new Error('Driver not found.');
      err.statusCode = 404;
      throw err;
    }
    return driver;
  }

  static async setDriverStatus(transporterId: string, driverId: string, status: string) {
    const driver = await DriverModel.findOneAndUpdate(
      { id: driverId, transporterId },
      { $set: { status } },
      { returnDocument: 'after' }
    );
    if (!driver) {
      const err: any = new Error('Driver not found.');
      err.statusCode = 404;
      throw err;
    }
    const driversCount = await DriverModel.countDocuments({
      transporterId,
      status: { $ne: 'Deactivated' },
    });
    await TransporterModel.updateOne({ id: transporterId }, { driversCount });
    return driver;
  }

  /**
   * Billing Wallet, Credit Packages & Ledger
   */
  static async getPackages() {
    return BillingPackageModel.find({ status: 'Active' }).sort({ price: 1 }).lean();
  }

  static async purchasePackage(transporterId: string, packageId: string, paymentId?: string, orderId?: string) {
    return PaymentService.purchasePackage(transporterId, packageId, paymentId, orderId);
  }

  static async getWalletAndLedger(transporterId: string) {
    const [transporter, creditLogs, purchases] = await Promise.all([
      TransporterModel.findOne({ id: transporterId }).lean(),
      CreditLogModel.find({ transporterId }).sort({ createdAt: -1 }).lean(),
      PackagePurchaseModel.find({ transporterId }).sort({ createdAt: -1 }).lean(),
    ]);

    return {
      creditsRemaining: (transporter as any)?.creditsRemaining ?? 0,
      packageCreditsTotal: (transporter as any)?.packageCreditsTotal ?? 0,
      packageCreditsUsed: (transporter as any)?.packageCreditsUsed ?? 0,
      packageExpiry: (transporter as any)?.packageExpiry ?? '',
      creditLogs,
      purchases,
    };
  }

  /**
   * Notifications & Profile
   */
  static async getNotifications(transporterId: string) {
    return NotificationModel.find({ transporterId }).sort({ createdAt: -1 }).limit(50).lean();
  }

  static async markNotificationRead(transporterId: string, notificationId: string) {
    await NotificationModel.updateOne({ id: notificationId, transporterId }, { isRead: true });
    return true;
  }

  static async markAllNotificationsRead(transporterId: string) {
    await NotificationModel.updateMany({ transporterId, isRead: false }, { isRead: true });
    return true;
  }

  static async getProfile(transporterId: string) {
    const transporter = await TransporterModel.findOne({ id: transporterId }).lean();
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }
    return transporter;
  }

  static async updateProfile(transporterId: string, payload: any) {
    const allowedFields = {
      ...(payload.contactPerson !== undefined ? { contactPerson: payload.contactPerson } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
      ...(payload.alternatePhone !== undefined ? { alternatePhone: payload.alternatePhone } : {}),
      ...(payload.email !== undefined ? { email: payload.email } : {}),
      ...(payload.address !== undefined ? { address: payload.address } : {}),
      ...(payload.city !== undefined ? { city: payload.city } : {}),
      ...(payload.state !== undefined ? { state: payload.state } : {}),
      ...(payload.pincode !== undefined ? { pincode: payload.pincode } : {}),
      ...(payload.gstin !== undefined ? { gstin: String(payload.gstin).toUpperCase() } : {}),
    };

    const transporter = await TransporterModel.findOneAndUpdate(
      { id: transporterId },
      { $set: allowedFields },
      { returnDocument: 'after' }
    );
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }
    return transporter;
  }
}
