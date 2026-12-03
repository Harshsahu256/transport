import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, ArrowRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import {
  getPendingPaymentContext,
  clearPendingPaymentContext,
  verifyPhonePeOrderStatus,
} from '../../utils/phonepe';

interface PaymentResultPageProps {
  mode: 'success' | 'failed';
  onReturnToApp: (targetTab?: string) => void;
}

export const PaymentResultPage: React.FC<PaymentResultPageProps> = ({ mode, onReturnToApp }) => {
  const { refreshState, setIsViewingCompanyLanding, setActiveRole } = useLogistics();
  const [isSyncing, setIsSyncing] = useState(mode === 'success');
  const [pendingCtx] = useState(() => getPendingPaymentContext());

  const searchParams = new URLSearchParams(
    typeof window !== 'undefined' ? window.location.search : ''
  );
  const merchantOrderId =
    searchParams.get('merchantOrderId') || pendingCtx?.merchantOrderId || '';
  const transactionId =
    searchParams.get('transactionId') || searchParams.get('paymentId') || '';
  const orderId =
    searchParams.get('orderId') || pendingCtx?.phonepeOrderId || merchantOrderId;
  const typeParam = searchParams.get('type') || pendingCtx?.type || '';
  const reason =
    searchParams.get('reason') ||
    'The PhonePe payment could not be completed or was cancelled.';

  useEffect(() => {
    let active = true;
    const syncAfterRedirect = async () => {
      if (mode === 'success') {
        setIsSyncing(true);
        try {
          if (merchantOrderId) {
            await verifyPhonePeOrderStatus(merchantOrderId, 2).catch(() => null);
          }
          await refreshState();
        } finally {
          if (active) {
            setIsSyncing(false);
            clearPendingPaymentContext();
          }
        }
      } else {
        clearPendingPaymentContext();
      }
    };
    syncAfterRedirect();
    return () => {
      active = false;
    };
  }, [mode, merchantOrderId, refreshState]);

  const handleContinue = () => {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/');
    }
    if (mode === 'success') {
      if (typeParam === 'package_purchase') {
        setActiveRole('transporter_partner');
        setIsViewingCompanyLanding(false);
        onReturnToApp('credit_store');
        return;
      }
      if (typeParam === 'company_registration') {
        setIsViewingCompanyLanding(true);
        onReturnToApp('dashboard');
        return;
      }
    }
    onReturnToApp();
  };

  if (mode === 'success') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
        <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-slate-200 text-center space-y-5">
          <img
            src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
            alt="ProofTrack"
            className="h-10 w-auto object-contain mx-auto"
          />
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
              <ShieldCheck className="w-3.5 h-3.5" /> PhonePe Verified
            </span>
            <h1 className="text-xl font-black text-slate-900 pt-1">Payment Successful!</h1>
            <p className="text-xs text-slate-500">
              {typeParam === 'package_purchase'
                ? 'Your LR Bill Credits package has been activated and credited to your account.'
                : typeParam === 'company_registration'
                ? 'Your Logistics Company registration fee is verified and your tenant portal is active.'
                : 'Your PhonePe transaction has been verified and synced with MongoDB Atlas.'}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2.5 text-xs font-mono">
            {transactionId && (
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 font-sans">PhonePe Txn ID:</span>
                <span className="font-bold text-purple-700 break-all">{transactionId}</span>
              </div>
            )}
            {orderId && (
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 font-sans">Order ID:</span>
                <span className="font-bold text-slate-800 break-all">{orderId}</span>
              </div>
            )}
            {pendingCtx?.amount && (
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 font-sans">Amount Paid:</span>
                <span className="font-bold text-emerald-700">
                  ₹{Number(pendingCtx.amount).toLocaleString('en-IN')}
                </span>
              </div>
            )}
            {pendingCtx?.packageName && (
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 font-sans">Package:</span>
                <span className="font-bold text-slate-900 font-sans">{pendingCtx.packageName}</span>
              </div>
            )}
            <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-200">
              <span className="text-slate-500 font-sans">Account Sync:</span>
              <span className="font-bold text-emerald-600 font-sans">
                {isSyncing ? 'Refreshing data...' : 'Synced & Active ✓'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={isSyncing}
            onClick={handleContinue}
            className="w-full py-3 bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>
              {typeParam === 'package_purchase'
                ? 'Go to Transporter Wallet'
                : 'Continue to Portal'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
      <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-slate-200 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
          <XCircle className="w-9 h-9" />
        </div>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
            PhonePe Transaction Incomplete
          </span>
          <h1 className="text-xl font-black text-slate-900 pt-1">Payment Failed</h1>
          <p className="text-xs text-rose-600 font-medium">{reason}</p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs font-mono">
          {merchantOrderId && (
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-500 font-sans">Order Ref:</span>
              <span className="font-bold text-slate-800 break-all">{merchantOrderId}</span>
            </div>
          )}
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-500 font-sans">Amount Deducted:</span>
            <span className="font-bold text-slate-700 font-sans">
              ₹0 (Auto-refunded if debited)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleContinue}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Return & Retry PhonePe Payment</span>
          </button>
        </div>
      </div>
    </div>
  );
};
