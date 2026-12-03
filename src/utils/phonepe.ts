/**
 * PhonePe Payment Gateway V2 — Live Backend-Connected Client Integration
 * Calls /api/payments/create-order & /api/payments/status/:merchantOrderId
 * Uses PhonePe Official PayPage Checkout (IFRAME via checkout.js + Full Redirect fallback)
 * All secrets remain strictly on the backend (.env); fulfillment happens atomically in MongoDB Atlas.
 */

const getApiBaseUrl = () => {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
};

export interface PhonePePaymentSuccessResponse {
  merchantOrderId: string;
  phonepeOrderId: string;
  transactionId: string;
  amount: number;
  paymentMode?: string;
  verified: boolean;
  fulfilled: boolean;
  balanceAfter?: number;
  details?: any;
}

export interface PendingPaymentContext {
  merchantOrderId: string;
  phonepeOrderId?: string;
  type: 'company_registration' | 'package_purchase' | 'general';
  amount: number;
  packageId?: string;
  packageName?: string;
  credits?: number;
  transporterId?: string;
  companyName?: string;
  timestamp: number;
}

const PENDING_PAYMENT_STORAGE_KEY = 'prooftrack_phonepe_pending_payment';

export const savePendingPaymentContext = (ctx: PendingPaymentContext) => {
  try {
    localStorage.setItem(PENDING_PAYMENT_STORAGE_KEY, JSON.stringify(ctx));
  } catch {
    // ignore storage errors
  }
};

export const getPendingPaymentContext = (): PendingPaymentContext | null => {
  try {
    const raw = localStorage.getItem(PENDING_PAYMENT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingPaymentContext;
  } catch {
    return null;
  }
};

export const clearPendingPaymentContext = () => {
  try {
    localStorage.removeItem(PENDING_PAYMENT_STORAGE_KEY);
  } catch {
    // ignore
  }
};

export interface PhonePePaymentOptions {
  amount: number; // INR rupees
  type: 'company_registration' | 'package_purchase' | 'general';
  description: string;
  packageId?: string;
  transporterId?: string;
  companyId?: string;
  notes?: Record<string, string>;
  mode?: 'iframe' | 'redirect';
  onSuccess: (response: PhonePePaymentSuccessResponse) => void | Promise<void>;
  onError?: (errorMessage: string) => void;
  onDismiss?: () => void;
}

declare global {
  interface Window {
    PhonePeCheckout?: {
      transact: (config: {
        tokenUrl: string;
        type: 'IFRAME' | 'REDIRECT';
        callback?: (response: string | { status?: string }) => void;
      }) => void;
      closePage?: () => void;
    };
  }
}

export const isSandboxedIframe = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
};

const isSafePhonePeUrl = (urlStr: string): boolean => {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.phonepe.com');
  } catch {
    return false;
  }
};

/**
 * Dynamically load PhonePe Official Web Checkout JS Bundle (Sandbox or Production)
 */
export const loadPhonePeCheckoutScript = async (scriptUrl: string): Promise<boolean> => {
  if (typeof window === 'undefined') return false;
  if (!isSafePhonePeUrl(scriptUrl)) return false;
  if (window.PhonePeCheckout?.transact) return true;

  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${scriptUrl}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.PhonePeCheckout?.transact)));
      existing.addEventListener('error', () => resolve(false));
      setTimeout(() => resolve(Boolean(window.PhonePeCheckout?.transact)), 2500);
      return;
    }

    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => resolve(Boolean(window.PhonePeCheckout?.transact));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Step 1: Create PhonePe Order on Backend (/api/payments/create-order)
 */
export const createPhonePeBackendOrder = async (options: PhonePePaymentOptions) => {
  const res = await fetch(`${getApiBaseUrl()}/api/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: options.type,
      amount: options.amount,
      packageId: options.packageId || options.notes?.packageId,
      transporterId: options.transporterId || options.notes?.transporterId,
      companyId: options.companyId || options.notes?.companyId,
      message: options.description,
      notes: options.notes || {},
    }),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success || !json?.data?.merchantOrderId || !json?.data?.redirectUrl) {
    throw new Error(json?.message || 'Failed to create PhonePe payment order on server.');
  }
  return json.data as {
    merchantOrderId: string;
    phonepeOrderId: string;
    amount: number;
    amountPaise: number;
    currency: string;
    state: string;
    redirectUrl: string;
    checkoutScriptUrl: string;
    env: 'SANDBOX' | 'PRODUCTION';
  };
};

/**
 * Step 2: Check Live PhonePe Order Status & Trigger Atomic Backend Fulfillment
 */
export const verifyPhonePeOrderStatus = async (
  merchantOrderId: string,
  maxAttempts = 4
): Promise<PhonePePaymentSuccessResponse & { state: 'COMPLETED' | 'FAILED' | 'PENDING'; message: string }> => {
  let lastData: any = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const res = await fetch(
      `${getApiBaseUrl()}/api/payments/status/${encodeURIComponent(merchantOrderId)}`,
      { method: 'GET', headers: { 'Content-Type': 'application/json' } }
    );
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success || !json?.data) {
      throw new Error(json?.message || 'Unable to verify PhonePe payment status.');
    }

    lastData = json.data;
    if (lastData.state === 'COMPLETED' || lastData.state === 'FAILED') {
      break;
    }

    if (attempt < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, 1200));
    }
  }

  return {
    merchantOrderId: lastData.merchantOrderId,
    phonepeOrderId: lastData.phonepeOrderId || '',
    transactionId: lastData.transactionId || lastData.merchantOrderId,
    amount: lastData.amount || 0,
    paymentMode: lastData.paymentMode || 'PHONEPE',
    verified: Boolean(lastData.verified),
    fulfilled: Boolean(lastData.fulfilled),
    balanceAfter: lastData.details?.balanceAfter,
    details: lastData.details,
    state: lastData.state,
    message: lastData.message || '',
  };
};

/**
 * Open Live PhonePe V2 PayPage Checkout (Official IFRAME modal or Full Redirect)
 */
export const openPhonePePayment = async (options: PhonePePaymentOptions): Promise<boolean> => {
  try {
    const order = await createPhonePeBackendOrder(options);

    if (!isSafePhonePeUrl(order.redirectUrl)) {
      throw new Error('Invalid PhonePe checkout URL returned by gateway.');
    }

    savePendingPaymentContext({
      merchantOrderId: order.merchantOrderId,
      phonepeOrderId: order.phonepeOrderId,
      type: options.type,
      amount: options.amount,
      packageId: options.packageId || options.notes?.packageId,
      packageName: options.notes?.packageName,
      credits: options.notes?.credits ? Number(options.notes.credits) : undefined,
      transporterId: options.transporterId || options.notes?.transporterId,
      companyName: options.notes?.companyName,
      timestamp: Date.now(),
    });

    // Full Redirect Mode (navigates to PhonePe PayPage, returns to /api/payments/callback)
    if (options.mode === 'redirect') {
      window.location.assign(order.redirectUrl);
      return true;
    }

    // Standard PhonePe V2 PayPage IFRAME Checkout
    const scriptLoaded = await loadPhonePeCheckoutScript(order.checkoutScriptUrl);
    if (!scriptLoaded || !window.PhonePeCheckout?.transact) {
      // Fallback to full-page PhonePe redirect if checkout.js bundle is blocked
      window.location.assign(order.redirectUrl);
      return true;
    }

    window.PhonePeCheckout.transact({
      tokenUrl: order.redirectUrl,
      type: 'IFRAME',
      callback: async (response) => {
        const statusStr =
          typeof response === 'string'
            ? response.toUpperCase()
            : String(response?.status || '').toUpperCase();

        if (statusStr === 'USER_CANCEL') {
          clearPendingPaymentContext();
          if (options.onDismiss) options.onDismiss();
          return;
        }

        try {
          const verified = await verifyPhonePeOrderStatus(order.merchantOrderId, 4);
          if (verified.state === 'COMPLETED') {
            clearPendingPaymentContext();
            await options.onSuccess(verified);
          } else if (verified.state === 'FAILED') {
            clearPendingPaymentContext();
            if (options.onError) {
              options.onError(verified.message || 'PhonePe payment failed or was declined.');
            }
          } else {
            if (options.onError) {
              options.onError(
                `Payment is currently PENDING (Order: ${order.merchantOrderId}). If debited, credits will sync automatically.`
              );
            }
          }
        } catch (verifyErr: any) {
          console.error('PhonePe Verification Error:', verifyErr);
          if (options.onError) {
            options.onError(verifyErr?.message || 'PhonePe payment verification failed.');
          }
        }
      },
    });

    return true;
  } catch (err: any) {
    const msg = err?.message || 'Unable to initiate PhonePe payment.';
    console.error('PhonePe Checkout Error:', err);
    if (options.onError) options.onError(msg);
    if (options.onDismiss) options.onDismiss();
    return false;
  }
};
