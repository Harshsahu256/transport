import mongoose from 'mongoose';
import { ShipmentModel } from '../models/Shipment';
import { TransporterModel } from '../models/Transporter';
import { CompanyModel } from '../models/Company';
import { CompanyConnectionModel } from '../models/CompanyConnection';
import { UserModel } from '../models/User';
import { generateNextLRNumber } from '../utils/lrNumber';
import { OtpService } from './otp.service';
import { CreditService } from './credit.service';
import { ShipmentService } from './shipment.service';
import { EmailService } from './email.service';
import { createActivityLog, createNotification } from './notification.service';
import { hashPassword, generateRandomPassword } from '../utils/password';
import { ROLES } from '../constants';

export class CompanyService {
  /**
   * Company Operations Dashboard KPIs
   */
  static async getDashboard(companyId: string) {
    const [company, shipments, transporters] = await Promise.all([
      CompanyModel.findOne({ id: companyId }).lean(),
      ShipmentModel.find({ companyId }).lean(),
      TransporterModel.find({ companyId }).lean(),
    ]);

    if (!company) {
      const err: any = new Error('Company tenant record not found.');
      err.statusCode = 404;
      throw err;
    }

    return {
      company,
      totalShipments: shipments.length,
      activeShipments: shipments.filter((s) => s.status !== 'Delivered' && s.status !== 'Cancelled').length,
      inTransitShipments: shipments.filter((s) => s.status === 'In Transit' || s.status === 'Out for Delivery').length,
      deliveredShipments: shipments.filter((s) => s.status === 'Delivered').length,
      transportersCount: transporters.length,
    };
  }

  /**
   * Get Company Shipments with optional status & search filters
   */
  static async getShipments(companyId: string, filters: { status?: string; search?: string } = {}) {
    const query: any = { companyId };
    if (filters.status && filters.status !== 'All') query.status = filters.status;
    if (filters.search) {
      query.$or = [
        { lrNumber: { $regex: filters.search, $options: 'i' } },
        { consignorName: { $regex: filters.search, $options: 'i' } },
        { consigneeName: { $regex: filters.search, $options: 'i' } },
        { ewayBill: { $regex: filters.search, $options: 'i' } },
      ];
    }
    return ShipmentModel.find(query).sort({ createdAt: -1 }).lean();
  }

  /**
   * Create Shipment & Electronic LR (Atomic 1-Credit Deduction + 4-Digit Delivery OTP)
   */
  static async createShipment(
    companyId: string,
    payload: any,
    actor: { name?: string; role?: string }
  ) {
    const company = await CompanyModel.findOne({ id: companyId });
    if (!company) {
      const err: any = new Error('Company tenant record not found.');
      err.statusCode = 404;
      throw err;
    }

    const transporter = await TransporterModel.findOne({ id: payload.transporterId });
    if (!transporter) {
      const err: any = new Error('Selected transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    const { vehicle, driver } = await ShipmentService.validateFleetAssignment(
      payload.assignedVehicleId,
      payload.assignedDriverId,
      payload.weightMt
    );

    const lrNumber = payload.lrNumber || (await generateNextLRNumber());
    const { plainOtp, hashedOtp, expiresAt } = await OtpService.generateOtp();

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      await CreditService.deductLRCredit(transporter.id, lrNumber, session);

      const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
      const todayShort = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
      }).replace(/\//g, '-');

      const shipment = new ShipmentModel({
        id: `ship-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        lrNumber,
        lrSerialNo: payload.lrSerialNo || lrNumber.split('-').pop(),
        lrDate: payload.lrDate || todayShort,
        origin: payload.origin,
        destination: payload.destination,
        originCity: payload.originCity || payload.origin,
        destinationCity: payload.destinationCity || payload.destination,
        consignorName: payload.consignorName || company.name,
        consignorGstin: (payload.consignorGstin || company.gstin || '').toUpperCase(),
        consigneeName: payload.consigneeName,
        consigneePhone: payload.consigneePhone || '',
        ewayBill: payload.ewayBill || '—',
        cargoType: payload.cargoType || 'FMCG',
        weightMt: Number(payload.weightMt) || 1,
        packageCount: Number(payload.packageCount) || 1,
        packagesText: payload.packagesText || `${payload.packageCount || 1} Boxes`,
        descriptionSaidToContain: payload.descriptionSaidToContain || payload.cargoType || 'General Cargo',
        actualWeightText: payload.actualWeightText || `${payload.weightMt || 1} MT`,
        chargedWeightText: payload.chargedWeightText || '-',
        rateText: payload.rateText || 'Fix',
        tbbText: payload.tbbText || 'To Be Billed',
        truckNo: vehicle?.regNumber || payload.truckNo || '',
        invoiceNumber: payload.invoiceNumber || '',
        operatorSignature: payload.operatorSignature || actor.name || company.ownerName || '',
        gstPaidBy: payload.gstPaidBy || 'Consignee',
        freightAmount: Number(payload.freightAmount) || 0,
        transporterId: transporter.id,
        transporterName: transporter.name,
        companyId: company.id,
        companyName: company.name,
        status: vehicle ? 'Allocated' : 'Allocated to Transporter',
        statusHistory: [
          {
            status: vehicle ? 'Allocated' : 'Allocated to Transporter',
            timestamp,
            updatedBy: actor.name || company.name,
            role: actor.role || ROLES.COMPANY_ADMIN,
          },
        ],
        deliveryOtp: plainOtp,
        deliveryOtpHash: hashedOtp,
        deliveryOtpExpiresAt: expiresAt,
        otpStatus: 'Pending',
        otpRetries: 0,
        isOtpLocked: false,
        hasOpenTicket: false,
        assignedVehicleId: vehicle?.id || '',
        assignedVehicleReg: vehicle?.regNumber || '',
        assignedDriverId: driver?.id || '',
        assignedDriverName: driver?.name || '',
        createdAt: new Date().toISOString().split('T')[0],
      });

      await shipment.save({ session });
      await session.commitTransaction();

      await createActivityLog({
        type: 'LR Generated',
        description: `LR #${lrNumber} generated for ${payload.origin} → ${payload.destination} (Transporter: ${transporter.name})`,
        role: actor.role || ROLES.COMPANY_ADMIN,
        amount: shipment.freightAmount,
      });

      await createNotification({
        title: `New Consignment Assigned: #${lrNumber}`,
        message: `${company.name} allocated ${payload.origin} → ${payload.destination} (${shipment.weightMt} MT). 1 credit deducted.`,
        type: 'shipment',
        transporterId: transporter.id,
        companyId: company.id,
      });

      return { shipment, transporterName: transporter.name };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  /**
   * Cancel Shipment & Refund 1 Credit to Transporter
   */
  static async cancelShipment(
    shipmentId: string,
    reason: string,
    actor: { name?: string; role?: string }
  ) {
    return ShipmentService.updateStatus(
      shipmentId,
      'Cancelled',
      actor.name || 'Company Manager',
      actor.role || ROLES.COMPANY_ADMIN,
      { cancelReason: reason }
    );
  }

  /**
   * Get Transporters linked to Company
   */
  static async getTransporters(companyId: string) {
    return TransporterModel.find({ companyId }).sort({ createdAt: -1 }).lean();
  }

  /**
   * Onboard New Transporter Partner
   */
  static async addTransporter(
    companyId: string,
    payload: any,
    actor: { name?: string; role?: string }
  ) {
    const company = await CompanyModel.findOne({ id: companyId });
    if (!company) {
      const err: any = new Error('Company record not found.');
      err.statusCode = 404;
      throw err;
    }

    const currentCount = await TransporterModel.countDocuments({ companyId });
    if (currentCount >= company.allowedTransporters) {
      const err: any = new Error(
        `Transporter quota limit reached (${currentCount}/${company.allowedTransporters}). Contact Super Admin to upgrade.`
      );
      err.statusCode = 400;
      throw err;
    }

    const transporterId = `trans-${Date.now().toString().slice(-6)}`;
    const uniqueCode = payload.code || `TRN-${new Date().getFullYear()}-${1001 + currentCount + Math.floor(Math.random() * 90)}`;
    const loginId = (payload.loginId || payload.phone || payload.email?.split('@')[0] || uniqueCode).toLowerCase();
    const tempPassword = payload.password || generateRandomPassword('Tr@');
    const passwordHash = await hashPassword(tempPassword);

    const transporter = await TransporterModel.create({
      id: transporterId,
      name: payload.name,
      code: uniqueCode.toUpperCase(),
      gstin: (payload.gstin || '').toUpperCase(),
      pan: payload.pan ? payload.pan.toUpperCase() : '',
      companyId: company.id,
      companyName: company.name,
      activeTrucks: 0,
      driversCount: 0,
      onTimeDelivery: 100,
      creditsRemaining: 25,
      packageCreditsTotal: 25,
      packageCreditsUsed: 0,
      packageExpiry: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'Active',
      contactPerson: payload.contactPerson || '',
      email: (payload.email || `${loginId}@transporter.in`).toLowerCase(),
      phone: payload.phone,
      address: payload.address || '',
      city: payload.city || '',
      state: payload.state || '',
      pincode: payload.pincode || '',
      loginId,
      password: tempPassword,
      mustChangePassword: !payload.password,
      memberSince: new Date().toISOString().split('T')[0],
    });

    await UserModel.findOneAndUpdate(
      { loginId },
      {
        $set: {
          loginId,
          email: transporter.email,
          passwordHash,
          role: ROLES.TRANSPORTER,
          tenantId: transporterId,
          companyId: company.id,
          transporterId: transporter.id,
          name: transporter.name,
          mustChangePassword: !payload.password,
          status: 'Active',
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    company.transportersCount = currentCount + 1;
    await company.save();

    await createActivityLog({
      type: 'Transporter Onboarded',
      description: `Transporter '${transporter.name}' onboarded by ${company.name}`,
      role: actor.role || ROLES.COMPANY_ADMIN,
    });

    await EmailService.sendTransporterWelcomeEmail({
      recipientEmail: transporter.email,
      transporterName: transporter.name,
      companyName: company.name,
      loginId,
      tempPassword,
      contactPerson: transporter.contactPerson,
    });

    return {
      transporter,
      credentials: {
        loginId,
        tempPassword,
        sentToEmail: transporter.email,
      },
    };
  }

  /**
   * Send Connection Request to Transporter via Unique ID (TRN-2026-XXXX)
   */
  static async sendConnectionRequest(companyId: string, transporterUniqueId: string) {
    const company = await CompanyModel.findOne({ id: companyId });
    if (!company) {
      const err: any = new Error('Company record not found.');
      err.statusCode = 404;
      throw err;
    }

    const codeUpper = transporterUniqueId.trim().toUpperCase();
    const transporter = await TransporterModel.findOne({ code: codeUpper });
    if (!transporter) {
      const err: any = new Error(`No transporter found with Unique ID '${codeUpper}'.`);
      err.statusCode = 404;
      throw err;
    }

    const existing = await CompanyConnectionModel.findOne({
      companyId: company.id,
      transporterUniqueId: codeUpper,
      status: { $in: ['Pending', 'Connected'] },
    });

    if (existing) {
      return existing;
    }

    const request = await CompanyConnectionModel.create({
      id: `req-${Date.now()}`,
      companyId: company.id,
      companyName: company.name,
      companyPhone: company.phone,
      companyAddress: company.address,
      transporterUniqueId: codeUpper,
      transporterId: transporter.id,
      transporterName: transporter.name,
      ownerName: transporter.contactPerson || transporter.name,
      phone: transporter.phone,
      requestedAt: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Pending',
    });

    await createNotification({
      title: `New Company Connection Request`,
      message: `${company.name} requested to connect with your fleet (${codeUpper}).`,
      type: 'alert',
      transporterId: transporter.id,
      companyId: company.id,
    });

    return request;
  }

  /**
   * Get Connection Requests sent by Company
   */
  static async getConnectionRequests(companyId: string) {
    return CompanyConnectionModel.find({ companyId }).sort({ createdAt: -1 }).lean();
  }

  /**
   * Reset Transporter Password
   */
  static async resetTransporterPassword(
    companyId: string,
    transporterId: string,
    actor: { name?: string; role?: string }
  ) {
    const transporter = await TransporterModel.findOne({ id: transporterId, companyId });
    if (!transporter) {
      const err: any = new Error('Transporter not found in your network.');
      err.statusCode = 404;
      throw err;
    }

    const tempPassword = generateRandomPassword('Tmp@');
    const passwordHash = await hashPassword(tempPassword);

    transporter.password = tempPassword;
    transporter.mustChangePassword = true;
    await transporter.save();

    await UserModel.updateOne(
      { transporterId },
      { passwordHash, mustChangePassword: true }
    );

    await EmailService.sendPasswordResetEmail({
      recipientEmail: transporter.email,
      transporterName: transporter.name,
      loginId: transporter.loginId || transporter.email,
      tempPassword,
      companyName: transporter.companyName,
      resetBy: actor.name || 'Company Manager',
    });

    await createActivityLog({
      type: 'Transporter Password Reset',
      description: `Temporary password generated and emailed to ${transporter.email} (${transporter.name})`,
      role: actor.role || ROLES.COMPANY_ADMIN,
    });

    return { tempPassword, sentToEmail: transporter.email };
  }

  /**
   * Get Delivered Shipments Tax Invoice Summary for Company
   */
  static async getTransportInvoices(companyId: string, transporterId?: string) {
    const query: any = { companyId, status: 'Delivered' };
    if (transporterId) query.transporterId = transporterId;

    const [company, deliveredShipments] = await Promise.all([
      CompanyModel.findOne({ id: companyId }).lean(),
      ShipmentModel.find(query).sort({ createdAt: -1 }).lean(),
    ]);

    const totalAmount = deliveredShipments.reduce((sum, s: any) => sum + (Number(s.freightAmount) || 0), 0);

    return {
      company,
      deliveredCount: deliveredShipments.length,
      totalAmount,
      shipments: deliveredShipments,
    };
  }

  /**
   * ERP / SAP S/4HANA / Tally Prime Sync
   */
  static async syncErp(companyId: string, actor: { name?: string; role?: string }) {
    const company = await CompanyModel.findOne({ id: companyId });
    if (!company) {
      const err: any = new Error('Company record not found.');
      err.statusCode = 404;
      throw err;
    }

    company.erpStatus = 'Connected';
    await company.save();

    await createActivityLog({
      type: 'ERP Sync',
      description: `ERP integration sync executed for ${company.name}.`,
      role: actor.role || ROLES.COMPANY_ADMIN,
    });

    return { status: 'Connected', companyId: company.id, syncedAt: new Date().toISOString() };
  }
}
