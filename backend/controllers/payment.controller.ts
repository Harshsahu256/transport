import { Request, Response } from 'express';
import { PaymentService } from '../services/payment.service';
import { BillingPackageModel } from '../models/BillingPackage';
import { CompanyModel } from '../models/Company';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { ENV } from '../config/env';

/**
 * Resolve public base URL dynamically so PhonePe redirectUrl works cleanly in dev, preview, and production
 */
const SAFE_HOST_REGEX = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;

const resolveBaseUrl = (req: Request): string => {
  const host = (req.get('host') || '').trim();
  if (host && SAFE_HOST_REGEX.test(host)) {
    const rawProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim().toLowerCase() || req.protocol;
    const proto = rawProto === 'https' ? 'https' : 'http';
    return `${proto}://${host}`.replace(/\/$/, '');
  }
  return ENV.FRONTEND_URL;
};

export class PaymentController {
  /**
   * POST /api/payments/create-order
   * Create PhonePe V2 Standard Checkout Order (returns redirectUrl for PayPage IFRAME or Redirect)
   */
  static async createOrder(req: Request, res: Response): Promise<void> {
    try {
      const { type, packageId, companyId, transporterId, amount: rawAmount, message, notes: customNotes } = req.body;

      const orderType: 'company_registration' | 'package_purchase' | 'general' =
        type === 'company_registration'
          ? 'company_registration'
          : type === 'package_purchase'
          ? 'package_purchase'
          : 'general';

      let amount = Number(rawAmount) || 0;
      let resolvedPackageId = typeof packageId === 'string' ? packageId : '';
      let resolvedTransporterId =
        typeof transporterId === 'string' && transporterId
          ? transporterId
          : req.user?.transporterId || '';
      let resolvedCompanyId =
        typeof companyId === 'string' && companyId
          ? companyId
          : req.user?.companyId || '';

      const notes: Record<string, string> = { ...(customNotes && typeof customNotes === 'object' ? customNotes : {}) };
      notes.type = orderType;

      if (orderType === 'package_purchase') {
        if (!resolvedPackageId) {
          sendError(res, 'packageId is required for package purchase.', 400);
          return;
        }
        const pkg = await BillingPackageModel.findOne({ id: resolvedPackageId });
        if (!pkg) {
          sendError(res, 'Selected billing package not found.', 404);
          return;
        }
        amount = pkg.price;
        notes.packageId = pkg.id;
        notes.packageName = pkg.name;
        notes.credits = String(pkg.credits);
        if (!resolvedTransporterId && notes.transporterId) {
          resolvedTransporterId = notes.transporterId;
        }
        notes.transporterId = resolvedTransporterId;
      } else if (orderType === 'company_registration') {
        let serverRegFee = 25000;
        if (resolvedCompanyId) {
          const company = await CompanyModel.findOne({ id: resolvedCompanyId });
          if (company && company.regFee && company.regFee > 0) {
            serverRegFee = company.regFee;
          }
          notes.companyId = resolvedCompanyId;
        }
        amount = serverRegFee;
      }

      if (!amount || amount <= 0) {
        sendError(res, 'Valid payment amount is required.', 400);
        return;
      }

      const order = await PaymentService.createCheckoutOrder({
        amount,
        type: orderType,
        packageId: resolvedPackageId,
        transporterId: resolvedTransporterId,
        companyId: resolvedCompanyId,
        message: typeof message === 'string' ? message : undefined,
        redirectBaseUrl: resolveBaseUrl(req),
        notes,
      });

      sendSuccess(res, order, 'PhonePe payment order created successfully.');
    } catch (err: any) {
      console.error('Create PhonePe Order Error:', err);
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
      sendError(res, err?.message || 'Failed to create PhonePe payment order.', status);
    }
  }

  /**
   * POST /api/payments/sdk-order
   * Create PhonePe V2 Android SDK Order (returns PhonePe orderId + token for Android SDK)
   */
  static async createSdkOrder(req: Request, res: Response): Promise<void> {
    try {
      const { type, packageId, companyId, transporterId, amount: rawAmount, notes } = req.body;
      const orderType: 'company_registration' | 'package_purchase' | 'general' =
        type === 'company_registration'
          ? 'company_registration'
          : type === 'package_purchase'
          ? 'package_purchase'
          : 'general';

      let amount = Number(rawAmount) || 0;
      if (orderType === 'package_purchase') {
        if (typeof packageId !== 'string' || !packageId) {
          sendError(res, 'packageId is required for package purchase.', 400);
          return;
        }
        const pkg = await BillingPackageModel.findOne({ id: packageId });
        if (!pkg) {
          sendError(res, 'Selected billing package not found.', 404);
          return;
        }
        amount = pkg.price;
      } else if (orderType === 'company_registration') {
        let serverRegFee = 25000;
        if (typeof companyId === 'string' && companyId) {
          const company = await CompanyModel.findOne({ id: companyId });
          if (company && company.regFee && company.regFee > 0) {
            serverRegFee = company.regFee;
          }
        }
        amount = serverRegFee;
      }

      if (!amount || amount <= 0) {
        sendError(res, 'Valid payment amount is required.', 400);
        return;
      }

      const order = await PaymentService.createAndroidSdkOrder({
        amount,
        type: orderType,
        packageId: typeof packageId === 'string' ? packageId : undefined,
        transporterId: typeof transporterId === 'string' ? transporterId : req.user?.transporterId,
        companyId: typeof companyId === 'string' ? companyId : req.user?.companyId,
        notes: notes && typeof notes === 'object' ? notes : undefined,
      });

      sendSuccess(res, order, 'PhonePe Android SDK order created successfully.');
    } catch (err: any) {
      console.error('Create PhonePe SDK Order Error:', err);
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
      sendError(res, err?.message || 'Failed to create PhonePe SDK order.', status);
    }
  }

  /**
   * GET /api/payments/status/:merchantOrderId
   * Verify live order status directly with PhonePe V2 Order Status API and atomically fulfill on COMPLETED
   */
  static async checkOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const merchantOrderId = String(req.params.merchantOrderId || '').trim();
      if (!merchantOrderId) {
        sendError(res, 'merchantOrderId is required.', 400);
        return;
      }

      const result = await PaymentService.checkAndFulfillOrderStatus(merchantOrderId, true);
      sendSuccess(res, result, result.message);
    } catch (err: any) {
      console.error('Check PhonePe Order Status Error:', err);
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
      sendError(res, err?.message || 'Unable to verify PhonePe order status.', status);
    }
  }

  /**
   * POST /api/payments/verify
   * Verify PhonePe payment status via merchantOrderId and fulfill atomically in MongoDB
   */
  static async verifyPayment(req: Request, res: Response): Promise<void> {
    try {
      const merchantOrderId = String(req.body?.merchantOrderId || req.body?.orderId || '').trim();
      if (!merchantOrderId) {
        sendError(res, 'merchantOrderId is required to verify PhonePe payment.', 400);
        return;
      }

      const shouldFulfill = req.body?.fulfillOnBackend !== false;
      const result = await PaymentService.checkAndFulfillOrderStatus(merchantOrderId, shouldFulfill);

      if (result.state !== 'COMPLETED') {
        sendError(res, result.message || `PhonePe payment status is ${result.state}.`, 400, result);
        return;
      }

      sendSuccess(res, result, result.message);
    } catch (err: any) {
      console.error('Verify PhonePe Payment Error:', err);
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
      sendError(res, err?.message || 'PhonePe payment verification error.', status);
    }
  }

  /**
   * GET/POST /api/payments/callback
   * Handles PhonePe Standard Checkout Redirect Callback after user completes payment on PhonePe PayPage
   */
  static async handleCallback(req: Request, res: Response): Promise<void> {
    try {
      const merchantOrderId = String(
        req.query?.merchantOrderId || req.body?.merchantOrderId || req.body?.orderId || ''
      ).trim();

      if (!merchantOrderId) {
        res.redirect(
          302,
          `/payment-failed?reason=${encodeURIComponent('Missing PhonePe order reference.')}`
        );
        return;
      }

      const result = await PaymentService.checkAndFulfillOrderStatus(merchantOrderId, true);

      if (result.state === 'COMPLETED') {
        const queryParams = new URLSearchParams({
          merchantOrderId: result.merchantOrderId,
          transactionId: result.transactionId,
          orderId: result.phonepeOrderId || result.merchantOrderId,
          ...(result.type ? { type: result.type } : {}),
        });
        res.redirect(302, `/payment-success?${queryParams.toString()}`);
        return;
      }

      const failParams = new URLSearchParams({
        merchantOrderId: result.merchantOrderId,
        state: result.state,
        reason: result.message || 'PhonePe payment was cancelled or failed.',
      });
      res.redirect(302, `/payment-failed?${failParams.toString()}`);
    } catch (err: any) {
      console.error('PhonePe Callback Error:', err);
      res.redirect(
        302,
        `/payment-failed?reason=${encodeURIComponent(err?.message || 'PhonePe callback processing failed')}`
      );
    }
  }

  /**
   * POST /api/payments/webhook
   * PhonePe V2 Server-to-Server Webhook handler (verifies Authorization SHA-256 + live Order Status API)
   */
  static async handleWebhook(req: Request, res: Response): Promise<void> {
    try {
      const authHeader = String(req.headers['authorization'] || '');
      const isAuthValid = PaymentService.verifyWebhookAuthorization(authHeader);
      if (!isAuthValid) {
        sendError(res, 'Unauthorized PhonePe webhook signature.', 401);
        return;
      }

      const rawBody = Buffer.isBuffer(req.body)
        ? req.body.toString('utf8')
        : typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body || {});

      const parsedBody = rawBody ? JSON.parse(rawBody) : {};
      const event = parsedBody?.event || '';
      const payload = parsedBody?.payload || parsedBody || {};
      const merchantOrderId = String(payload?.merchantOrderId || '').trim();

      console.log(`🔔 PhonePe Webhook Received: event=${event} merchantOrderId=${merchantOrderId}`);

      // Always re-verify live order status directly with PhonePe API before fulfilling
      if (merchantOrderId) {
        await PaymentService.checkAndFulfillOrderStatus(merchantOrderId, true);
      }

      res.status(200).json({ success: true, status: 'ok' });
    } catch (err: any) {
      console.error('PhonePe Webhook Error:', err);
      sendError(res, err?.message || 'PhonePe webhook processing failed.', 400);
    }
  }
}
