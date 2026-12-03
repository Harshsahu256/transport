import { Router, Request, Response } from 'express';
import { TallyInwardVoucherModel } from '../models/TallyInwardVoucher';
import { ShipmentModel } from '../models/Shipment';
import { CompanyModel } from '../models/Company';
import { TransporterModel } from '../models/Transporter';
import { broadcastStateChange } from '../utils/realtime';

const router = Router();

// In-memory heartbeat store per companyId so the Web Panel shows real-time Connector Online/Offline status
const connectorHeartbeats: Record<
  string,
  {
    lastSeenAt: string;
    tallyCompanyName: string;
    tallyPort: string;
    connectorVersion: string;
    status: 'Online' | 'Offline';
  }
> = {};

const sanitizeText = (val: unknown, maxLen = 250): string =>
  String(val ?? '')
    .trim()
    .slice(0, maxLen);

/**
 * GET /api/tally/vouchers?companyId=comp-1
 * Returns all Inward Tally Sales Vouchers + Connector live heartbeat status
 */
router.get('/vouchers', async (req: Request, res: Response) => {
  try {
    const companyId = sanitizeText(req.query.companyId || 'comp-1', 64);

    const vouchers = await TallyInwardVoucherModel.find({ companyId })
      .sort({ createdAt: -1 })
      .lean();

    const hb = connectorHeartbeats[companyId];
    const isOnline =
      hb && Date.now() - new Date(hb.lastSeenAt).getTime() < 5 * 60 * 1000;

    res.json({
      success: true,
      data: {
        vouchers,
        connectorStatus: isOnline ? 'Online' : hb ? 'Idle' : 'Ready',
        lastHeartbeat: hb || null,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to fetch Tally vouchers.' });
  }
});

/**
 * DELETE /api/tally/vouchers?companyId=comp-1
 * Clears all Tally inward vouchers for clean testing
 */
router.delete('/vouchers', async (req: Request, res: Response) => {
  try {
    const companyId = sanitizeText(req.query.companyId || '', 64);
    const filter = companyId ? { companyId } : {};
    await TallyInwardVoucherModel.deleteMany(filter);
    broadcastStateChange('/api/tally/vouchers', 'DELETE');
    res.json({ success: true, message: 'All Tally bills cleared.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to clear Tally vouchers.' });
  }
});

/**
 * POST /api/tally/connector/heartbeat
 * Called automatically by the ProofTrack Tally Connector Agent running on the client's Windows PC
 */
router.post('/connector/heartbeat', async (req: Request, res: Response) => {
  const companyId = sanitizeText(req.body?.companyId || 'comp-1', 64);
  connectorHeartbeats[companyId] = {
    lastSeenAt: new Date().toISOString(),
    tallyCompanyName: sanitizeText(req.body?.tallyCompanyName || 'Testing Companay', 120),
    tallyPort: sanitizeText(req.body?.tallyPort || 'http://localhost:9000', 120),
    connectorVersion: 'v2.4.0',
    status: 'Online',
  };
  res.json({
    success: true,
    status: 'Online',
    timestamp: connectorHeartbeats[companyId].lastSeenAt,
  });
});

/**
 * POST /api/tally/inward-vouchers
 * Push or Import one or more Sales Vouchers from Tally Prime (via Connector Agent, Excel/CSV upload, or Live Pull)
 */
router.post('/inward-vouchers', async (req: Request, res: Response) => {
  try {
    const companyId = sanitizeText(req.body?.companyId || 'comp-1', 64);
    const company = await CompanyModel.findOne({ id: companyId }).lean();
    const companyName = (company as any)?.name || sanitizeText(req.body?.companyName || 'Apex Cargo & Freight Corp', 120);
    const rawList = Array.isArray(req.body?.vouchers)
      ? req.body.vouchers
      : req.body?.voucher
      ? [req.body.voucher]
      : [];

    if (rawList.length === 0) {
      res.status(400).json({ success: false, message: 'No Tally vouchers provided.' });
      return;
    }

    const savedList = [];
    const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    for (const item of rawList) {
      const voucherNo = sanitizeText(item.voucherNo || `${Math.floor(10 + Math.random() * 900)}`, 40);
      const partyLedgerName = sanitizeText(item.partyLedgerName || item.ledgerName || 'Abc Enterprise', 140);
      const itemName = sanitizeText(item.itemName || 'POTATO CHIPS', 140);
      const billedQuantity = Math.max(1, Number(item.billedQuantity) || 13);
      const itemRate = Math.max(0, Number(item.itemRate) || 110);
      const itemRatePer = sanitizeText(item.itemRatePer || 'BOX', 20).toUpperCase();
      const itemAmount = Math.max(0, Number(item.itemAmount) || billedQuantity * itemRate);
      const ledgerAmount = Math.max(0, Number(item.ledgerAmount) || itemAmount);
      const buyerAddress = sanitizeText(
        item.buyerAddress || 'Plot 14, MIDC Industrial Area, Mumbai',
        240
      );
      const buyerPincode = sanitizeText(item.buyerPincode || '400093', 16);
      const destinationCity = sanitizeText(
        item.destinationCity ||
          (buyerAddress.toLowerCase().includes('pune')
            ? 'Pune'
            : buyerAddress.toLowerCase().includes('ahmedabad')
            ? 'Ahmedabad'
            : buyerAddress.toLowerCase().includes('delhi')
            ? 'Delhi'
            : 'Mumbai'),
        60
      );

      const id = sanitizeText(
        item.id || `tally-vch-${companyId}-${voucherNo.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now().toString().slice(-4)}`,
        80
      );

      const doc = await TallyInwardVoucherModel.findOneAndUpdate(
        { id },
        {
          $set: {
            id,
            companyId,
            companyName,
            voucherNo,
            voucherType: sanitizeText(item.voucherType || 'Sales', 40),
            voucherDate: sanitizeText(item.voucherDate || '1-Apr-26', 40),
            partyLedgerName,
            salesLedgerName: sanitizeText(item.salesLedgerName || 'Sales Gst', 80),
            buyerAddress,
            buyerPincode,
            buyerGstin: sanitizeText(item.buyerGstin || '27AABCA1234F1Z5', 20).toUpperCase(),
            buyerPhone: sanitizeText(item.buyerPhone || '9820011223', 20),
            ledgerAmount,
            ledgerAmountDrCr: item.ledgerAmountDrCr === 'Cr' ? 'Cr' : 'Dr',
            itemName,
            billedQuantity,
            itemRate,
            itemRatePer,
            itemAmount,
            changeMode: sanitizeText(item.changeMode || 'Item Invoice', 40),
            originCity: sanitizeText(item.originCity || 'Indore', 60),
            destinationCity,
            ewayBill: sanitizeText(item.ewayBill || `EWB-2612-${Math.floor(1000 + Math.random() * 9000)}`, 40),
            weightMt: Math.max(0.5, Number(item.weightMt) || Number((billedQuantity * 0.15).toFixed(1)) || 2),
            freightAmount: Math.max(500, Number(item.freightAmount) || Math.round(itemAmount * 0.15) || 12500),
            narration: sanitizeText(
              item.narration || `${billedQuantity} ${itemRatePer} ${itemName} @ ₹${itemRate}/${itemRatePer}`,
              240
            ),
            source: item.source || 'Tally Connector Live',
            syncedAt: nowTime,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
      savedList.push(doc);
    }

    connectorHeartbeats[companyId] = {
      lastSeenAt: new Date().toISOString(),
      tallyCompanyName: sanitizeText(req.body?.tallyCompanyName || 'Testing Companay', 120),
      tallyPort: 'http://localhost:9000',
      connectorVersion: 'v2.4.0',
      status: 'Online',
    };

    broadcastStateChange('/api/tally/inward-vouchers', 'POST');

    res.status(201).json({
      success: true,
      message: `${savedList.length} Tally Prime Sales Voucher(s) synced into ProofTrack.`,
      data: savedList,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to save Tally inward vouchers.' });
  }
});

/**
 * POST /api/tally/inward-vouchers/mark-lr-created
 * Marks one or more Tally Inward Vouchers as converted to an active ProofTrack LR
 */
router.post('/inward-vouchers/mark-lr-created', async (req: Request, res: Response) => {
  try {
    const updates: Array<{
      voucherId: string;
      lrNumber: string;
      shipmentId?: string;
      transporterId?: string;
      transporterName?: string;
    }> = Array.isArray(req.body?.updates) ? req.body.updates : [];

    for (const u of updates) {
      if (!u.voucherId) continue;
      await TallyInwardVoucherModel.updateOne(
        { id: u.voucherId },
        {
          $set: {
            lrCreated: true,
            lrNumber: sanitizeText(u.lrNumber, 50),
            shipmentId: sanitizeText(u.shipmentId, 60),
            transporterId: sanitizeText(u.transporterId, 60),
            transporterName: sanitizeText(u.transporterName, 120),
          },
        }
      );
    }

    broadcastStateChange('/api/tally/inward-vouchers/mark-lr-created', 'POST');
    res.json({ success: true, updatedCount: updates.length });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to update Tally voucher LR status.' });
  }
});

/**
 * GET /api/tally/connector/pending-outward?companyId=comp-1
 * Used by the ProofTrack Tally Connector Agent on Client PC to fetch Delivered LRs waiting to be pushed into Tally Prime
 */
router.get('/connector/pending-outward', async (req: Request, res: Response) => {
  try {
    const companyId = sanitizeText(req.query.companyId || 'comp-1', 64);
    const pendingShipments = await ShipmentModel.find({
      companyId,
      status: 'Delivered',
      $or: [{ tallySynced: { $ne: true } }, { tallySyncStatus: 'Queued' }],
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: pendingShipments.length,
      data: pendingShipments,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to fetch pending outward LRs.' });
  }
});

/**
 * POST /api/tally/connector/ack-outward
 * Called by Tally Connector Agent (or Web Panel) after pushing Delivered LRs into Tally Prime
 */
router.post('/connector/ack-outward', async (req: Request, res: Response) => {
  try {
    const shipmentIds: string[] = Array.isArray(req.body?.shipmentIds) ? req.body.shipmentIds : [];
    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    for (const id of shipmentIds) {
      const shp = await ShipmentModel.findOne({ id });
      if (!shp) continue;
      const vchNo = shp.tallyVoucherNo || `TALLY-${shp.lrNumber.split('-').pop() || '101'}`;
      shp.tallySynced = true;
      shp.tallySyncedAt = nowStr;
      shp.tallyVoucherNo = vchNo;
      shp.tallySyncStatus = 'Synced';
      await shp.save();
    }

    broadcastStateChange('/api/tally/connector/ack-outward', 'POST');
    res.json({
      success: true,
      message: `${shipmentIds.length} Delivered LR(s) marked as synced with Tally Prime.`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to acknowledge Tally sync.' });
  }
});

export default router;
