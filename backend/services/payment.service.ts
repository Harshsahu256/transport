import crypto from 'crypto';
import { CompanyModel } from '../models/Company';
import { BillingPackageModel } from '../models/BillingPackage';
import { PackagePurchaseModel } from '../models/PackagePurchase';
import { TransporterModel } from '../models/Transporter';
import { ActivityLogModel } from '../models/ActivityLog';
import { PaymentOrderModel } from '../models/PaymentOrder';
import { UserModel } from '../models/User';
import { CreditService } from './credit.service';
import { createActivityLog, createNotification } from './notification.service';
import { hashPassword } from '../utils/password';
import { ROLES } from '../constants';
import { ENV } from '../config/env';

export interface PhonePeOrderParams {
  amount: number; // INR rupees
  type: 'company_registration' | 'package_purchase' | 'general';
  packageId?: string;
  transporterId?: string;
  companyId?: string;
  message?: string;
  redirectBaseUrl: string;
  notes?: Record<string, string>;
}

export interface PhonePeEndpoints {
  env: 'SANDBOX' | 'PRODUCTION';
  authUrl: string;
  fallbackAuthUrl?: string;
  payUrl: string;
  sdkOrderUrl: string;
  statusBaseUrl: string;
  checkoutScriptUrl: string;
}

const SAFE_ORDER_ID_REGEX = /^[A-Za-z0-9_-]{3,80}$/;

let cachedOAuthToken: { accessToken: string; expiresAtMs: number; env: string } | null = null;

export class PhonePeUpstreamError extends Error {
  statusCode: number;
  exceptionCode?: string;
  constructor(message: string, statusCode = 502, exceptionCode?: string) {
    super(message);
    this.name = 'PhonePeUpstreamError';
    this.statusCode = statusCode;
    this.exceptionCode = exceptionCode;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchPhonePeWithRetry = async (
  url: string,
  init: RequestInit,
  maxAttempts = 3
): Promise<Response> => {
  let lastResponse: Response | null = null;
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, init);
      // Retry only on transient PhonePe upstream 5xx / 429 errors
      if ((response.status >= 500 || response.status === 429) && attempt < maxAttempts) {
        lastResponse = response;
        await sleep(attempt * 500);
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await sleep(attempt * 500);
        continue;
      }
    }
  }

  if (lastResponse) return lastResponse;
  throw lastError || new Error('Unable to reach PhonePe payment gateway.');
};

const formatPhonePeError = (
  action: string,
  response: Response,
  data: any,
  env: 'SANDBOX' | 'PRODUCTION'
): PhonePeUpstreamError => {
  const excCode = response.headers.get('x-api-exception-code') || data?.code || '';
  const rawMsg = data?.message || data?.error_description || '';
  if (response.status >= 500) {
    const codeTag = excCode ? ` [Code: ${excCode}]` : '';
    return new PhonePeUpstreamError(
      `PhonePe ${env === 'SANDBOX' ? 'Sandbox' : 'Live'} gateway is temporarily unavailable (Upstream HTTP ${response.status}${codeTag}). Please retry in a few moments.`,
      503,
      excCode
    );
  }
  if (response.status === 429) {
    return new PhonePeUpstreamError(
      `PhonePe ${env === 'SANDBOX' ? 'Sandbox' : 'Live'} rate limit reached (HTTP 429). Please wait a few seconds and retry.`,
      429,
      excCode
    );
  }
  return new PhonePeUpstreamError(
    rawMsg || `${action} (HTTP ${response.status}${excCode ? ` / ${excCode}` : ''})`,
    response.status >= 400 && response.status < 500 ? response.status : 502,
    excCode
  );
};

export const getPhonePeEndpoints = (): PhonePeEndpoints => {
  if (ENV.PHONEPE_ENV === 'PRODUCTION') {
    return {
      env: 'PRODUCTION',
      authUrl: 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
      payUrl: 'https://api.phonepe.com/apis/pg/checkout/v2/pay',
      sdkOrderUrl: 'https://api.phonepe.com/apis/pg/checkout/v2/sdk/order',
      statusBaseUrl: 'https://api.phonepe.com/apis/pg/checkout/v2/order',
      checkoutScriptUrl: 'https://mercury.phonepe.com/web/bundle/checkout.js',
    };
  }

  return {
    env: 'SANDBOX',
    authUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token',
    fallbackAuthUrl: 'https://api-preprod.phonepe.com/apis/apphub/v1/oauth/token',
    payUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay',
    sdkOrderUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/sdk/order',
    statusBaseUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order',
    checkoutScriptUrl: 'https://mercury.phonepe.com/web/bundle/checkout.js',
  };
};

const assertSafeOrderId = (merchantOrderId: string): string => {
  const cleaned = String(merchantOrderId || '').trim();
  if (!SAFE_ORDER_ID_REGEX.test(cleaned)) {
    throw new Error('Invalid merchantOrderId format.');
  }
  return cleaned;
};

const sanitizeNotes = (notes?: Record<string, any>): Record<string, string> => {
  const out: Record<string, string> = {};
  if (!notes || typeof notes !== 'object') return out;
  Object.entries(notes)
    .slice(0, 20)
    .forEach(([key, val]) => {
      if (val !== undefined && val !== null && typeof key === 'string') {
        out[key.slice(0, 64)] = String(val).slice(0, 300);
      }
    });
  return out;
};

export class PaymentService {
  /**
   * Fetch and cache PhonePe V2 OAuth Access Token (O-Bearer)
   */
  static async getAccessToken(forceRefresh = false): Promise<string> {
    const endpoints = getPhonePeEndpoints();

    if (
      !forceRefresh &&
      cachedOAuthToken &&
      cachedOAuthToken.env === endpoints.env &&
      Date.now() < cachedOAuthToken.expiresAtMs - 5 * 60 * 1000
    ) {
      return cachedOAuthToken.accessToken;
    }

    if (!ENV.PHONEPE_CLIENT_ID || !ENV.PHONEPE_CLIENT_SECRET) {
      throw new Error(
        'PhonePe credentials are not configured. Set PHONEPE_CLIENT_ID and PHONEPE_CLIENT_SECRET in environment variables.'
      );
    }

    const body = new URLSearchParams({
      client_id: ENV.PHONEPE_CLIENT_ID,
      client_version: String(ENV.PHONEPE_CLIENT_VERSION || '1'),
      client_secret: ENV.PHONEPE_CLIENT_SECRET,
      grant_type: 'client_credentials',
    });

    const authUrls = [endpoints.authUrl, ...(endpoints.fallbackAuthUrl ? [endpoints.fallbackAuthUrl] : [])];
    let lastError: Error | null = null;

    for (const authUrl of authUrls) {
      const response = await fetchPhonePeWithRetry(
        authUrl,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        },
        2
      );

      const data: any = await response.json().catch(() => ({}));
      if (response.ok && data?.access_token) {
        const expiresAtMs =
          typeof data.expires_at === 'number'
            ? data.expires_at * 1000
            : Date.now() + (Number(data.expires_in) || 3600) * 1000;

        cachedOAuthToken = {
          accessToken: data.access_token,
          expiresAtMs,
          env: endpoints.env,
        };
        return data.access_token;
      }

      lastError = formatPhonePeError('PhonePe OAuth authentication failed', response, data, endpoints.env);
    }

    throw lastError || new PhonePeUpstreamError('PhonePe OAuth authentication failed.', 503);
  }

  /**
   * Create PhonePe V2 Standard Checkout Order (/checkout/v2/pay) for Web IFRAME / Redirect
   */
  static async createCheckoutOrder(params: PhonePeOrderParams): Promise<{
    merchantOrderId: string;
    phonepeOrderId: string;
    amount: number;
    amountPaise: number;
    currency: string;
    state: string;
    expireAt?: number;
    redirectUrl: string;
    checkoutScriptUrl: string;
    env: 'SANDBOX' | 'PRODUCTION';
  }> {
    const endpoints = getPhonePeEndpoints();
    const token = await this.getAccessToken();

    const amountRupees = Math.max(1, Math.round(Number(params.amount) || 0));
    const amountPaise = amountRupees * 100;
    const prefix = params.type === 'company_registration' ? 'COMP' : params.type === 'package_purchase' ? 'PKG' : 'ORD';
    const merchantOrderId = `PT_${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const cleanBaseUrl = params.redirectBaseUrl.replace(/\/$/, '');
    const callbackRedirectUrl = `${cleanBaseUrl}/api/payments/callback?merchantOrderId=${encodeURIComponent(
      merchantOrderId
    )}`;

    const sanitizedNotes = sanitizeNotes(params.notes);
    sanitizedNotes.type = params.type;
    sanitizedNotes.amount = String(amountRupees);
    if (params.packageId) sanitizedNotes.packageId = params.packageId;
    if (params.transporterId) sanitizedNotes.transporterId = params.transporterId;
    if (params.companyId) sanitizedNotes.companyId = params.companyId;

    const payload = {
      merchantOrderId,
      amount: amountPaise,
      expireAfter: 1200,
      metaInfo: {
        udf1: params.type,
        udf2: params.packageId || params.companyId || '',
        udf3: params.transporterId || sanitizedNotes.email || '',
        udf4: (sanitizedNotes.companyName || sanitizedNotes.packageName || '').slice(0, 100),
      },
      paymentFlow: {
        type: 'PG_CHECKOUT',
        message: (params.message || 'ProofTrack Logistics Payment').slice(0, 120),
        merchantUrls: {
          redirectUrl: callbackRedirectUrl,
        },
      },
    };

    let response = await fetchPhonePeWithRetry(endpoints.payUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `O-Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      const freshToken = await this.getAccessToken(true);
      response = await fetchPhonePeWithRetry(endpoints.payUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${freshToken}`,
        },
        body: JSON.stringify(payload),
      });
    }

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok || !data?.redirectUrl) {
      throw formatPhonePeError('Failed to create PhonePe checkout order', response, data, endpoints.env);
    }

    await PaymentOrderModel.create({
      merchantOrderId,
      phonepeOrderId: data.orderId || '',
      gateway: 'PhonePe',
      env: endpoints.env,
      type: params.type,
      amount: amountRupees,
      amountPaise,
      currency: 'INR',
      status: 'PENDING',
      fulfilled: false,
      packageId: params.packageId || '',
      transporterId: params.transporterId || '',
      companyId: params.companyId || '',
      redirectUrl: data.redirectUrl,
      notes: sanitizedNotes,
    });

    return {
      merchantOrderId,
      phonepeOrderId: data.orderId || '',
      amount: amountRupees,
      amountPaise,
      currency: 'INR',
      state: data.state || 'PENDING',
      expireAt: data.expireAt,
      redirectUrl: data.redirectUrl,
      checkoutScriptUrl: endpoints.checkoutScriptUrl,
      env: endpoints.env,
    };
  }

  /**
   * Create PhonePe V2 Android SDK Order (/checkout/v2/sdk/order)
   */
  static async createAndroidSdkOrder(params: {
    amount: number;
    type: 'company_registration' | 'package_purchase' | 'general';
    packageId?: string;
    transporterId?: string;
    companyId?: string;
    notes?: Record<string, string>;
  }): Promise<{
    merchantOrderId: string;
    phonepeOrderId: string;
    token: string;
    amount: number;
    amountPaise: number;
    currency: string;
    state: string;
    expireAt?: number;
    env: 'SANDBOX' | 'PRODUCTION';
  }> {
    const endpoints = getPhonePeEndpoints();
    const accessToken = await this.getAccessToken();

    const amountRupees = Math.max(1, Math.round(Number(params.amount) || 0));
    const amountPaise = amountRupees * 100;
    const merchantOrderId = `PT_SDK_${Date.now()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const sanitizedNotes = sanitizeNotes(params.notes);
    sanitizedNotes.type = params.type;
    sanitizedNotes.amount = String(amountRupees);
    if (params.packageId) sanitizedNotes.packageId = params.packageId;
    if (params.transporterId) sanitizedNotes.transporterId = params.transporterId;
    if (params.companyId) sanitizedNotes.companyId = params.companyId;

    const sdkBody = JSON.stringify({
      merchantOrderId,
      amount: amountPaise,
      expireAfter: 1200,
      metaInfo: {
        udf1: params.type,
        udf2: params.packageId || params.companyId || '',
        udf3: params.transporterId || '',
      },
      paymentFlow: {
        type: 'PG_CHECKOUT',
      },
    });

    let response = await fetchPhonePeWithRetry(endpoints.sdkOrderUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `O-Bearer ${accessToken}`,
      },
      body: sdkBody,
    });

    if (response.status === 401) {
      const freshToken = await this.getAccessToken(true);
      response = await fetchPhonePeWithRetry(endpoints.sdkOrderUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${freshToken}`,
        },
        body: sdkBody,
      });
    }

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok || !data?.token) {
      throw formatPhonePeError('Failed to create PhonePe Android SDK order', response, data, endpoints.env);
    }

    await PaymentOrderModel.create({
      merchantOrderId,
      phonepeOrderId: data.orderId || '',
      gateway: 'PhonePe',
      env: endpoints.env,
      type: params.type,
      amount: amountRupees,
      amountPaise,
      currency: 'INR',
      status: 'PENDING',
      fulfilled: false,
      packageId: params.packageId || '',
      transporterId: params.transporterId || '',
      companyId: params.companyId || '',
      notes: sanitizedNotes,
    });

    return {
      merchantOrderId,
      phonepeOrderId: data.orderId || '',
      token: data.token,
      amount: amountRupees,
      amountPaise,
      currency: 'INR',
      state: data.state || 'PENDING',
      expireAt: data.expireAt,
      env: endpoints.env,
    };
  }

  /**
   * Check Live Payment Status via PhonePe V2 Order Status API & Atomically Fulfill on COMPLETED
   */
  static async checkAndFulfillOrderStatus(
    merchantOrderIdRaw: string,
    autoFulfill = true
  ): Promise<{
    merchantOrderId: string;
    phonepeOrderId: string;
    transactionId: string;
    state: 'COMPLETED' | 'FAILED' | 'PENDING';
    amount: number;
    amountPaise: number;
    paymentMode: string;
    verified: boolean;
    fulfilled: boolean;
    alreadyProcessed: boolean;
    type: string;
    message: string;
    details?: any;
  }> {
    const merchantOrderId = assertSafeOrderId(merchantOrderIdRaw);
    const endpoints = getPhonePeEndpoints();
    const accessToken = await this.getAccessToken();

    const statusUrl = `${endpoints.statusBaseUrl}/${encodeURIComponent(merchantOrderId)}/status?details=true`;
    let response = await fetchPhonePeWithRetry(statusUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `O-Bearer ${accessToken}`,
      },
    });

    if (response.status === 401) {
      const freshToken = await this.getAccessToken(true);
      response = await fetchPhonePeWithRetry(statusUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${freshToken}`,
        },
      });
    }

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw formatPhonePeError('PhonePe order status check failed', response, data, endpoints.env);
    }

    const rawState = String(data.state || 'PENDING').toUpperCase();
    const state: 'COMPLETED' | 'FAILED' | 'PENDING' =
      rawState === 'COMPLETED' ? 'COMPLETED' : rawState === 'FAILED' ? 'FAILED' : 'PENDING';

    const paymentDetailsArr = Array.isArray(data.paymentDetails) ? data.paymentDetails : [];
    const latestDetail = paymentDetailsArr[paymentDetailsArr.length - 1] || {};
    const transactionId: string = latestDetail.transactionId || data.orderId || merchantOrderId;
    const paymentMode: string = latestDetail.paymentMode || 'PHONEPE';
    const amountPaise: number = Number(data.amount) || 0;
    const amountRupees: number = amountPaise ? Math.round(amountPaise / 100) : 0;

    const storedOrder = await PaymentOrderModel.findOne({ merchantOrderId });

    if (storedOrder) {
      storedOrder.status = state;
      if (data.orderId) storedOrder.phonepeOrderId = data.orderId;
      if (transactionId) storedOrder.phonepeTransactionId = transactionId;
      if (paymentMode) storedOrder.paymentMode = paymentMode;
      await storedOrder.save();
    }

    if (state !== 'COMPLETED') {
      return {
        merchantOrderId,
        phonepeOrderId: data.orderId || storedOrder?.phonepeOrderId || '',
        transactionId,
        state,
        amount: amountRupees || storedOrder?.amount || 0,
        amountPaise: amountPaise || storedOrder?.amountPaise || 0,
        paymentMode,
        verified: false,
        fulfilled: Boolean(storedOrder?.fulfilled),
        alreadyProcessed: false,
        type: storedOrder?.type || 'general',
        message:
          state === 'FAILED'
            ? latestDetail?.errorCode || 'PhonePe payment failed or was declined.'
            : 'PhonePe payment is still pending confirmation.',
      };
    }

    // Verify paid amount matches expected order amount when stored order exists
    if (storedOrder && amountPaise > 0 && amountPaise < storedOrder.amountPaise) {
      throw new Error('Paid amount is lower than the expected order amount.');
    }

    let fulfillResult: {
      fulfilled: boolean;
      alreadyProcessed: boolean;
      type?: string;
      message: string;
      details?: any;
    } = {
      fulfilled: Boolean(storedOrder?.fulfilled),
      alreadyProcessed: Boolean(storedOrder?.fulfilled),
      type: storedOrder?.type || 'general',
      message: 'PhonePe payment verified.',
    };

    if (autoFulfill) {
      fulfillResult = await this.fulfillOrderIdempotently({
        merchantOrderId,
        paymentId: transactionId,
        amount: amountRupees || storedOrder?.amount,
      });
    }

    return {
      merchantOrderId,
      phonepeOrderId: data.orderId || storedOrder?.phonepeOrderId || '',
      transactionId,
      state: 'COMPLETED',
      amount: amountRupees || storedOrder?.amount || 0,
      amountPaise: amountPaise || storedOrder?.amountPaise || 0,
      paymentMode,
      verified: true,
      fulfilled: fulfillResult.fulfilled,
      alreadyProcessed: fulfillResult.alreadyProcessed,
      type: fulfillResult.type || storedOrder?.type || 'general',
      message: fulfillResult.message,
      details: fulfillResult.details,
    };
  }

  /**
   * Verify PhonePe V2 Webhook Authorization Header (SHA256(username:password))
   */
  static verifyWebhookAuthorization(authHeader: string): boolean {
    if (!ENV.PHONEPE_WEBHOOK_USERNAME || !ENV.PHONEPE_WEBHOOK_PASSWORD) {
      // Webhook credentials not configured yet; caller will still verify live order status against PhonePe API
      return ENV.NODE_ENV !== 'production';
    }
    if (!authHeader) return false;

    const cleanHeader = authHeader.replace(/^SHA256\s+/i, '').trim().toLowerCase();
    const expectedHash = crypto
      .createHash('sha256')
      .update(`${ENV.PHONEPE_WEBHOOK_USERNAME}:${ENV.PHONEPE_WEBHOOK_PASSWORD}`)
      .digest('hex')
      .toLowerCase();

    const a = Buffer.from(cleanHeader, 'utf8');
    const b = Buffer.from(expectedHash, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  /**
   * Check if a paymentId or merchantOrderId has already been fulfilled (Idempotency Check)
   */
  static async isPaymentProcessed(paymentId: string, merchantOrderId?: string): Promise<boolean> {
    if (!paymentId && !merchantOrderId) return false;
    const orClauses: any[] = [];
    if (paymentId) {
      orClauses.push({ 'meta.paymentId': paymentId }, { 'meta.transactionId': paymentId });
    }
    if (merchantOrderId) {
      orClauses.push({ 'meta.merchantOrderId': merchantOrderId }, { 'meta.orderId': merchantOrderId });
    }
    const existingLog = await ActivityLogModel.findOne({ $or: orClauses }).lean();
    return Boolean(existingLog);
  }

  /**
   * Atomic Idempotent Order Fulfillment (safe across IFRAME callback, Redirect callback, Webhook, and Android SDK verify)
   */
  static async fulfillOrderIdempotently(params: {
    merchantOrderId: string;
    paymentId: string;
    notes?: Record<string, string>;
    amount?: number;
  }): Promise<{
    fulfilled: boolean;
    alreadyProcessed: boolean;
    type?: string;
    message: string;
    details?: any;
  }> {
    const merchantOrderId = assertSafeOrderId(params.merchantOrderId);
    const paymentId = String(params.paymentId || merchantOrderId);

    // Atomic lock on PaymentOrderModel so concurrent webhook + redirect cannot double-fulfill
    const existingOrder = await PaymentOrderModel.findOne({ merchantOrderId });
    if (existingOrder?.fulfilled) {
      const transporterBal =
        existingOrder.transporterId
          ? ((await TransporterModel.findOne({ id: existingOrder.transporterId }).lean()) as any)?.creditsRemaining
          : undefined;
      return {
        fulfilled: true,
        alreadyProcessed: true,
        type: existingOrder.type,
        message: `PhonePe payment ${paymentId} already fulfilled.`,
        details: transporterBal !== undefined ? { balanceAfter: transporterBal } : undefined,
      };
    }

    if (await this.isPaymentProcessed(paymentId, merchantOrderId)) {
      if (existingOrder) {
        existingOrder.fulfilled = true;
        existingOrder.status = 'COMPLETED';
        await existingOrder.save();
      }
      return {
        fulfilled: true,
        alreadyProcessed: true,
        type: existingOrder?.type,
        message: `PhonePe payment ${paymentId} already fulfilled.`,
      };
    }

    // Claim the order atomically if present in PaymentOrder collection
    if (existingOrder) {
      const claimed = await PaymentOrderModel.findOneAndUpdate(
        { merchantOrderId, fulfilled: false },
        { $set: { fulfilled: true, status: 'COMPLETED', phonepeTransactionId: paymentId } },
        { returnDocument: 'after' }
      );
      if (!claimed) {
        return {
          fulfilled: true,
          alreadyProcessed: true,
          type: existingOrder.type,
          message: `PhonePe payment ${paymentId} already fulfilled.`,
        };
      }
    }

    const mergedNotes: Record<string, string> = {
      ...(existingOrder?.notes || {}),
      ...(params.notes || {}),
    };
    const finalAmount = params.amount || existingOrder?.amount || Number(mergedNotes.amount) || 25000;
    const paymentType = existingOrder?.type || mergedNotes.type || '';
    const packageId = existingOrder?.packageId || mergedNotes.packageId || '';
    const transporterId = existingOrder?.transporterId || mergedNotes.transporterId || '';
    const companyId = existingOrder?.companyId || mergedNotes.companyId || '';

    try {
      if (paymentType === 'company_registration') {
        const finalCompId = companyId || `comp-${Date.now()}`;
        const result = await this.verifyCompanyRegistrationPayment(
          finalCompId,
          paymentId,
          finalAmount,
          mergedNotes,
          merchantOrderId
        );
        return {
          fulfilled: true,
          alreadyProcessed: false,
          type: 'company_registration',
          message: result.message,
          details: result,
        };
      }

      if (paymentType === 'package_purchase' && transporterId && packageId) {
        const result = await this.purchasePackage(transporterId, packageId, paymentId, merchantOrderId);
        return {
          fulfilled: true,
          alreadyProcessed: false,
          type: 'package_purchase',
          message: result.message,
          details: result,
        };
      }

      return {
        fulfilled: false,
        alreadyProcessed: false,
        type: paymentType || 'general',
        message: 'PhonePe payment verified (no specific fulfillment action needed).',
      };
    } catch (err) {
      // Release atomic lock if fulfillment threw an unexpected error
      if (existingOrder) {
        await PaymentOrderModel.updateOne({ merchantOrderId }, { $set: { fulfilled: false } }).catch(() => {});
      }
      throw err;
    }
  }

  /**
   * Complete Company Registration Onboarding Fee via PhonePe (Idempotent)
   */
  static async verifyCompanyRegistrationPayment(
    companyId: string,
    transactionId: string,
    amount: number,
    registrationNotes?: Record<string, string>,
    merchantOrderId?: string
  ): Promise<{ success: boolean; message: string; companyId?: string }> {
    if (await this.isPaymentProcessed(transactionId, merchantOrderId)) {
      return {
        success: true,
        message: `PhonePe payment ${transactionId} already verified and company active.`,
        companyId,
      };
    }

    let company = await CompanyModel.findOne({
      $or: [
        { id: companyId },
        ...(registrationNotes?.email ? [{ email: registrationNotes.email }] : []),
        ...(registrationNotes?.gstin ? [{ gstin: registrationNotes.gstin.toUpperCase() }] : []),
      ],
    });

    const now = new Date();
    const timeStr = now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

    if (!company && registrationNotes?.companyName) {
      const newCompId = companyId && companyId.startsWith('comp-') ? companyId : `comp-${Date.now()}`;
      const email = (registrationNotes.email || 'corporate@company.in').toLowerCase().trim();
      const loginId = (registrationNotes.loginId || email).toLowerCase().trim();
      const plainPassword = registrationNotes.password || 'Welcome@123';

      company = await CompanyModel.create({
        id: newCompId,
        name: registrationNotes.companyName,
        ownerName: registrationNotes.ownerName || 'Corporate Director',
        gstin: (registrationNotes.gstin || '23AAACA1234A1Z5').toUpperCase(),
        regFee: amount || 25000,
        paymentStatus: 'Paid',
        transportersCount: 0,
        erpStatus: 'None',
        status: 'Active',
        approvalStatus: 'approved',
        email,
        phone: registrationNotes.phone || '9826012345',
        address: registrationNotes.address || 'Indore Logistics Park, MP',
        allowedTransporters: 50,
        loginId,
        password: plainPassword,
        submittedAt: timeStr,
        approvedAt: timeStr,
        isAccountCreated: true,
        createdAt: now.toISOString().split('T')[0],
      });

      const passwordHash = await hashPassword(plainPassword);
      await UserModel.findOneAndUpdate(
        { loginId },
        {
          $set: {
            loginId,
            email,
            passwordHash,
            role: ROLES.COMPANY_ADMIN,
            tenantId: company.id,
            companyId: company.id,
            name: company.ownerName || company.name,
            mustChangePassword: false,
            status: 'Active',
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    } else if (company) {
      company.paymentStatus = 'Paid';
      company.status = 'Active';
      company.approvalStatus = 'approved';
      await company.save();
    }

    const finalCompanyId = company?.id || companyId;
    const finalCompanyName = company?.name || registrationNotes?.companyName || 'Enterprise Logistics Company';

    await createActivityLog({
      type: 'Company Onboarded',
      description: `Registration fee ₹${amount} received via PhonePe (Txn ID: ${transactionId}) for ${finalCompanyName}. Company activated.`,
      role: 'super_admin',
      amount,
      meta: {
        paymentId: transactionId,
        transactionId,
        orderId: merchantOrderId || '',
        merchantOrderId: merchantOrderId || '',
        companyId: finalCompanyId,
        gateway: 'PhonePe',
      },
    });

    await createNotification({
      title: 'Company Registration Fee Verified (PhonePe)',
      message: `Your company ${finalCompanyName} has been activated via PhonePe. You can now onboard transporters and dispatch freight.`,
      companyId: finalCompanyId,
      type: 'alert',
    });

    return {
      success: true,
      companyId: finalCompanyId,
      message: `Payment verified via PhonePe (${transactionId}) and company activated.`,
    };
  }

  /**
   * Purchase bill credit package via PhonePe (Idempotent)
   */
  static async purchasePackage(
    transporterId: string,
    packageId: string,
    paymentId?: string,
    merchantOrderId?: string
  ): Promise<{ success: boolean; message: string; balanceAfter: number; paymentId?: string }> {
    const txnId = paymentId || `OM_PP_${Date.now()}`;

    if (await this.isPaymentProcessed(txnId, merchantOrderId)) {
      const existingTransporter = await TransporterModel.findOne({ id: transporterId }).lean();
      return {
        success: true,
        message: `Package purchase (${txnId}) already fulfilled.`,
        balanceAfter: (existingTransporter as any)?.creditsRemaining || 0,
        paymentId: txnId,
      };
    }

    const pkg = await BillingPackageModel.findOne({ id: packageId });
    if (!pkg) throw new Error('Selected package not found.');

    const transporter = await TransporterModel.findOne({ id: transporterId });
    if (!transporter) throw new Error('Transporter not found.');

    const result = await CreditService.addPackageCredits(
      transporterId,
      pkg.credits,
      pkg.validityDays,
      pkg.name,
      pkg.price
    );

    const todayStr = new Date().toISOString().split('T')[0];

    await PackagePurchaseModel.findOneAndUpdate(
      { id: `pur-${txnId}` },
      {
        $set: {
          id: `pur-${txnId}`,
          transporterId: transporter.id,
          transporterName: transporter.name,
          companyId: transporter.companyId,
          companyName: transporter.companyName,
          packageId: pkg.id,
          packageName: pkg.name,
          amountPaid: pkg.price,
          creditsAllotted: pkg.credits,
          creditsConsumed: 0,
          balanceRemaining: result.balanceAfter,
          purchaseDate: todayStr,
          expiryDate: result.newExpiry,
          status: 'Active',
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    await createActivityLog({
      type: 'Credit Purchased',
      description: `Package '${pkg.name}' purchased via PhonePe (Txn: ${txnId}) for ₹${pkg.price}. ${pkg.credits} credits allotted.`,
      role: 'transporter_partner',
      amount: pkg.price,
      meta: {
        paymentId: txnId,
        transactionId: txnId,
        orderId: merchantOrderId || '',
        merchantOrderId: merchantOrderId || '',
        packageId,
        transporterId,
        gateway: 'PhonePe',
      },
    });

    await createNotification({
      title: `Credits Top-Up Successful (+${pkg.credits})`,
      message: `Your bill credit package '${pkg.name}' is active via PhonePe. Valid until ${result.newExpiry}.`,
      type: 'package',
      transporterId,
    });

    return {
      success: true,
      message: `Package purchased successfully via PhonePe. Added ${pkg.credits} credits.`,
      balanceAfter: result.balanceAfter,
      paymentId: txnId,
    };
  }
}
