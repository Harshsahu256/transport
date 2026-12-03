/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'super_admin' | 'company_manager' | 'transporter_partner';

export type ERPStatus = 'Connected' | 'Ready' | 'None' | 'Pending Sync' | 'Synced';

export interface LogisticsCompany {
  id: string;
  name: string;
  ownerName?: string;
  gstin: string;
  regFee: number;
  paymentStatus?: 'Paid' | 'Pending' | 'Failed';
  transportersCount: number;
  erpStatus: 'SAP S/4HANA' | 'Tally Prime' | 'Custom API' | 'None' | 'Connected';
  status: 'Active' | 'Suspended';
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  email: string;
  phone: string;
  address: string;
  createdAt: string;
  allowedTransporters: number;
  suspensionReason?: string;
  suspendedAt?: string;
  loginId?: string;
  password?: string;
  submittedAt?: string;
  approvedAt?: string;
  rejectionReason?: string;
  rejectedAt?: string;
  isAccountCreated?: boolean;
}

export interface TransporterPartner {
  id: string;
  name: string;
  code?: string;
  gstin: string;
  pan?: string;
  companyId: string;
  companyName: string;
  activeTrucks: number;
  driversCount?: number;
  onTimeDelivery: number; // e.g. 96.8
  creditsRemaining: number;
  packageCreditsTotal?: number;
  packageCreditsUsed?: number;
  packageExpiry?: string;
  status: 'Active' | 'Suspended';
  contactPerson?: string;
  alternatePhone?: string;
  email: string;
  phone: string;
  address: string;
  city?: string;
  state?: string;
  pincode?: string;
  loginId?: string;
  password?: string;
  mustChangePassword?: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  memberSince?: string;
}

export interface BillingPackage {
  id: string;
  name: string;
  price: number;
  credits: number; // e.g. 50, 200, 1000 LR bills
  validityDays: number;
  dataRecoveryValidity?: string;
  usageRules?: string;
  features: string[];
  status: 'Active' | 'Inactive';
}

export interface PackagePurchase {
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

export interface CreditLog {
  id: string;
  transporterId: string;
  lrNumber: string;
  date: string;
  deducted: number;
  refunded: number;
  balanceAfter: number;
  description: string;
}

export interface NotificationItem {
  id: string;
  transporterId?: string;
  companyId?: string;
  title: string;
  message: string;
  type: 'shipment' | 'fleet' | 'delivery' | 'complaint' | 'package' | 'credit' | 'alert';
  timestamp: string;
  isRead: boolean;
}

export type ShipmentStatus = 
  | 'Created' 
  | 'Allocated' 
  | 'Allocated to Transporter' 
  | 'Picked Up' 
  | 'In Transit' 
  | 'Out for Delivery' 
  | 'Delivered' 
  | 'Cancelled';

export interface StatusHistoryItem {
  status: ShipmentStatus;
  timestamp: string;
  updatedBy: string;
  role: UserRole;
}

export interface TransportReceipt {
  receiptNumber: string;
  lrNumber: string;
  date: string;
  transporterName: string;
  transporterGstin: string;
  transporterAddress: string;
  transporterPhone: string;
  fromCity: string;
  toCity: string;
  truckNumber: string;
  driverName: string;
  consignorNameAndAddress: string;
  consignorGstin: string;
  consigneeNameAndAddress: string;
  consigneePhone: string;
  packagesCount: number | string;
  description: string;
  actualWeightMt: number | string;
  chargedWeightMt: number | string;
  rate: string;
  billingType: 'To Be Billed' | 'Paid' | 'To Pay';
  goodsValueRs: string;
  freightRs: number;
  hammaliRs: number;
  surchargeRs: number;
  stChargeRs: number;
  riskChargeRs: number;
  taxRs: number;
  totalRs: number;
  doNumber: string;
  challanNumber: string;
  invoiceNumber: string;
  stateSalesTaxNo: string;
  billNumber: string;
  billDate: string;
  gstPaidBy: 'Consignee' | 'Consignor' | 'Transporter';
  operatorSignature: string;
  createdAt: string;
}

export interface Shipment {
  id: string;
  lrNumber: string; // e.g. LR-MP-2026-0412
  origin: string; // e.g. Indore
  destination: string; // e.g. Mumbai
  originCity?: string;
  destinationCity?: string;
  consignorName: string;
  consignorGstin: string;
  consigneeName: string;
  consigneePhone: string;
  ewayBill: string; // e.g. 2314 9876 5432
  cargoType: 'FMCG' | 'Machinery' | 'Textile' | 'Auto Parts' | 'Pharma' | 'Chemicals' | 'Steel & Metals' | 'Textiles';
  weightMt: number; // Metric Tons
  packageCount?: number;
  freightAmount: number; // in INR
  transporterId: string;
  transporterName: string;
  companyId: string;
  companyName: string;
  status: ShipmentStatus;
  statusHistory?: StatusHistoryItem[];
  deliveryOtp: string; // 4-digit
  otpStatus?: 'Verified' | 'Pending';
  otpVerifiedAt?: string;
  hasOpenTicket?: boolean;
  cancelReason?: string;
  createdAt: string;
  assignedVehicleId?: string;
  assignedVehicleReg?: string;
  assignedDriverId?: string;
  assignedDriverName?: string;
  podUrl?: string;
  otpRetries?: number;
  isOtpLocked?: boolean;
  receipt?: TransportReceipt;
  tallySynced?: boolean;
  tallySyncedAt?: string;
  tallyVoucherNo?: string;
  tallySyncStatus?: 'Pending' | 'Queued' | 'Processing' | 'Synced' | 'Failed';
  tallySyncError?: string;
  // Physical LR Consignment Note fields (matching PrabhuMaruti Trans LR format)
  lrSerialNo?: string;
  lrDate?: string;
  truckNo?: string;
  packagesText?: string;
  descriptionSaidToContain?: string;
  actualWeightText?: string;
  chargedWeightText?: string;
  rateText?: string;
  tbbText?: string;
  goodsValueRs?: string;
  hammaliRs?: number;
  surChargeRs?: number;
  stChargeRs?: number;
  riskChargeRs?: number;
  taxRs?: number;
  doNumber?: string;
  challanNumber?: string;
  invoiceNumber?: string;
  stateSalesTaxNo?: string;
  stateSalesTaxDate?: string;
  billNumber?: string;
  billDate?: string;
  gstPaidBy?: 'Consignee' | 'Consignor' | 'Transporter';
  operatorSignature?: string;
}

export interface Vehicle {
  id: string;
  regNumber: string; // e.g. MP-09-CD-9988
  truckType: '32ft Multi-Axle' | '20ft Container' | 'Open Trailer' | 'Light Commercial' | '24ft Taurus';
  capacityMt: number;
  fitnessExpiry: string;
  status: 'Available' | 'On Trip' | 'Maintenance' | 'Inactive' | 'Deactivated';
  transporterId: string;
  transporterName: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  dlNumber: string;
  dlExpiry: string;
  experienceYears: number;
  assignedTruckReg?: string;
  status: 'Available' | 'On Trip' | 'Off Duty' | 'Inactive' | 'Deactivated';
  transporterId: string;
  transporterName: string;
}

export interface TicketRemark {
  text: string;
  timestamp: string;
  author: string;
}

export interface TicketAttachment {
  id?: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export interface TicketTimelineItem {
  id?: string;
  action: 'Created' | 'Investigation Started' | 'Remark Added' | 'Evidence Uploaded' | 'Escalated to Company' | 'Resolved' | 'Closed';
  text: string;
  timestamp: string;
  updatedBy: string;
  role: UserRole;
}

export interface DiscrepancyTicket {
  id: string;
  ticketNumber: string; // TKT-2026-1001
  lrNumber: string;
  category: 'Missing Item' | 'Damaged Goods' | 'Quantity Discrepancy' | 'Other';
  remarks: string;
  photoUrl?: string;
  attachments?: (string | TicketAttachment)[];
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Investigation' | 'Escalated to Company' | 'Resolved' | 'Closed';
  companyId: string;
  companyName: string;
  transporterId: string;
  transporterName: string;
  createdAt: string;
  raisedBy?: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  escalatedAt?: string;
  escalationReason?: string;
  remarksHistory?: TicketRemark[];
  timeline?: TicketTimelineItem[];
}

export interface ActivityLog {
  id: string;
  type: 'Company Onboarded' | 'Package Created' | 'Credit Purchased' | 'LR Generated' | 'Ticket Resolved' | 'Transporter Onboarded' | 'Shipment Updated' | 'Transporter Suspended' | 'Ticket Created' | 'Ticket Escalated' | 'Ticket Remark';
  description: string;
  timestamp: string;
  role: UserRole;
  amount?: number;
}

export interface TallyInwardVoucher {
  id: string;
  companyId: string;
  companyName: string;
  voucherNo: string;
  voucherType: string;
  voucherDate: string;
  partyLedgerName: string; // e.g. "Abc Enterprise"
  salesLedgerName: string; // e.g. "Sales Gst"
  buyerAddress: string; // Buyer/Supplier - Address
  buyerPincode: string; // Buyer/Supplier - Pincode
  buyerGstin?: string;
  buyerPhone?: string;
  ledgerAmount: number; // Ledger Amount
  ledgerAmountDrCr: 'Dr' | 'Cr'; // Ledger Amount Dr/Cr
  itemName: string; // Item Name (e.g. "POTATO CHIPS")
  billedQuantity: number; // Billed Quantity (e.g. 13)
  itemRate: number; // Item Rate (e.g. 110.00)
  itemRatePer: string; // Item Rate per (e.g. "BOX")
  itemAmount: number; // Item Amount (e.g. 1430.00)
  changeMode: string; // Change Mode (e.g. "Item Invoice")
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

