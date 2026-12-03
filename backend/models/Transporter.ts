import mongoose, { Document, Schema } from 'mongoose';

export interface ITransporter extends Document {
  id: string;
  name: string;
  code?: string;
  gstin: string;
  pan?: string;
  companyId: string;
  companyName: string;
  activeTrucks: number;
  driversCount: number;
  onTimeDelivery: number;
  creditsRemaining: number;
  packageCreditsTotal?: number;
  packageCreditsUsed?: number;
  packageExpiry?: string;
  status: 'Active' | 'Suspended';
  contactPerson?: string;
  alternatePhone?: string;
  email: string;
  phone: string;
  address: string;
  city?: string;
  state?: string;
  pincode?: string;
  loginId?: string;
  password?: string;
  mustChangePassword?: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  memberSince?: string;
}

const transporterSchema = new Schema<ITransporter>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, uppercase: true, trim: true, index: true },
    gstin: { type: String, uppercase: true, trim: true, default: '' },
    pan: { type: String, uppercase: true, trim: true, default: '' },
    companyId: { type: String, default: '', index: true },
    companyName: { type: String, default: 'Independent Fleet' },
    activeTrucks: { type: Number, default: 0 },
    driversCount: { type: Number, default: 0 },
    onTimeDelivery: { type: Number, default: 100 },
    creditsRemaining: { type: Number, default: 0, min: 0 },
    packageCreditsTotal: { type: Number, default: 0 },
    packageCreditsUsed: { type: Number, default: 0 },
    packageExpiry: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active', index: true },
    contactPerson: { type: String, default: '' },
    alternatePhone: { type: String, default: '' },
    email: { type: String, trim: true, default: '' },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    loginId: { type: String, index: true },
    password: { type: String },
    mustChangePassword: { type: Boolean, default: false },
    suspensionReason: { type: String },
    suspendedAt: { type: String },
    memberSince: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  { timestamps: true }
);

export const TransporterModel = mongoose.models.Transporter || mongoose.model<ITransporter>('Transporter', transporterSchema);
