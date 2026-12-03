import mongoose, { Document, Schema } from 'mongoose';

/**
 * TallyInwardVoucher — Stores Sales Vouchers / Invoices fetched from Tally Prime
 * (via Tally Prime Connector Port 9000 OR Tally Prime Excel/XML Import)
 * Exact fields mapped from User's Tally Prime screenshots (Image 1, 2, 3):
 * - Party A/c name / Ledger Name (e.g. "Abc Enterprise")
 * - Sales ledger (e.g. "Sales Gst")
 * - Buyer/Supplier - Address & Buyer/Supplier - Pincode
 * - Ledger Amount & Ledger Amount Dr/Cr
 * - Item Name (e.g. "POTATO CHIPS")
 * - Billed Quantity (e.g. 13) & Item Rate per (e.g. "BOX") -> "13 BOX"
 * - Item Rate (e.g. 110.00) & Item Amount (e.g. 1430.00)
 * - Change Mode (e.g. "Item Invoice")
 */
export interface ITallyInwardVoucher extends Document {
  id: string;
  companyId: string;
  companyName: string;
  voucherNo: string; // e.g. "1" or "SALES-2026-001"
  voucherType: string; // e.g. "Sales"
  voucherDate: string; // e.g. "1-Apr-26" or "2026-12-01"
  partyLedgerName: string; // e.g. "Abc Enterprise"
  salesLedgerName: string; // e.g. "Sales Gst"
  buyerAddress: string; // Column D: Buyer/Supplier - Address
  buyerPincode: string; // Column E: Buyer/Supplier - Pincode
  buyerGstin?: string;
  buyerPhone?: string;
  ledgerAmount: number; // Column G: Ledger Amount
  ledgerAmountDrCr: 'Dr' | 'Cr'; // Column H: Ledger Amount Dr/Cr
  itemName: string; // Column I: Item Name (e.g. "POTATO CHIPS")
  billedQuantity: number; // Column J: Billed Quantity (e.g. 13)
  itemRate: number; // Column K: Item Rate (e.g. 110.00)
  itemRatePer: string; // Column L: Item Rate per (e.g. "BOX")
  itemAmount: number; // Column M: Item Amount (e.g. 1430.00)
  changeMode: string; // Column N: Change Mode (e.g. "Item Invoice")
  originCity: string;
  destinationCity: string;
  ewayBill?: string;
  weightMt: number;
  freightAmount: number;
  narration?: string;
  source: 'Tally Connector Live' | 'Tally Excel Import' | 'Tally XML Import';
  lrCreated: boolean;
  lrNumber?: string;
  shipmentId?: string;
  transporterId?: string;
  transporterName?: string;
  syncedAt: string;
}

const tallyInwardVoucherSchema = new Schema<ITallyInwardVoucher>(
  {
    id: { type: String, required: true, unique: true, index: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, required: true },
    voucherNo: { type: String, required: true },
    voucherType: { type: String, default: 'Sales' },
    voucherDate: { type: String, default: '1-Apr-26' },
    partyLedgerName: { type: String, required: true, trim: true },
    salesLedgerName: { type: String, default: 'Sales Gst' },
    buyerAddress: { type: String, default: '' },
    buyerPincode: { type: String, default: '' },
    buyerGstin: { type: String, default: '' },
    buyerPhone: { type: String, default: '' },
    ledgerAmount: { type: Number, default: 0 },
    ledgerAmountDrCr: { type: String, enum: ['Dr', 'Cr'], default: 'Dr' },
    itemName: { type: String, required: true },
    billedQuantity: { type: Number, default: 1 },
    itemRate: { type: Number, default: 0 },
    itemRatePer: { type: String, default: 'BOX' },
    itemAmount: { type: Number, default: 0 },
    changeMode: { type: String, default: 'Item Invoice' },
    originCity: { type: String, default: 'Indore' },
    destinationCity: { type: String, default: 'Mumbai' },
    ewayBill: { type: String, default: '' },
    weightMt: { type: Number, default: 1 },
    freightAmount: { type: Number, default: 0 },
    narration: { type: String, default: '' },
    source: {
      type: String,
      enum: ['Tally Connector Live', 'Tally Excel Import', 'Tally XML Import'],
      default: 'Tally Connector Live',
    },
    lrCreated: { type: Boolean, default: false, index: true },
    lrNumber: { type: String, default: '' },
    shipmentId: { type: String, default: '' },
    transporterId: { type: String, default: '' },
    transporterName: { type: String, default: '' },
    syncedAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const TallyInwardVoucherModel =
  mongoose.models.TallyInwardVoucher ||
  mongoose.model<ITallyInwardVoucher>('TallyInwardVoucher', tallyInwardVoucherSchema);
