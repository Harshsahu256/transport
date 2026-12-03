import { Router, Request, Response } from 'express';
import { CompanyModel } from '../models/Company';
import { TransporterModel } from '../models/Transporter';
import { CompanyConnectionModel } from '../models/CompanyConnection';
import { BillingPackageModel } from '../models/BillingPackage';
import { PackagePurchaseModel } from '../models/PackagePurchase';
import { CreditLogModel } from '../models/CreditLedger';
import { NotificationModel } from '../models/Notification';
import { ShipmentModel } from '../models/Shipment';
import { VehicleModel } from '../models/Vehicle';
import { DriverModel } from '../models/Driver';
import { TicketModel } from '../models/Ticket';
import { ActivityLogModel } from '../models/ActivityLog';
import { PlatformConfigModel } from '../models/PlatformConfig';
import { UserModel } from '../models/User';
import { hashPassword } from '../utils/password';
import { ROLES } from '../constants';
import { seedDatabase, isSeeding } from '../scripts/seed';
import { registerSseClient } from '../utils/realtime';

const router = Router();

// GET /api/state/events - Real-time Server-Sent Events stream for instant UI sync across all panels
router.get('/events', (req: Request, res: Response) => {
  registerSseClient(req, res);
});

const cleanDoc = (doc: any) => {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj._id;
  delete obj.__v;
  return obj;
};

const cleanAndDedupe = (docs: any[]) => {
  const seen = new Set<string>();
  const result: any[] = [];
  for (const doc of docs) {
    const cleaned = cleanDoc(doc);
    if (!cleaned) continue;
    const key = cleaned.id ? String(cleaned.id) : '';
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    result.push(cleaned);
  }
  return result;
};

// GET /api/state - Load all live collections directly from MongoDB Atlas
router.get('/', async (_req: Request, res: Response) => {
  try {
    if (isSeeding()) {
      await seedDatabase(false);
    } else {
      const [userCount, packageCount] = await Promise.all([
        UserModel.countDocuments(),
        BillingPackageModel.countDocuments(),
      ]);
      if (userCount === 0 || packageCount === 0) {
        await seedDatabase(false);
      }
    }

    const [
      companies,
      transporters,
      connectionRequests,
      billingPackages,
      packagePurchases,
      creditLogs,
      notifications,
      shipments,
      vehicles,
      drivers,
      discrepancyTickets,
      activityLogs,
      platformConfig,
    ] = await Promise.all([
      CompanyModel.find().sort({ createdAt: -1 }).lean(),
      TransporterModel.find().sort({ createdAt: -1 }).lean(),
      CompanyConnectionModel.find().sort({ createdAt: -1 }).lean(),
      BillingPackageModel.find().sort({ price: 1 }).lean(),
      PackagePurchaseModel.find().sort({ createdAt: -1 }).lean(),
      CreditLogModel.find().sort({ createdAt: -1 }).lean(),
      NotificationModel.find().sort({ createdAt: -1 }).lean(),
      ShipmentModel.find().sort({ createdAt: -1 }).lean(),
      VehicleModel.find().sort({ createdAt: -1 }).lean(),
      DriverModel.find().sort({ createdAt: -1 }).lean(),
      TicketModel.find().sort({ createdAt: -1 }).lean(),
      ActivityLogModel.find().sort({ createdAt: -1 }).lean(),
      PlatformConfigModel.findOne({ key: 'global' }).lean(),
    ]);

    res.json({
      success: true,
      source: 'mongodb_atlas',
      data: {
        companies: cleanAndDedupe(companies),
        transporters: cleanAndDedupe(transporters),
        connectionRequests: cleanAndDedupe(connectionRequests),
        billingPackages: cleanAndDedupe(billingPackages),
        packagePurchases: cleanAndDedupe(packagePurchases),
        creditLogs: cleanAndDedupe(creditLogs),
        notifications: cleanAndDedupe(notifications),
        shipments: cleanAndDedupe(shipments),
        vehicles: cleanAndDedupe(vehicles),
        drivers: cleanAndDedupe(drivers),
        discrepancyTickets: cleanAndDedupe(discrepancyTickets),
        activityLogs: cleanAndDedupe(activityLogs),
        registrationFee: (platformConfig as any)?.registrationFee ?? 25000,
      },
    });
  } catch (error: any) {
    console.error('❌ Error fetching state from MongoDB:', error);
    res.status(500).json({
      success: false,
      message: error?.message || 'Failed to fetch state from MongoDB',
    });
  }
});

// POST /api/state/upsert - Persist any entity create/update directly to MongoDB Atlas
router.post('/upsert', async (req: Request, res: Response) => {
  try {
    const { collection, item, items } = req.body;
    const records = items ? (Array.isArray(items) ? items : [items]) : item ? [item] : [];

    const modelMap: Record<string, any> = {
      companies: CompanyModel,
      transporters: TransporterModel,
      connectionRequests: CompanyConnectionModel,
      billingPackages: BillingPackageModel,
      packagePurchases: PackagePurchaseModel,
      creditLogs: CreditLogModel,
      notifications: NotificationModel,
      shipments: ShipmentModel,
      vehicles: VehicleModel,
      drivers: DriverModel,
      discrepancyTickets: TicketModel,
      activityLogs: ActivityLogModel,
    };

    if (collection === 'platformConfig') {
      const fee = req.body.registrationFee ?? item?.registrationFee ?? 25000;
      const updated = await PlatformConfigModel.findOneAndUpdate(
        { key: 'global' },
        { $set: { registrationFee: fee } },
        { upsert: true, returnDocument: 'after' }
      );
      res.json({ success: true, data: cleanDoc(updated) });
      return;
    }

    const TargetModel = modelMap[collection];
    if (!TargetModel) {
      res.status(400).json({ success: false, message: `Unknown collection: ${collection}` });
      return;
    }

    const results = [];
    for (const rec of records) {
      if (!rec || !rec.id) continue;
      const payload = { ...rec };
      delete payload._id;
      delete payload.__v;

      if (collection === 'shipments' && payload.deliveryOtp) {
        payload.deliveryOtpHash = await hashPassword(String(payload.deliveryOtp));
      }

      const saved = await TargetModel.findOneAndUpdate(
        { id: payload.id },
        { $set: payload },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      results.push(cleanDoc(saved));

      // Sync User credentials in MongoDB Users collection when Company or Transporter is saved
      if (collection === 'companies' && (payload.loginId || payload.email)) {
        const loginId = (payload.loginId || payload.email).toLowerCase().trim();
        const email = (payload.email || payload.loginId).toLowerCase().trim();
        const plainPass = payload.password || 'Welcome@123';
        const passwordHash = await hashPassword(plainPass);
        await UserModel.findOneAndUpdate(
          { loginId },
          {
            $set: {
              loginId,
              email,
              passwordHash,
              role: ROLES.COMPANY_ADMIN,
              tenantId: payload.id,
              companyId: payload.id,
              name: payload.ownerName || payload.name,
              mustChangePassword: false,
              status: payload.status === 'Suspended' ? 'Suspended' : 'Active',
            },
          },
          { upsert: true, returnDocument: 'after' }
        );
      }

      if (collection === 'transporters' && (payload.loginId || payload.phone || payload.email)) {
        const loginId = (payload.loginId || payload.phone || payload.email).toLowerCase().trim();
        const email = (payload.email || `${loginId}@transporter.prooftrack.in`).toLowerCase().trim();
        const plainPass = payload.password || 'Password123';
        const passwordHash = await hashPassword(plainPass);
        await UserModel.findOneAndUpdate(
          { loginId },
          {
            $set: {
              loginId,
              email,
              passwordHash,
              role: ROLES.TRANSPORTER,
              tenantId: payload.id,
              companyId: payload.companyId || '',
              transporterId: payload.id,
              name: payload.name,
              mustChangePassword: Boolean(payload.mustChangePassword),
              status: payload.status === 'Suspended' ? 'Suspended' : 'Active',
            },
          },
          { upsert: true, returnDocument: 'after' }
        );
      }
    }

    res.json({ success: true, data: results });
  } catch (error: any) {
    console.error(`❌ Error upserting to MongoDB collection [${req.body?.collection}]:`, error);
    res.status(500).json({
      success: false,
      message: error?.message || 'Database upsert failed',
    });
  }
});

// POST /api/state/seed - Reset & seed MongoDB Atlas with clean baseline data
router.post('/seed', async (_req: Request, res: Response) => {
  try {
    await seedDatabase(false);
    res.json({ success: true, message: 'MongoDB Atlas seeded successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Seed failed' });
  }
});

export default router;
