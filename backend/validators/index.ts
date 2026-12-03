import { z } from 'zod';
import {
  TRUCK_TYPES,
  SHIPMENT_STATUSES,
} from '../constants';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const PHONE_REGEX = /^(\+91[\-\s]?)?[6-9]\d{9}$/;
const VEHICLE_REG_REGEX = /^[A-Z]{2}[-\s]?[0-9]{2}[-\s]?[A-Z]{1,2}[-\s]?[0-9]{4}$/i;

// 1. Auth Schemas
export const loginSchema = z.object({
  loginId: z.string().min(3, 'Login ID, Mobile, or Email is required'),
  password: z.string().min(4, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

// 2. Company Self-Registration
export const registerCompanySchema = z.object({
  name: z.string().min(3, 'Company name must be at least 3 characters'),
  ownerName: z.string().min(2, 'Owner/Manager name is required'),
  gstin: z.string().regex(GSTIN_REGEX, 'Invalid GSTIN format (e.g. 23AAACA1234A1Z5)'),
  email: z.string().email('Valid company email is required'),
  phone: z.string().regex(PHONE_REGEX, 'Valid 10-digit mobile number required'),
  address: z.string().min(5, 'Full address is required'),
  regFee: z.number().default(25000),
  erpStatus: z.enum(['SAP S/4HANA', 'Tally Prime', 'Custom API', 'None', 'Connected']).default('None'),
  password: z.string().min(6).optional(),
});

// 3. Transporter Mobile App Sign Up (Android Developer API)
export const registerTransporterMobileSchema = z
  .object({
    transportName: z.string().min(2).optional(),
    name: z.string().min(2).optional(),
    ownerName: z.string().min(2).optional(),
    contactPerson: z.string().min(2).optional(),
    phone: z.string().regex(PHONE_REGEX, 'Valid 10-digit mobile number required'),
    gstin: z.string().optional().default(''),
    email: z.string().email().optional(),
    address: z.string().min(3, 'Address is required'),
    pincode: z.string().optional().default(''),
    city: z.string().optional().default(''),
    state: z.string().optional().default(''),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  })
  .refine((d) => Boolean((d.transportName || d.name || '').trim().length >= 2), {
    message: 'Transport business name is required',
    path: ['transportName'],
  })
  .refine((d) => Boolean((d.ownerName || d.contactPerson || '').trim().length >= 2), {
    message: 'Owner name is required',
    path: ['ownerName'],
  });

// 4. Transporter Onboarding (Company Panel)
export const addTransporterSchema = z.object({
  name: z.string().min(3, 'Transporter name is required'),
  code: z.string().optional(),
  gstin: z.string().optional().default(''),
  pan: z.string().regex(PAN_REGEX, 'Invalid PAN format').optional(),
  email: z.string().email('Valid email is required').optional(),
  phone: z.string().regex(PHONE_REGEX, 'Valid phone number is required'),
  address: z.string().optional().default(''),
  contactPerson: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  password: z.string().min(6).optional(),
});

export const suspendTransporterSchema = z.object({
  reason: z.string().min(3, 'Suspension reason is required'),
});

export const sendConnectionRequestSchema = z.object({
  transporterUniqueId: z.string().min(3, 'Transporter Unique ID is required (e.g. TRN-2026-1001)'),
});

export const respondConnectionSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

// 5. Fleet (Vehicle & Driver) Schemas
export const addVehicleSchema = z.object({
  regNumber: z.string().regex(VEHICLE_REG_REGEX, 'Valid vehicle number required (e.g. MP-09-HH-4521)'),
  truckType: z.enum(TRUCK_TYPES).or(z.string().min(2)),
  capacityMt: z.coerce.number().min(0.5, 'Capacity must be at least 0.5 MT'),
  fitnessExpiry: z.string().min(6, 'Valid fitness certificate expiry date required'),
});

export const addDriverSchema = z.object({
  name: z.string().min(2, 'Driver name is required'),
  phone: z.string().regex(PHONE_REGEX, 'Valid 10-digit mobile number required'),
  dlNumber: z.string().min(5, 'Valid Driving License number required'),
  dlExpiry: z.string().min(6, 'DL expiry date required'),
  experienceYears: z.coerce.number().min(0).default(1),
  assignedTruckReg: z.string().optional(),
});

// 6. Shipment & Fleet Assignment Schemas
export const createShipmentSchema = z.object({
  origin: z.string().min(2, 'Origin location required'),
  destination: z.string().min(2, 'Destination location required'),
  consignorName: z.string().min(2, 'Consignor name required').optional(),
  consignorGstin: z.string().optional().default(''),
  consigneeName: z.string().min(2, 'Consignee name required'),
  consigneePhone: z.string().optional().default(''),
  ewayBill: z.string().optional().default('—'),
  cargoType: z.string().default('FMCG'),
  weightMt: z.coerce.number().min(0.01, 'Weight must be greater than 0'),
  packageCount: z.coerce.number().default(1),
  packagesText: z.string().optional(),
  descriptionSaidToContain: z.string().optional(),
  tbbText: z.enum(['Paid', 'To Pay', 'To Be Billed']).optional().default('To Be Billed'),
  invoiceNumber: z.string().optional().default(''),
  freightAmount: z.coerce.number().min(0).default(0),
  transporterId: z.string().min(1, 'Transporter must be selected'),
  assignedVehicleId: z.string().optional(),
  assignedDriverId: z.string().optional(),
});

export const assignFleetSchema = z.object({
  vehicleId: z.string().min(1, 'Vehicle ID or Registration Number is required'),
  driverId: z.string().min(1, 'Driver ID or Name is required'),
});

export const updateShipmentStatusSchema = z.object({
  status: z.enum(SHIPMENT_STATUSES),
  podUrl: z.string().optional(),
  cancelReason: z.string().optional(),
});

export const verifyOtpSchema = z.object({
  otp: z.string().length(4, 'Delivery OTP must be exactly 4 digits'),
  podUrl: z.string().optional(),
});
