import mongoose, { Document, Schema } from 'mongoose';
import { DRIVER_STATUSES } from '../constants';

export interface IDriver extends Document {
  id: string;
  name: string;
  phone: string;
  dlNumber: string;
  dlExpiry: string;
  experienceYears: number;
  assignedTruckReg?: string;
  status: typeof DRIVER_STATUSES[number];
  transporterId: string;
  transporterName: string;
  createdAt: Date;
  updatedAt: Date;
}

const driverSchema = new Schema<IDriver>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    dlNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    dlExpiry: { type: String, required: true },
    experienceYears: { type: Number, required: true, min: 0 },
    assignedTruckReg: { type: String, uppercase: true },
    status: { type: String, required: true, enum: DRIVER_STATUSES, default: 'Available', index: true },
    transporterId: { type: String, required: true, index: true },
    transporterName: { type: String, required: true },
  },
  { timestamps: true }
);

export const DriverModel =
  mongoose.models.Driver || mongoose.model<IDriver>('Driver', driverSchema);

