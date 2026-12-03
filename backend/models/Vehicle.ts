import mongoose, { Document, Schema } from 'mongoose';
import { VEHICLE_STATUSES, TRUCK_TYPES } from '../constants';

export interface IVehicle extends Document {
  id: string;
  regNumber: string; // e.g. MP-09-CD-9988
  truckType: typeof TRUCK_TYPES[number];
  capacityMt: number;
  fitnessExpiry: string;
  status: typeof VEHICLE_STATUSES[number];
  transporterId: string;
  transporterName: string;
  currentTripLr?: string;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleSchema = new Schema<IVehicle>(
  {
    id: { type: String, required: true, unique: true, index: true },
    regNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    truckType: { type: String, required: true, enum: TRUCK_TYPES },
    capacityMt: { type: Number, required: true, min: 0.1 },
    fitnessExpiry: { type: String, required: true },
    status: { type: String, required: true, enum: VEHICLE_STATUSES, default: 'Available', index: true },
    transporterId: { type: String, required: true, index: true },
    transporterName: { type: String, required: true },
    currentTripLr: { type: String },
  },
  { timestamps: true }
);

export const VehicleModel =
  mongoose.models.Vehicle || mongoose.model<IVehicle>('Vehicle', vehicleSchema);

