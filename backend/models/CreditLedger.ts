import mongoose, { Document, Schema } from 'mongoose';

export interface ICreditLog extends Document {
  id: string;
  transporterId: string;
  transporterName?: string;
  lrNumber?: string;
  packagePurchaseId?: string;
  type: 'Purchase' | 'Deduction' | 'Refund' | 'Adjustment';
  deducted: number;
  refunded: number;
  balanceAfter: number;
  description: string;
  date: string;
}

const creditLogSchema = new Schema<ICreditLog>(
  {
    id: { type: String, required: true, unique: true, index: true },
    transporterId: { type: String, required: true, index: true },
    transporterName: { type: String },
    lrNumber: { type: String },
    packagePurchaseId: { type: String },
    type: { type: String, enum: ['Purchase', 'Deduction', 'Refund', 'Adjustment'], default: 'Deduction' },
    deducted: { type: Number, default: 0 },
    refunded: { type: Number, default: 0 },
    balanceAfter: { type: Number, required: true },
    description: { type: String, required: true },
    date: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  { timestamps: true }
);

export const CreditLogModel =
  mongoose.models.CreditLog || mongoose.model<ICreditLog>('CreditLog', creditLogSchema);

