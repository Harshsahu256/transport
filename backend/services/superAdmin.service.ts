import { CompanyModel } from '../models/Company';
import { TransporterModel } from '../models/Transporter';
import { BillingPackageModel } from '../models/BillingPackage';
import { PackagePurchaseModel } from '../models/PackagePurchase';
import { CreditLogModel } from '../models/CreditLedger';
import { ActivityLogModel } from '../models/ActivityLog';
import { ShipmentModel } from '../models/Shipment';
import { PlatformConfigModel } from '../models/PlatformConfig';
import { UserModel } from '../models/User';
import { hashPassword } from '../utils/password';
import { createActivityLog } from './notification.service';
import { ROLES } from '../constants';

export class SuperAdminService {
  /**
   * SaaS Super Admin Dashboard KPIs
   */
  static async getDashboard() {
    const [
      totalCompanies,
      activeCompanies,
      totalTransporters,
      activeTransporters,
      totalShipments,
      deliveredShipments,
      packages,
      purchases,
      companies,
      recentLogs,
      platformConfig,
    ] = await Promise.all([
      CompanyModel.countDocuments(),
      CompanyModel.countDocuments({ status: 'Active' }),
      TransporterModel.countDocuments(),
      TransporterModel.countDocuments({ status: 'Active' }),
      ShipmentModel.countDocuments(),
      ShipmentModel.countDocuments({ status: 'Delivered' }),
      BillingPackageModel.find().lean(),
      PackagePurchaseModel.find().lean(),
      CompanyModel.find({ paymentStatus: 'Paid' }).lean(),
      ActivityLogModel.find().sort({ createdAt: -1 }).limit(15).lean(),
      PlatformConfigModel.findOne({ key: 'global' }).lean(),
    ]);

    const regRevenue = companies.reduce((sum, c: any) => sum + (Number(c.regFee) || 0), 0);
    const packageRevenue = purchases.reduce((sum, p: any) => sum + (Number(p.amountPaid) || 0), 0);

    return {
      kpi: {
        totalCompanies,
        activeCompanies,
        totalTransporters,
        activeTransporters,
        totalShipments,
        deliveredShipments,
        registrationRevenue: regRevenue,
        packageRevenue,
        totalRevenue: regRevenue + packageRevenue,
      },
      registrationFee: (platformConfig as any)?.registrationFee ?? 25000,
      packagesCount: packages.length,
      recentLogs,
    };
  }

  /**
   * List Companies with optional status / search filter
   */
  static async getCompanies(filters: { status?: string; search?: string } = {}) {
    const query: any = {};
    if (filters.status && filters.status !== 'All') query.status = filters.status;
    if (filters.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { gstin: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
      ];
    }
    return CompanyModel.find(query).sort({ createdAt: -1 }).lean();
  }

  /**
   * Onboard a New Logistics Company directly from SaaS Panel
   */
  static async onboardCompany(payload: any) {
    const companyId = payload.id || `comp-${Date.now()}`;
    const email = (payload.email || '').toLowerCase().trim();
    const loginId = (payload.loginId || email).toLowerCase().trim();
    const plainPassword = payload.password || 'Welcome@123';

    const company = await CompanyModel.create({
      ...payload,
      id: companyId,
      email,
      loginId,
      password: plainPassword,
      gstin: (payload.gstin || '').toUpperCase().trim(),
      status: payload.status || 'Active',
      approvalStatus: 'approved',
      isAccountCreated: true,
      createdAt: new Date().toISOString().split('T')[0],
    });

    const passwordHash = await hashPassword(plainPassword);
    await UserModel.findOneAndUpdate(
      { loginId },
      {
        $set: {
          loginId,
          email,
          passwordHash,
          role: ROLES.COMPANY_ADMIN,
          tenantId: companyId,
          companyId,
          name: payload.ownerName || payload.name,
          mustChangePassword: false,
          status: 'Active',
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    await createActivityLog({
      type: 'Company Onboarded',
      description: `SaaS Admin onboarded '${company.name}' (Fee: ₹${(company.regFee || 0).toLocaleString('en-IN')})`,
      role: ROLES.SUPER_ADMIN,
      amount: company.regFee,
    });

    return company;
  }

  static async updateCompany(id: string, updates: any) {
    const company = await CompanyModel.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after' });
    if (!company) {
      const err: any = new Error('Company not found.');
      err.statusCode = 404;
      throw err;
    }
    return company;
  }

  static async suspendCompany(id: string, reason: string) {
    const company = await CompanyModel.findOne({ id });
    if (!company) {
      const err: any = new Error('Company not found.');
      err.statusCode = 404;
      throw err;
    }

    company.status = 'Suspended';
    company.suspensionReason = reason;
    company.suspendedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await company.save();

    await UserModel.updateMany({ companyId: id }, { status: 'Suspended', suspensionReason: reason });

    await createActivityLog({
      type: 'Company Suspended',
      description: `Company ${company.name} suspended. Reason: ${reason}`,
      role: ROLES.SUPER_ADMIN,
    });

    return company;
  }

  static async activateCompany(id: string) {
    const company = await CompanyModel.findOne({ id });
    if (!company) {
      const err: any = new Error('Company not found.');
      err.statusCode = 404;
      throw err;
    }

    company.status = 'Active';
    company.suspensionReason = undefined;
    company.suspendedAt = undefined;
    await company.save();

    await UserModel.updateMany({ companyId: id }, { status: 'Active', suspensionReason: undefined });

    await createActivityLog({
      type: 'Company Activated',
      description: `Company ${company.name} reactivated by Super Admin`,
      role: ROLES.SUPER_ADMIN,
    });

    return company;
  }

  /**
   * Transporters Directory Management
   */
  static async getTransporters(filters: { status?: string; companyId?: string } = {}) {
    const query: any = {};
    if (filters.status && filters.status !== 'All') query.status = filters.status;
    if (filters.companyId) query.companyId = filters.companyId;
    return TransporterModel.find(query).sort({ createdAt: -1 }).lean();
  }

  static async suspendTransporter(id: string, reason: string) {
    const transporter = await TransporterModel.findOne({ id });
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    transporter.status = 'Suspended';
    transporter.suspensionReason = reason;
    transporter.suspendedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await transporter.save();

    await UserModel.updateMany({ transporterId: id }, { status: 'Suspended', suspensionReason: reason });

    await createActivityLog({
      type: 'Transporter Suspended',
      description: `Transporter ${transporter.name} suspended by Super Admin: ${reason}`,
      role: ROLES.SUPER_ADMIN,
    });

    return transporter;
  }

  static async activateTransporter(id: string) {
    const transporter = await TransporterModel.findOne({ id });
    if (!transporter) {
      const err: any = new Error('Transporter not found.');
      err.statusCode = 404;
      throw err;
    }

    transporter.status = 'Active';
    transporter.suspensionReason = undefined;
    transporter.suspendedAt = undefined;
    await transporter.save();

    await UserModel.updateMany({ transporterId: id }, { status: 'Active', suspensionReason: undefined });

    return transporter;
  }

  /**
   * Billing Packages Management
   */
  static async getPackages() {
    return BillingPackageModel.find().sort({ price: 1 }).lean();
  }

  static async createPackage(payload: any) {
    const pkg = await BillingPackageModel.create({
      id: payload.id || `pkg-${Date.now()}`,
      name: payload.name,
      price: payload.price,
      credits: payload.credits,
      validityDays: payload.validityDays,
      dataRecoveryValidity: payload.dataRecoveryValidity,
      usageRules: payload.usageRules,
      features: payload.features || [],
      status: 'Active',
    });

    await createActivityLog({
      type: 'Package Created',
      description: `New billing package '${pkg.name}' created (Price: ₹${pkg.price}, Credits: ${pkg.credits})`,
      role: ROLES.SUPER_ADMIN,
      amount: pkg.price,
    });

    return pkg;
  }

  static async updatePackage(id: string, updates: any) {
    const pkg = await BillingPackageModel.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after' });
    if (!pkg) {
      const err: any = new Error('Billing package not found.');
      err.statusCode = 404;
      throw err;
    }
    return pkg;
  }

  static async togglePackageStatus(id: string) {
    const pkg = await BillingPackageModel.findOne({ id });
    if (!pkg) {
      const err: any = new Error('Billing package not found.');
      err.statusCode = 404;
      throw err;
    }
    pkg.status = pkg.status === 'Active' ? 'Inactive' : 'Active';
    await pkg.save();
    return pkg;
  }

  /**
   * Platform Config (Registration Fee)
   */
  static async updateRegistrationFee(registrationFee: number) {
    const updated = await PlatformConfigModel.findOneAndUpdate(
      { key: 'global' },
      { $set: { registrationFee } },
      { upsert: true, returnDocument: 'after' }
    );
    await createActivityLog({
      type: 'Company Onboarded',
      description: `SaaS Company Registration Fee updated to ₹${registrationFee.toLocaleString('en-IN')}`,
      role: ROLES.SUPER_ADMIN,
    });
    return updated;
  }

  /**
   * Revenue Ledger, Package Purchases & System Logs
   */
  static async getLedger() {
    const [creditLogs, packagePurchases] = await Promise.all([
      CreditLogModel.find().sort({ createdAt: -1 }).lean(),
      PackagePurchaseModel.find().sort({ createdAt: -1 }).lean(),
    ]);
    return { creditLogs, packagePurchases };
  }

  static async getLogs() {
    return ActivityLogModel.find().sort({ createdAt: -1 }).limit(150).lean();
  }
}
