import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { UserModel } from '../models/User';
import { CompanyModel } from '../models/Company';
import { TransporterModel } from '../models/Transporter';
import { CompanyConnectionModel } from '../models/CompanyConnection';
import { VehicleModel } from '../models/Vehicle';
import { DriverModel } from '../models/Driver';
import { ShipmentModel } from '../models/Shipment';
import { TicketModel } from '../models/Ticket';
import { BillingPackageModel } from '../models/BillingPackage';
import { PackagePurchaseModel } from '../models/PackagePurchase';
import { CreditLogModel } from '../models/CreditLedger';
import { NotificationModel } from '../models/Notification';
import { ActivityLogModel } from '../models/ActivityLog';
import { PlatformConfigModel } from '../models/PlatformConfig';
import { hashPassword } from '../utils/password';
import { ROLES } from '../constants';

let activeSeedPromise: Promise<void> | null = null;

export const isSeeding = (): boolean => Boolean(activeSeedPromise);

const runSeedInternal = async () => {
  await connectDB();
  console.log('🧹 Clearing existing collections for clean ProofTrack MongoDB seed...');

  const models = [
    UserModel,
    CompanyModel,
    TransporterModel,
    CompanyConnectionModel,
    VehicleModel,
    DriverModel,
    ShipmentModel,
    TicketModel,
    BillingPackageModel,
    PackagePurchaseModel,
    CreditLogModel,
    NotificationModel,
    ActivityLogModel,
    PlatformConfigModel,
  ];

  for (const model of models) {
    await model.deleteMany({});
  }

  // Ensure MongoDB unique indexes (id, lrNumber, loginId, etc.) are synced on clean collections
  await Promise.all(
    models.map((model) =>
      model.syncIndexes().catch((err: any) => {
        console.warn(`⚠️ Index sync warning for ${model.modelName}:`, err?.message || err);
      })
    )
  );

  console.log('🌱 Seeding Platform Config...');
  await PlatformConfigModel.create({
    key: 'global',
    registrationFee: 25000,
  });

  const [superAdminPasswordHash, companyPasswordHash, transporterPasswordHash] = await Promise.all([
    hashPassword('SuperAdmin@123'),
    hashPassword('Welcome@123'),
    hashPassword('Password123'),
  ]);

  // 1. SaaS Super Admin
  await UserModel.create({
    loginId: 'admin@prooftrack.in',
    email: 'admin@prooftrack.in',
    passwordHash: superAdminPasswordHash,
    role: ROLES.SUPER_ADMIN,
    name: 'Super Admin',
    mustChangePassword: false,
    status: 'Active',
  });

  // 2. Logistics Company
  const company = {
    id: 'comp-1',
    name: 'Apex Cargo & Freight Corp',
    ownerName: 'Rajesh Sharma',
    gstin: '23AAACA1234A1Z5',
    regFee: 25000,
    paymentStatus: 'Paid' as const,
    transportersCount: 1,
    erpStatus: 'SAP S/4HANA' as const,
    status: 'Active' as const,
    approvalStatus: 'approved' as const,
    email: 'operations@apexcargo.in',
    phone: '9826011223',
    address: 'Super Corridor, Sector 4, Indore, Madhya Pradesh 452010',
    createdAt: '2026-04-01',
    allowedTransporters: 50,
    loginId: 'operations@apexcargo.in',
    password: 'Welcome@123',
    isAccountCreated: true,
  };
  await CompanyModel.create(company);

  await UserModel.create({
    loginId: company.email,
    email: company.email,
    passwordHash: companyPasswordHash,
    role: ROLES.COMPANY_ADMIN,
    tenantId: company.id,
    companyId: company.id,
    name: company.ownerName,
    mustChangePassword: false,
    status: 'Active',
  });

  // 3. Transporter Partner (Shree Mahakal Roadlines — Unique ID TRN-2026-1001)
  const transporter = {
    id: 'trans-1',
    name: 'Shree Mahakal Roadlines',
    code: 'TRN-2026-1001',
    gstin: '23AABCS1429B1Z1',
    pan: 'AABCS1429B',
    companyId: 'comp-1',
    companyName: 'Apex Cargo & Freight Corp',
    activeTrucks: 2,
    driversCount: 2,
    onTimeDelivery: 98.4,
    creditsRemaining: 47,
    packageCreditsTotal: 50,
    packageCreditsUsed: 3,
    packageExpiry: '2028-12-31',
    status: 'Active' as const,
    contactPerson: 'Rameshwar Patel',
    alternatePhone: '9826099887',
    email: 'contact@mahakalroadlines.in',
    phone: '9826012345',
    address: 'Transport Nagar, Sector C, A.B. Road, Indore (M.P.)',
    pincode: '452001',
    loginId: '9826012345',
    password: 'Password123',
    mustChangePassword: false,
    memberSince: '2026-04-01',
  };
  await TransporterModel.create(transporter);

  await UserModel.create({
    loginId: transporter.loginId,
    email: transporter.email,
    passwordHash: transporterPasswordHash,
    role: ROLES.TRANSPORTER,
    tenantId: transporter.id,
    companyId: transporter.companyId,
    transporterId: transporter.id,
    name: transporter.name,
    mustChangePassword: false,
    status: 'Active',
  });

  // 4. Company Connection Request
  await CompanyConnectionModel.create({
    id: 'req-demo-1',
    companyId: 'comp-1',
    companyName: 'Apex Cargo & Freight Corp',
    companyPhone: '9826011223',
    companyAddress: 'Super Corridor, Sector 4, Indore (M.P.)',
    transporterUniqueId: 'TRN-2026-1001',
    transporterId: 'trans-1',
    transporterName: 'Shree Mahakal Roadlines',
    ownerName: 'Rameshwar Patel',
    phone: '9826012345',
    requestedAt: '17-11-26',
    status: 'Connected',
  });

  // 5. Billing Packages
  await BillingPackageModel.insertMany([
    {
      id: 'pkg-1',
      name: 'Starter Tier Package',
      price: 1999,
      credits: 50,
      validityDays: 30,
      dataRecoveryValidity: '1 Year Secure Cloud Data Retention',
      usageRules: '1 Credit per LR generated. Non-transferable. Auto-lock upon exhaustion.',
      features: ['SMS OTP Verification', 'E-Way Bill Auto-Sync', 'Standard Dispatch'],
      status: 'Active',
    },
    {
      id: 'pkg-2',
      name: 'Commercial Fleet Package',
      price: 6999,
      credits: 200,
      validityDays: 60,
      dataRecoveryValidity: '3 Years Cloud Data Archiving & GST Audit Retention',
      usageRules: '1 Credit per LR generated. Rollover unused credits on timely renewal.',
      features: ['SMS OTP Verification', 'E-Way Bill Auto-Sync', 'Priority Dispatch'],
      status: 'Active',
    },
    {
      id: 'pkg-3',
      name: 'Enterprise Logistics Bundle',
      price: 24999,
      credits: 1000,
      validityDays: 180,
      dataRecoveryValidity: '5 Years Enterprise Cloud Archiving & Lifetime Audit Compliance',
      usageRules: '1 Credit per LR generated. Unlimited team sub-users & API webhook sync.',
      features: ['SMS OTP Verification', 'E-Way Bill Auto-Sync', 'Dedicated Support', 'Custom Webhooks'],
      status: 'Active',
    },
  ]);

  // 6. Package Purchase & Credit Logs
  await PackagePurchaseModel.create({
    id: 'pur-1',
    transporterId: 'trans-1',
    transporterName: 'Shree Mahakal Roadlines',
    companyId: 'comp-1',
    companyName: 'Apex Cargo & Freight Corp',
    packageId: 'pkg-1',
    packageName: 'Starter Tier Package',
    amountPaid: 1999,
    creditsAllotted: 50,
    creditsConsumed: 3,
    balanceRemaining: 47,
    purchaseDate: '2026-04-01',
    expiryDate: '2028-12-31',
    status: 'Active',
  });

  await CreditLogModel.insertMany([
    {
      id: 'clog-1',
      transporterId: 'trans-1',
      lrNumber: 'LR-MP-2026-2006',
      date: '17-11-26',
      deducted: 1,
      refunded: 0,
      balanceAfter: 47,
      description: 'LR Generation for Indore → Mumbai',
    },
    {
      id: 'clog-2',
      transporterId: 'trans-1',
      lrNumber: 'LR-MP-2026-2005',
      date: '16-11-26',
      deducted: 1,
      refunded: 0,
      balanceAfter: 48,
      description: 'LR Generation for Indore → Pune',
    },
    {
      id: 'clog-3',
      transporterId: 'trans-1',
      lrNumber: 'LR-MP-2026-2004',
      date: '15-11-26',
      deducted: 1,
      refunded: 0,
      balanceAfter: 49,
      description: 'LR Generation for Indore → Ahmedabad',
    },
  ]);

  // 7. 2 Trucks & 2 Drivers
  await VehicleModel.insertMany([
    {
      id: 'veh-1',
      regNumber: 'MP-09-HH-4521',
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
      truckType: '32ft Multi-Axle',
      capacityMt: 18,
      fitnessExpiry: '2028-06-30',
      status: 'Available',
    },
    {
      id: 'veh-2',
      regNumber: 'MP-09-AB-7788',
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
      truckType: '20ft Container',
      capacityMt: 14,
      fitnessExpiry: '2028-11-15',
      status: 'Available',
    },
  ]);

  await DriverModel.insertMany([
    {
      id: 'drv-1',
      name: 'Rameshwar Yadav',
      phone: '9826144550',
      dlNumber: 'DL-MP09-2018-99881',
      experienceYears: 10,
      dlExpiry: '2029-08-15',
      status: 'Available',
      assignedTruckReg: 'MP-09-HH-4521',
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
    },
    {
      id: 'drv-2',
      name: 'Mahesh Parmar',
      phone: '9826543210',
      dlNumber: 'DL-MP09-2020-44512',
      experienceYears: 7,
      dlExpiry: '2030-03-20',
      status: 'Available',
      assignedTruckReg: 'MP-09-AB-7788',
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
    },
  ]);

  // 8. 1 Active Consignment + 2 Delivered Shipments (so Transport Tax Invoice works immediately)
  const [otpHash1, otpHash2, otpHash3] = await Promise.all([
    hashPassword('4829'),
    hashPassword('7192'),
    hashPassword('5514'),
  ]);

  await ShipmentModel.insertMany([
    {
      id: 'ship-1',
      lrNumber: 'LR-MP-2026-2006',
      lrSerialNo: '2006',
      lrDate: '17-11-26',
      origin: 'Indore',
      destination: 'Mumbai',
      originCity: 'Indore',
      destinationCity: 'Mumbai',
      consignorName: 'Apex Cargo & Freight Corp',
      consignorGstin: '23AAACA1234A1Z5',
      consigneeName: 'Reliance Smart Hub Mumbai',
      consigneePhone: '9820011223',
      ewayBill: 'EWB-2611-9001',
      cargoType: 'FMCG',
      weightMt: 15,
      packageCount: 250,
      packagesText: '250 Boxes',
      descriptionSaidToContain: 'FMCG Cartons',
      actualWeightText: '15 MT',
      chargedWeightText: '-',
      rateText: 'Fix',
      tbbText: 'To Be Billed',
      truckNo: '',
      invoiceNumber: '',
      operatorSignature: 'Rajesh',
      gstPaidBy: 'Consignee',
      freightAmount: 0,
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
      companyId: 'comp-1',
      companyName: 'Apex Cargo & Freight Corp',
      status: 'Allocated to Transporter',
      deliveryOtp: '4829',
      deliveryOtpHash: otpHash1,
      otpStatus: 'Pending',
      createdAt: '17-11-26',
      assignedVehicleId: '',
      assignedVehicleReg: '',
      assignedDriverId: '',
      assignedDriverName: '',
      hasOpenTicket: false,
      statusHistory: [
        { status: 'Allocated to Transporter', timestamp: '17-11-26 10:00 AM', updatedBy: 'Company Manager', role: 'company_manager' },
      ],
    },
    {
      id: 'ship-del-1',
      lrNumber: 'LR-MP-2026-2005',
      lrSerialNo: '2005',
      lrDate: '16-11-26',
      origin: 'Indore',
      destination: 'Pune',
      originCity: 'Indore',
      destinationCity: 'Pune',
      consignorName: 'Apex Cargo & Freight Corp',
      consignorGstin: '23AAACA1234A1Z5',
      consigneeName: 'Metro Cash & Carry Pune',
      consigneePhone: '9822011445',
      ewayBill: 'EWB-2611-8892',
      cargoType: 'Electronics',
      weightMt: 12,
      packageCount: 180,
      packagesText: '180 Cartons',
      descriptionSaidToContain: 'Consumer Appliances',
      actualWeightText: '12 MT',
      chargedWeightText: '12 MT',
      rateText: 'Fix',
      tbbText: 'To Pay',
      truckNo: 'MP-09-AB-7788',
      invoiceNumber: 'INV-8892',
      operatorSignature: 'Rajesh',
      gstPaidBy: 'Consignee',
      freightAmount: 38500,
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
      companyId: 'comp-1',
      companyName: 'Apex Cargo & Freight Corp',
      status: 'Delivered',
      deliveryOtp: '7192',
      deliveryOtpHash: otpHash2,
      otpStatus: 'Verified',
      createdAt: '16-11-26',
      assignedVehicleId: 'veh-2',
      assignedVehicleReg: 'MP-09-AB-7788',
      assignedDriverId: 'drv-2',
      assignedDriverName: 'Mahesh Parmar',
      hasOpenTicket: false,
      statusHistory: [
        { status: 'Allocated to Transporter', timestamp: '16-11-26 09:00 AM', updatedBy: 'Company Manager', role: 'company_manager' },
        { status: 'Truck & Driver Assigned', timestamp: '16-11-26 09:45 AM', updatedBy: 'Shree Mahakal Roadlines', role: 'transporter_partner' },
        { status: 'In Transit', timestamp: '16-11-26 11:00 AM', updatedBy: 'Shree Mahakal Roadlines', role: 'transporter_partner' },
        { status: 'Delivered', timestamp: '16-11-26 08:30 PM', updatedBy: 'Shree Mahakal Roadlines (OTP Verified)', role: 'transporter_partner' },
      ],
    },
    {
      id: 'ship-del-2',
      lrNumber: 'LR-MP-2026-2004',
      lrSerialNo: '2004',
      lrDate: '15-11-26',
      origin: 'Indore',
      destination: 'Ahmedabad',
      originCity: 'Indore',
      destinationCity: 'Ahmedabad',
      consignorName: 'Apex Cargo & Freight Corp',
      consignorGstin: '23AAACA1234A1Z5',
      consigneeName: 'Adani Wilmar Depot Ahmedabad',
      consigneePhone: '9825099331',
      ewayBill: 'EWB-2611-8841',
      cargoType: 'FMCG',
      weightMt: 18,
      packageCount: 320,
      packagesText: '320 Boxes',
      descriptionSaidToContain: 'Packaged Food Grade Units',
      actualWeightText: '18 MT',
      chargedWeightText: '18 MT',
      rateText: 'Fix',
      tbbText: 'Paid',
      truckNo: 'MP-09-HH-4521',
      invoiceNumber: 'INV-8841',
      operatorSignature: 'Rajesh',
      gstPaidBy: 'Consignor',
      freightAmount: 42000,
      transporterId: 'trans-1',
      transporterName: 'Shree Mahakal Roadlines',
      companyId: 'comp-1',
      companyName: 'Apex Cargo & Freight Corp',
      status: 'Delivered',
      deliveryOtp: '5514',
      deliveryOtpHash: otpHash3,
      otpStatus: 'Verified',
      createdAt: '15-11-26',
      assignedVehicleId: 'veh-1',
      assignedVehicleReg: 'MP-09-HH-4521',
      assignedDriverId: 'drv-1',
      assignedDriverName: 'Rameshwar Yadav',
      hasOpenTicket: false,
      statusHistory: [
        { status: 'Allocated to Transporter', timestamp: '15-11-26 08:30 AM', updatedBy: 'Company Manager', role: 'company_manager' },
        { status: 'Truck & Driver Assigned', timestamp: '15-11-26 09:15 AM', updatedBy: 'Shree Mahakal Roadlines', role: 'transporter_partner' },
        { status: 'In Transit', timestamp: '15-11-26 10:30 AM', updatedBy: 'Shree Mahakal Roadlines', role: 'transporter_partner' },
        { status: 'Delivered', timestamp: '15-11-26 07:45 PM', updatedBy: 'Shree Mahakal Roadlines (OTP Verified)', role: 'transporter_partner' },
      ],
    },
  ]);

  await ActivityLogModel.create({
    id: 'act-init-1',
    type: 'LR Generated',
    description: 'Generated LR-MP-2026-2006 (Indore → Mumbai) for Shree Mahakal Roadlines',
    timestamp: '17-11-26 10:00 AM',
    role: 'company_manager',
  });

  console.log('✅ ProofTrack MongoDB Atlas seeded cleanly!');
  console.log('   • Super Admin: admin@prooftrack.in / SuperAdmin@123');
  console.log('   • Company: operations@apexcargo.in / Welcome@123');
  console.log('   • Transporter: 9826012345 / Password123 (Unique ID: TRN-2026-1001)');
};

export const seedDatabase = async (closeAfter = true) => {
  if (!activeSeedPromise) {
    activeSeedPromise = runSeedInternal().finally(() => {
      activeSeedPromise = null;
    });
  }
  await activeSeedPromise;

  if (closeAfter) {
    await mongoose.disconnect();
    process.exit(0);
  }
};

if (process.argv[1]?.includes('seed.ts')) {
  seedDatabase(true).catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  });
}
