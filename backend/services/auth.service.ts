import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { CompanyModel } from '../models/Company';
import { TransporterModel } from '../models/Transporter';
import { ENV } from '../config/env';
import { comparePassword, hashPassword, generateRandomPassword } from '../utils/password';
import { createActivityLog } from './notification.service';
import { ROLES } from '../constants';

export class AuthService {
  /**
   * Sign JWT access token for authenticated user
   */
  static signToken(user: any): string {
    const tokenPayload = {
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

    return jwt.sign(tokenPayload, ENV.JWT_SECRET, {
      expiresIn: ENV.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
  }

  /**
   * Format clean user payload returned in auth responses
   */
  static formatUser(user: any) {
    return {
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
  }

  /**
   * Universal Login (Super Admin, Company Manager, Transporter Mobile App)
   * Accepts loginId, email, or 10-digit mobile number
   */
  static async login(rawLoginId: string, password: string) {
    const rawIdentifier = String(rawLoginId || '').trim();
    const normalizedId = rawIdentifier.toLowerCase();

    let user = await UserModel.findOne({
      $or: [{ loginId: normalizedId }, { email: normalizedId }],
    }).select('+passwordHash');

    // Sync from Company collection if not yet in UserModel
    if (!user) {
      const company = await CompanyModel.findOne({
        $or: [
          { email: { $regex: new RegExp(`^${rawIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
          { loginId: { $regex: new RegExp(`^${rawIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
        ],
      });

      if (company) {
        const expectedPass = company.password || 'Welcome@123';
        const passwordHash = await hashPassword(expectedPass);
        user = await UserModel.findOneAndUpdate(
          { loginId: (company.loginId || company.email).toLowerCase() },
          {
            $set: {
              loginId: (company.loginId || company.email).toLowerCase(),
              email: company.email.toLowerCase(),
              passwordHash,
              role: ROLES.COMPANY_ADMIN,
              tenantId: company.id,
              companyId: company.id,
              name: company.ownerName || company.name,
              mustChangePassword: false,
              status: company.status === 'Suspended' ? 'Suspended' : 'Active',
            },
          },
          { upsert: true, returnDocument: 'after' }
        ).select('+passwordHash');
      }
    }

    // Sync from Transporter collection (matches loginId, email, phone, or Unique Code)
    if (!user) {
      const escaped = rawIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const transporter = await TransporterModel.findOne({
        $or: [
          { loginId: { $regex: new RegExp(`^${escaped}$`, 'i') } },
          { email: { $regex: new RegExp(`^${escaped}$`, 'i') } },
          { phone: rawIdentifier },
          { code: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        ],
      });

      if (transporter) {
        const expectedPass = transporter.password || 'Password123';
        const passwordHash = await hashPassword(expectedPass);
        const targetLoginId = (transporter.loginId || transporter.phone || transporter.email).toLowerCase();
        user = await UserModel.findOneAndUpdate(
          { loginId: targetLoginId },
          {
            $set: {
              loginId: targetLoginId,
              email: (transporter.email || `${targetLoginId}@transporter.in`).toLowerCase(),
              passwordHash,
              role: ROLES.TRANSPORTER,
              tenantId: transporter.id,
              companyId: transporter.companyId,
              transporterId: transporter.id,
              name: transporter.name,
              mustChangePassword: Boolean(transporter.mustChangePassword),
              status: transporter.status === 'Suspended' ? 'Suspended' : 'Active',
            },
          },
          { upsert: true, returnDocument: 'after' }
        ).select('+passwordHash');
      }
    }

    if (!user) {
      const err: any = new Error('Invalid Login ID / Mobile / Email or Password.');
      err.statusCode = 401;
      throw err;
    }

    if (user.status === 'Suspended') {
      const err: any = new Error(
        `Your account has been suspended. Reason: ${user.suspensionReason || 'Operational policy violation'}. Please contact support.`
      );
      err.statusCode = 403;
      throw err;
    }

    let isMatch = await comparePassword(password, user.passwordHash);

    // Fallback check if password was updated on Company/Transporter document
    if (!isMatch && user.role === ROLES.COMPANY_ADMIN && user.companyId) {
      const comp = await CompanyModel.findOne({ id: user.companyId });
      if (comp && comp.password && comp.password === password) {
        user.passwordHash = await hashPassword(password);
        isMatch = true;
      }
    } else if (!isMatch && user.role === ROLES.TRANSPORTER && user.transporterId) {
      const trans = await TransporterModel.findOne({ id: user.transporterId });
      if (trans && trans.password && trans.password === password) {
        user.passwordHash = await hashPassword(password);
        isMatch = true;
      }
    }

    if (!isMatch) {
      const err: any = new Error('Invalid Login ID / Mobile / Email or Password.');
      err.statusCode = 401;
      throw err;
    }

    user.lastLogin = new Date();
    await user.save();

    const token = this.signToken(user);

    // For Transporter Mobile App, attach transporter profile directly
    let transporterProfile = undefined;
    if (user.role === ROLES.TRANSPORTER && user.transporterId) {
      transporterProfile = await TransporterModel.findOne({ id: user.transporterId }).lean();
    }

    return {
      token,
      user: this.formatUser(user),
      ...(transporterProfile ? { transporter: transporterProfile } : {}),
    };
  }

  /**
   * Company Self-Registration (SaaS Landing Page)
   */
  static async registerCompany(payload: {
    name: string;
    ownerName: string;
    gstin: string;
    email: string;
    phone: string;
    address: string;
    regFee?: number;
    erpStatus?: string;
    password?: string;
  }) {
    const existingCompany = await CompanyModel.findOne({
      $or: [{ gstin: payload.gstin.toUpperCase() }, { email: payload.email.toLowerCase() }],
    });

    if (existingCompany) {
      const err: any = new Error('A company with this GSTIN or Email is already registered.');
      err.statusCode = 409;
      throw err;
    }

    const companyId = `comp-${Date.now().toString().slice(-6)}`;
    const chosenPassword = payload.password && payload.password.length >= 6
      ? payload.password
      : generateRandomPassword('Comp@');
    const passwordHash = await hashPassword(chosenPassword);
    const emailLower = payload.email.toLowerCase().trim();

    const newCompany = await CompanyModel.create({
      id: companyId,
      name: payload.name.trim(),
      ownerName: payload.ownerName.trim(),
      gstin: payload.gstin.toUpperCase().trim(),
      regFee: payload.regFee || 25000,
      paymentStatus: 'Pending',
      transportersCount: 0,
      erpStatus: payload.erpStatus || 'None',
      status: 'Active',
      approvalStatus: 'approved',
      email: emailLower,
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      allowedTransporters: 50,
      loginId: emailLower,
      password: chosenPassword,
      isAccountCreated: true,
      createdAt: new Date().toISOString().split('T')[0],
    });

    await UserModel.create({
      loginId: emailLower,
      email: emailLower,
      passwordHash,
      role: ROLES.COMPANY_ADMIN,
      tenantId: companyId,
      companyId,
      name: payload.ownerName || payload.name,
      mustChangePassword: !payload.password,
      status: 'Active',
    });

    await createActivityLog({
      type: 'Company Onboarded',
      description: `New company '${payload.name}' registered with GSTIN ${payload.gstin.toUpperCase()}`,
      role: ROLES.COMPANY_ADMIN,
    });

    return {
      company: newCompany,
      credentials: {
        loginId: emailLower,
        tempPassword: chosenPassword,
      },
    };
  }

  /**
   * Transporter Mobile App Sign Up (Android Developer Endpoint)
   * Creates transporter account, generates Unique Code (TRN-2026-XXXX), and issues JWT immediately
   */
  static async registerTransporterMobile(payload: {
    transportName?: string;
    name?: string;
    ownerName?: string;
    contactPerson?: string;
    phone: string;
    gstin?: string;
    email?: string;
    address: string;
    pincode?: string;
    city?: string;
    state?: string;
    password: string;
  }) {
    const resolvedTransportName = (payload.transportName || payload.name || '').trim();
    const resolvedOwnerName = (payload.ownerName || payload.contactPerson || '').trim();
    const cleanPhone = payload.phone.replace(/\s+/g, '').trim();
    const existingTransporter = await TransporterModel.findOne({
      $or: [{ phone: cleanPhone }, { loginId: cleanPhone }],
    });

    if (existingTransporter) {
      const err: any = new Error('A transporter account with this mobile number already exists.');
      err.statusCode = 409;
      throw err;
    }

    const totalCount = await TransporterModel.countDocuments();
    const uniqueCode = `TRN-${new Date().getFullYear()}-${1001 + totalCount + Math.floor(Math.random() * 90)}`;
    const transporterId = `trans-${Date.now()}`;
    const email = (payload.email || `${cleanPhone}@transporter.prooftrack.in`).toLowerCase().trim();
    const passwordHash = await hashPassword(payload.password);

    const transporter = await TransporterModel.create({
      id: transporterId,
      name: resolvedTransportName,
      code: uniqueCode,
      gstin: (payload.gstin || '').toUpperCase().trim(),
      companyId: '',
      companyName: 'Independent Fleet',
      activeTrucks: 0,
      driversCount: 0,
      onTimeDelivery: 100,
      creditsRemaining: 10, // Welcome starter credits
      packageCreditsTotal: 10,
      packageCreditsUsed: 0,
      packageExpiry: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'Active',
      contactPerson: resolvedOwnerName,
      email,
      phone: cleanPhone,
      address: payload.address.trim(),
      city: payload.city || '',
      state: payload.state || '',
      pincode: payload.pincode || '',
      loginId: cleanPhone,
      password: payload.password,
      mustChangePassword: false,
      memberSince: new Date().toISOString().split('T')[0],
    });

    const user = await UserModel.create({
      loginId: cleanPhone,
      email,
      passwordHash,
      role: ROLES.TRANSPORTER,
      tenantId: transporterId,
      companyId: '',
      transporterId,
      name: transporter.name,
      mustChangePassword: false,
      status: 'Active',
    });

    await createActivityLog({
      type: 'Transporter Onboarded',
      description: `Transporter '${transporter.name}' self-registered via Mobile App (Unique ID: ${uniqueCode})`,
      role: ROLES.TRANSPORTER,
    });

    const token = this.signToken(user);

    return {
      token,
      uniqueId: uniqueCode,
      user: this.formatUser(user),
      transporter,
    };
  }

  /**
   * Change Password for Authenticated User
   */
  static async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await UserModel.findById(userId).select('+passwordHash');
    if (!user) {
      const err: any = new Error('User not found.');
      err.statusCode = 404;
      throw err;
    }

    const isMatch = await comparePassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      const err: any = new Error('Current password does not match.');
      err.statusCode = 400;
      throw err;
    }

    user.passwordHash = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    // Keep linked Transporter / Company document synced
    if (user.role === ROLES.TRANSPORTER && user.transporterId) {
      await TransporterModel.updateOne(
        { id: user.transporterId },
        { password: newPassword, mustChangePassword: false }
      );
    } else if (user.role === ROLES.COMPANY_ADMIN && user.companyId) {
      await CompanyModel.updateOne(
        { id: user.companyId },
        { password: newPassword }
      );
    }

    return true;
  }

  /**
   * Get Current User Profile
   */
  static async getMe(userId: string) {
    const user = await UserModel.findById(userId);
    if (!user) {
      const err: any = new Error('User not found.');
      err.statusCode = 404;
      throw err;
    }
    return this.formatUser(user);
  }
}
