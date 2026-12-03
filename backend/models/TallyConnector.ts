import mongoose, { Document, Schema } from 'mongoose';

export interface ITallyLedgerItem {
  name: string;
  parent?: string;
  gstin?: string;
}

export interface ITallyConfig extends Document {
  companyId: string;
  tallyCompanyName: string;
  expenseLedgerName: string;
  gstLedgerName: string;
  voucherType: 'Purchase' | 'Journal';
  tallyPortUrl: string;
  autoSyncOnDelivery: boolean;
  connectorTokenHash: string;
  tokenPreview: string;
  tokenGeneratedAt?: Date;
  lastHeartbeatAt?: Date;
  lastConnectorHost?: string;
  lastConnectorVersion?: string;
  lastTallyReachable: boolean;
  lastTallyCompanyOpen?: string;
  syncedLedgers: ITallyLedgerItem[];
  lastLedgerPullAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const tallyLedgerItemSchema = new Schema<ITallyLedgerItem>(
  {
    name: { type: String, required: true, trim: true },
    parent: { type: String, default: '' },
    gstin: { type: String, default: '' },
  },
  { _id: false }
);

const tallyConfigSchema = new Schema<ITallyConfig>(
  {
    companyId: { type: String, required: true, unique: true, index: true },
    tallyCompanyName: { type: String, default: '', trim: true },
    expenseLedgerName: { type: String, default: 'Freight & Transport Charges A/c', trim: true },
    gstLedgerName: { type: String, default: 'Input IGST @ 5% (Transport RCM)', trim: true },
    voucherType: { type: String, enum: ['Purchase', 'Journal'], default: 'Purchase' },
    tallyPortUrl: { type: String, default: 'http://localhost:9000', trim: true },
    autoSyncOnDelivery: { type: Boolean, default: true },
    connectorTokenHash: { type: String, default: '', select: false, index: true },
    tokenPreview: { type: String, default: '' },
    tokenGeneratedAt: { type: Date },
    lastHeartbeatAt: { type: Date },
    lastConnectorHost: { type: String, default: '' },
    lastConnectorVersion: { type: String, default: '' },
    lastTallyReachable: { type: Boolean, default: false },
    lastTallyCompanyOpen: { type: String, default: '' },
    syncedLedgers: { type: [tallyLedgerItemSchema], default: [] },
    lastLedgerPullAt: { type: Date },
  },
  { timestamps: true }
);

export interface ITallySyncJob extends Document {
  id: string;
  companyId: string;
  shipmentId: string;
  lrNumber: string;
  status: 'Queued' | 'Processing' | 'Synced' | 'Failed';
  mastersXmlPayload: string;
  voucherXmlPayload: string;
  voucherType: 'Purchase' | 'Journal';
  tallyVoucherNo?: string;
  tallyResponseRaw?: string;
  errorMessage?: string;
  attempts: number;
  requestedBy: string;
  syncedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const tallySyncJobSchema = new Schema<ITallySyncJob>(
  {
    id: { type: String, required: true, unique: true, index: true },
    companyId: { type: String, required: true, index: true },
    shipmentId: { type: String, required: true, index: true },
    lrNumber: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['Queued', 'Processing', 'Synced', 'Failed'],
      default: 'Queued',
      index: true,
    },
    mastersXmlPayload: { type: String, required: true },
    voucherXmlPayload: { type: String, required: true },
    voucherType: { type: String, enum: ['Purchase', 'Journal'], default: 'Purchase' },
    tallyVoucherNo: { type: String, default: '' },
    tallyResponseRaw: { type: String, default: '' },
    errorMessage: { type: String, default: '' },
    attempts: { type: Number, default: 0 },
    requestedBy: { type: String, default: 'Company Manager' },
    syncedAt: { type: Date },
  },
  { timestamps: true }
);

tallySyncJobSchema.index({ companyId: 1, status: 1, createdAt: 1 });

export const TallyConfigModel =
  mongoose.models.TallyConfig || mongoose.model<ITallyConfig>('TallyConfig', tallyConfigSchema);

export const TallySyncJobModel =
  mongoose.models.TallySyncJob || mongoose.model<ITallySyncJob>('TallySyncJob', tallySyncJobSchema);
