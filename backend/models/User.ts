import mongoose, { Document, Schema } from 'mongoose';
import { ROLES, AppRole } from '../constants';

export interface IUser extends Document {
  loginId: string;
  email: string;
  passwordHash: string;
  role: AppRole;
  tenantId?: string; // Company ID or Transporter ID
  companyId?: string;
  transporterId?: string;
  name: string;
  mustChangePassword: boolean;
  status: 'Active' | 'Suspended';
  suspensionReason?: string;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    loginId: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: Object.values(ROLES) },
    tenantId: { type: String, index: true },
    companyId: { type: String, index: true },
    transporterId: { type: String, index: true },
    name: { type: String, required: true, trim: true },
    mustChangePassword: { type: Boolean, default: false },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active', index: true },
    suspensionReason: { type: String },
    lastLogin: { type: Date },
  },
  { timestamps: true }
);

export const UserModel =
  mongoose.models.User || mongoose.model<IUser>('User', userSchema);

