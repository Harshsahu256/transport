import mongoose, { Document, Schema } from 'mongoose';

export interface IPackagePurchase extends Document {
  id: string;
  transporterId: string;
  transporterName: string;
  companyId: string;
  companyName: string;
  packageId: string;
  packageName: string;
  amountPaid: number;
  creditsAllotted: number;
  creditsConsumed: number;
  balanceRemaining: number;
  purchaseDate: string;
  expiryDate: string;
  status: 'Active' | 'Expired';
}

const packagePurchaseSchema = new Schema<IPackagePurchase>(
  {
    id: { type: String, required: true, unique: true, index: true },
    transporterId: { type: String, required: true, index: true },
    transporterName: { type: String, required: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, required: true },
    packageId: { type: String, required: true },
    packageName: { type: String, required: true },
    amountPaid: { type: Number, required: true },
    creditsAllotted: { type: Number, required: true },
    creditsConsumed: { type: Number, default: 0 },
    balanceRemaining: { type: Number, required: true },
    purchaseDate: { type: String, required: true },
    expiryDate: { type: String, required: true },
    status: { type: String, enum: ['Active', 'Expired'], default: 'Active' },
  },
  { timestamps: true }
);

export const PackagePurchaseModel =
  mongoose.models.PackagePurchase || mongoose.model<IPackagePurchase>('PackagePurchase', packagePurchaseSchema);
