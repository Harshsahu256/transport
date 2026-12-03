import mongoose, { Document, Schema } from 'mongoose';

export interface ICompanyConnection extends Document {
  id: string;
  companyId: string;
  companyName: string;
  companyPhone: string;
  companyAddress: string;
  transporterUniqueId: string;
  transporterId?: string;
  transporterName: string;
  ownerName: string;
  phone: string;
  requestedAt: string;
  status: 'Pending' | 'Connected' | 'Rejected';
}

const companyConnectionSchema = new Schema<ICompanyConnection>(
  {
    id: { type: String, required: true, unique: true, index: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, required: true, trim: true },
    companyPhone: { type: String, default: '' },
    companyAddress: { type: String, default: '' },
    transporterUniqueId: { type: String, required: true, uppercase: true, trim: true, index: true },
    transporterId: { type: String, index: true },
    transporterName: { type: String, required: true, trim: true },
    ownerName: { type: String, default: '' },
    phone: { type: String, default: '' },
    requestedAt: { type: String, default: () => new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) },
    status: { type: String, enum: ['Pending', 'Connected', 'Rejected'], default: 'Pending', index: true },
  },
  { timestamps: true }
);

export const CompanyConnectionModel =
  mongoose.models.CompanyConnection ||
  mongoose.model<ICompanyConnection>('CompanyConnection', companyConnectionSchema);
