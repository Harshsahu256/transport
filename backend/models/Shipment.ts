import mongoose, { Document, Schema } from 'mongoose';
import { SHIPMENT_STATUSES, ShipmentStatusType } from '../constants';

export interface IStatusHistoryItem {
  status: ShipmentStatusType;
  timestamp: string;
  updatedBy: string;
  role: string;
}

export interface IShipment extends Document {
  id: string;
  lrNumber: string;
  lrSerialNo?: string;
  lrDate?: string;
  origin: string;
  destination: string;
  originCity?: string;
  destinationCity?: string;
  consignorName: string;
  consignorGstin?: string;
  consigneeName: string;
  consigneePhone?: string;
  ewayBill?: string;
  cargoType: string;
  weightMt: number;
  packageCount?: number;
  packagesText?: string;
  descriptionSaidToContain?: string;
  actualWeightText?: string;
  chargedWeightText?: string;
  rateText?: string;
  tbbText?: 'Paid' | 'To Pay' | 'To Be Billed' | string;
  truckNo?: string;
  invoiceNumber?: string;
  operatorSignature?: string;
  gstPaidBy?: string;
  freightAmount: number;
  transporterId: string;
  transporterName: string;
  companyId: string;
  companyName: string;
  status: ShipmentStatusType;
  statusHistory: IStatusHistoryItem[];
  deliveryOtp?: string;
  deliveryOtpHash?: string;
  deliveryOtpExpiresAt?: Date;
  otpStatus: 'Verified' | 'Pending';
  otpVerifiedAt?: string;
  otpRetries: number;
  isOtpLocked: boolean;
  hasOpenTicket: boolean;
  cancelReason?: string;
  assignedVehicleId?: string;
  assignedVehicleReg?: string;
  assignedDriverId?: string;
  assignedDriverName?: string;
  podUrl?: string;
  tallySynced?: boolean;
  tallySyncedAt?: string;
  tallyVoucherNo?: string;
  tallySyncStatus?: 'Pending' | 'Queued' | 'Processing' | 'Synced' | 'Failed';
  tallySyncError?: string;
  createdAt: string;
}

const statusHistoryItemSchema = new Schema<IStatusHistoryItem>(
  {
    status: { type: String, required: true },
    timestamp: { type: String, required: true },
    updatedBy: { type: String, required: true },
    role: { type: String, required: true },
  },
  { _id: false }
);

const shipmentSchema = new Schema<IShipment>(
  {
    id: { type: String, required: true, unique: true, index: true },
    lrNumber: { type: String, required: true, unique: true, index: true },
    lrSerialNo: { type: String, default: '' },
    lrDate: { type: String, default: '' },
    origin: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    originCity: { type: String, default: '' },
    destinationCity: { type: String, default: '' },
    consignorName: { type: String, required: true, trim: true },
    consignorGstin: { type: String, uppercase: true, trim: true, default: '' },
    consigneeName: { type: String, required: true, trim: true },
    consigneePhone: { type: String, trim: true, default: '' },
    ewayBill: { type: String, trim: true, default: '—' },
    cargoType: { type: String, default: 'FMCG' },
    weightMt: { type: Number, required: true, min: 0 },
    packageCount: { type: Number, default: 1 },
    packagesText: { type: String, default: '' },
    descriptionSaidToContain: { type: String, default: '' },
    actualWeightText: { type: String, default: '' },
    chargedWeightText: { type: String, default: '-' },
    rateText: { type: String, default: 'Fix' },
    tbbText: { type: String, default: 'To Be Billed' },
    truckNo: { type: String, uppercase: true, default: '' },
    invoiceNumber: { type: String, default: '' },
    operatorSignature: { type: String, default: '' },
    gstPaidBy: { type: String, default: 'Consignee' },
    freightAmount: { type: Number, default: 0, min: 0 },
    transporterId: { type: String, required: true, index: true },
    transporterName: { type: String, required: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, required: true },
    status: { type: String, required: true, enum: SHIPMENT_STATUSES, default: 'Allocated to Transporter', index: true },
    statusHistory: [statusHistoryItemSchema],
    deliveryOtp: { type: String, default: '1234' },
    deliveryOtpHash: { type: String, select: false },
    deliveryOtpExpiresAt: { type: Date },
    otpStatus: { type: String, enum: ['Verified', 'Pending'], default: 'Pending' },
    otpVerifiedAt: { type: String },
    otpRetries: { type: Number, default: 0 },
    isOtpLocked: { type: Boolean, default: false },
    hasOpenTicket: { type: Boolean, default: false },
    cancelReason: { type: String },
    assignedVehicleId: { type: String, default: '' },
    assignedVehicleReg: { type: String, uppercase: true, default: '' },
    assignedDriverId: { type: String, default: '' },
    assignedDriverName: { type: String, default: '' },
    podUrl: { type: String },
    tallySynced: { type: Boolean, default: false },
    tallySyncedAt: { type: String, default: '' },
    tallyVoucherNo: { type: String, default: '' },
    tallySyncStatus: {
      type: String,
      enum: ['Pending', 'Queued', 'Processing', 'Synced', 'Failed'],
      default: 'Pending',
    },
    tallySyncError: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  { timestamps: true }
);

export const ShipmentModel =
  mongoose.models.Shipment || mongoose.model<IShipment>('Shipment', shipmentSchema);
