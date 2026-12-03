import mongoose, { Document, Schema } from 'mongoose';

export interface IPlatformConfig extends Document {
  key: string;
  registrationFee: number;
}

const platformConfigSchema = new Schema<IPlatformConfig>(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    registrationFee: { type: Number, required: true, default: 25000 },
  },
  { timestamps: true }
);

export const PlatformConfigModel =
  mongoose.models.PlatformConfig || mongoose.model<IPlatformConfig>('PlatformConfig', platformConfigSchema);
