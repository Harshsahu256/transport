import mongoose, { Document, Schema } from 'mongoose';

export interface IPaymentOrder extends Document {
  merchantOrderId: string;
  phonepeOrderId: string;
  gateway: 'PhonePe';
  env: 'SANDBOX' | 'PRODUCTION';
  type: 'company_registration' | 'package_purchase' | 'general';
  amount: number; // INR rupees
  amountPaise: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  fulfilled: boolean;
  packageId?: string;
  transporterId?: string;
  companyId?: string;
  phonepeTransactionId?: string;
  paymentMode?: string;
  redirectUrl?: string;
  notes: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentOrderSchema = new Schema<IPaymentOrder>(
  {
    merchantOrderId: { type: String, required: true, unique: true, index: true },
    phonepeOrderId: { type: String, default: '', index: true },
    gateway: { type: String, enum: ['PhonePe'], default: 'PhonePe' },
    env: { type: String, enum: ['SANDBOX', 'PRODUCTION'], default: 'SANDBOX' },
    type: {
      type: String,
      enum: ['company_registration', 'package_purchase', 'general'],
      default: 'general',
    },
    amount: { type: Number, required: true, min: 1 },
    amountPaise: { type: Number, required: true, min: 100 },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['PENDING', 'COMPLETED', 'FAILED'], default: 'PENDING', index: true },
    fulfilled: { type: Boolean, default: false, index: true },
    packageId: { type: String, default: '' },
    transporterId: { type: String, default: '' },
    companyId: { type: String, default: '' },
    phonepeTransactionId: { type: String, default: '' },
    paymentMode: { type: String, default: '' },
    redirectUrl: { type: String, default: '' },
    notes: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const PaymentOrderModel =
  mongoose.models.PaymentOrder || mongoose.model<IPaymentOrder>('PaymentOrder', paymentOrderSchema);
