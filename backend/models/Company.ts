import mongoose, { Document, Schema } from 'mongoose';
import { ERP_STATUSES } from '../constants';

export interface ICompany extends Document {
  id: string;
  name: string;
  ownerName?: string;
  gstin: string;
  regFee: number;
  paymentStatus: 'Paid' | 'Pending';
  transportersCount: number;
  erpStatus: typeof ERP_STATUSES[number];
  status: 'Active' | 'Suspended';
  approvalStatus: 'pending' | 'approved' | 'rejected';
  email: string;
  phone: string;
  address: string;
  allowedTransporters: number;
  suspensionReason?: string;
  suspendedAt?: string;
  loginId?: string;
  password?: string;
  submittedAt?: string;
  approvedAt?: string;
  rejectionReason?: string;
  rejectedAt?: string;
  isAccountCreated?: boolean;
  createdAt: string;
}

const companySchema = new Schema<ICompany>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    ownerName: { type: String, trim: true },
    gstin: { type: String, required: true, uppercase: true, trim: true },
    regFee: { type: Number, default: 25000 },
    paymentStatus: { type: String, enum: ['Paid', 'Pending'], default: 'Paid' },
    transportersCount: { type: Number, default: 0 },
    erpStatus: { type: String, enum: ERP_STATUSES, default: 'None' },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active', index: true },
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    email: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    allowedTransporters: { type: Number, default: 10 },
    suspensionReason: { type: String },
    suspendedAt: { type: String },
    loginId: { type: String },
    password: { type: String },
    submittedAt: { type: String },
    approvedAt: { type: String },
    rejectionReason: { type: String },
    rejectedAt: { type: String },
    isAccountCreated: { type: Boolean, default: true },
    createdAt: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  { timestamps: true }
);

export const CompanyModel = mongoose.models.Company || mongoose.model<ICompany>('Company', companySchema);
