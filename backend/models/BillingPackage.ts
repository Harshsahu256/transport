import mongoose, { Document, Schema } from 'mongoose';

export interface IBillingPackage extends Document {
  id: string;
  name: string;
  price: number;
  credits: number;
  validityDays: number;
  dataRecoveryValidity?: string;
  usageRules?: string;
  features: string[];
  status: 'Active' | 'Inactive';
}

const billingPackageSchema = new Schema<IBillingPackage>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    credits: { type: Number, required: true, min: 1 },
    validityDays: { type: Number, required: true, min: 1 },
    dataRecoveryValidity: { type: String },
    usageRules: { type: String },
    features: [{ type: String }],
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true },
  },
  { timestamps: true }
);

export const BillingPackageModel =
  mongoose.models.BillingPackage || mongoose.model<IBillingPackage>('BillingPackage', billingPackageSchema);

