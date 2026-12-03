import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { BillingPackage, PackagePurchase, CreditLog } from '../../types';
import { CreditCard, Package, Check, Sparkles, Clock, ShieldCheck, X, RefreshCw, AlertTriangle, FileText, Search, Zap, Database, Lock, ExternalLink } from 'lucide-react';
import { openPhonePePayment } from '../../utils/phonepe';

export const CreditStoreTab: React.FC = () => {
  const { billingPackages, transporters, activeTransporterId, packagePurchases, creditLogs, refreshState } = useLogistics();
  const [selectedPackageForCheckout, setSelectedPackageForCheckout] = useState<BillingPackage | null>(null);
  const [selectedInvoiceForView, setSelectedInvoiceForView] = useState<PackagePurchase | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<{
    transactionId: string;
    orderId: string;
    packageName: string;
    amount: number;
    credits: number;
  } | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Purchase history filters & pagination
  const [packageFilter, setPackageFilter] = useState('All');
  const [historyPage, setHistoryPage] = useState(1);
  const rowsPerPage = 5;

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const transporterPurchases = packagePurchases.filter(p => p.transporterId === activeTransporter.id);
  const transporterCreditLogs = creditLogs.filter(c => c.transporterId === activeTransporter.id);

  // Package Expiry calculation
  const packageExpiryDate = activeTransporter.packageExpiry ? new Date(activeTransporter.packageExpiry) : new Date(Date.now() + 30 * 86400000);
  const daysLeft = Math.ceil((packageExpiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const isExpired = daysLeft <= 0;
  const isExpiringSoon = daysLeft <= 7 && daysLeft > 0;

  // Credits Used calculation
  const totalCreditsAllotted = transporterPurchases.reduce((acc, p) => acc + p.creditsAllotted, 0);
  const creditsUsed = Math.max(0, totalCreditsAllotted - activeTransporter.creditsRemaining);

  const startPhonePeCheckout = async (mode: 'iframe' | 'redirect') => {
    if (!selectedPackageForCheckout) return;

    setPaymentError(null);
    setIsProcessingPayment(true);
    const pkg = selectedPackageForCheckout;

    await openPhonePePayment({
      amount: pkg.price,
      type: 'package_purchase',
      packageId: pkg.id,
      transporterId: activeTransporter.id,
      description: `${pkg.name} (${pkg.credits} LR Bill Credits)`,
      mode,
      notes: {
        transporterId: activeTransporter.id,
        packageId: pkg.id,
        packageName: pkg.name,
        credits: String(pkg.credits),
        type: 'package_purchase',
      },
      onSuccess: async (res) => {
        setIsProcessingPayment(false);
        await refreshState();
        setPaymentSuccess({
          transactionId: res.transactionId,
          orderId: res.phonepeOrderId || res.merchantOrderId,
          packageName: pkg.name,
          amount: pkg.price,
          credits: pkg.credits,
        });
        setSelectedPackageForCheckout(null);
      },
      onError: (msg) => {
        setIsProcessingPayment(false);
        setPaymentError(msg || 'PhonePe payment failed. Please try again.');
      },
      onDismiss: () => {
        setIsProcessingPayment(false);
      },
    });
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await startPhonePeCheckout('iframe');
  };

  const filteredPurchases = transporterPurchases.filter(pur => packageFilter === 'All' || pur.packageName === packageFilter);
  const totalPages = Math.ceil(filteredPurchases.length / rowsPerPage) || 1;
  const paginatedPurchases = filteredPurchases.slice((historyPage - 1) * rowsPerPage, historyPage * rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Expiry & Low Balance Banners */}
      {isExpired && (
        <div className="bg-rose-50 border border-rose-300 p-5 rounded-2xl flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 font-bold">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-950">Package Expired (Read-Only Mode)</h3>
              <p className="text-xs text-rose-800">Your SaaS subscription package has expired. New dispatch creation is blocked until a new package is purchased.</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-rose-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider">Expired</span>
        </div>
      )}

      {isExpiringSoon && !isExpired && (
        <div className="bg-amber-50 border border-amber-300 p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-900">Subscription Package Expiring Soon</h3>
              <p className="text-xs text-amber-700">Your plan expires in <span className="font-bold">{daysLeft} days</span>. Renew now to avoid service interruption.</p>
            </div>
          </div>
        </div>
      )}

      {/* Header & Current Balance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Credits Remaining</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700 tabular-nums">{activeTransporter.creditsRemaining}</span>
            <span className="text-xs text-slate-400">LR Bills</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Ready for dispatch generation</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Credits Consumed</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 tabular-nums">{creditsUsed}</span>
            <span className="text-xs text-slate-400">Used</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Total LRs dispatched to date</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Package Expiry Date</span>
          <div className="mt-2">
            <span className="text-lg font-bold text-slate-900 font-mono">{activeTransporter.packageExpiry || '2026-11-30'}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Active subscription validity</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Days Left</span>
          <div className="mt-2">
            <span className={`text-3xl font-extrabold tabular-nums ${daysLeft <= 7 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {daysLeft > 0 ? `${daysLeft} Days` : '0 Days'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Renewal countdown</p>
        </div>
      </div>

      {/* SaaS Package Store (Matching SaaS MoU Tier Detailed Cards) */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-4">SaaS Package Store (Instant Checkout & Activation)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {billingPackages.filter(p => p.status === 'Active').map(pkg => {
            const perBillCost = (pkg.price / pkg.credits).toFixed(2);

            return (
              <div key={pkg.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:border-indigo-300 transition-all">
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700 shrink-0 shadow-xs">
                        <Package className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900 leading-tight">{pkg.name}</h3>
                        <p className="text-[10px] text-slate-500 font-medium">Enterprise MoU Tier</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shrink-0">
                      🟢 Active
                    </span>
                  </div>

                  {/* Price & Per Bill Value Strip */}
                  <div className="flex items-baseline justify-between mb-2.5 pb-2.5 border-b border-slate-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl sm:text-2xl font-black text-slate-950 font-mono">
                        ₹{pkg.price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">/ {pkg.validityDays} Days</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-md font-mono">
                      <Zap className="w-2.5 h-2.5 text-amber-600" /> ₹{perBillCost}/LR
                    </span>
                  </div>

                  {/* MoU Parameters Strip (Compact 2-col + inline rows) */}
                  <div className="space-y-1.5 text-xs text-slate-700 my-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-center">
                        <span className="text-[10px] text-slate-500 font-medium">📦 Credits Limit</span>
                        <span className="text-xs font-bold text-slate-950 font-mono mt-0.5">{pkg.credits} LR Bills</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-center">
                        <span className="text-[10px] text-slate-500 font-medium">⏱️ Validity Period</span>
                        <span className="text-xs font-bold text-slate-950 font-mono mt-0.5">{pkg.validityDays} Days</span>
                      </div>
                    </div>

                    <div className="p-2 rounded-xl bg-indigo-50/50 border border-indigo-100/60 text-[11px] leading-tight">
                      <span className="font-bold text-indigo-950 inline-flex items-center gap-1">
                        <Database className="w-3 h-3 text-indigo-600" /> Retention:
                      </span>{' '}
                      <span className="text-indigo-900 font-medium">{pkg.dataRecoveryValidity || '3 Years Cloud Data Retention'}</span>
                    </div>

                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-[11px] leading-tight text-slate-600">
                      <span className="font-bold text-slate-900">📋 Rules:</span>{' '}
                      <span className="line-clamp-2">{pkg.usageRules || '1 Credit per LR generated. Auto-lock upon exhaustion.'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedPackageForCheckout(pkg)}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Purchase & Activate Instantly
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Credit Consumption Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Credit Consumption Log</h2>
          <p className="text-xs text-slate-500">Detailed ledger of credit deductions and refunds per shipment</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">LR Reference</th>
                <th className="px-6 py-3.5">Date & Time</th>
                <th className="px-6 py-3.5">Deducted</th>
                <th className="px-6 py-3.5">Refunded</th>
                <th className="px-6 py-3.5">Balance After</th>
                <th className="px-6 py-3.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {transporterCreditLogs.length > 0 ? (
                transporterCreditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-indigo-700">{log.lrNumber}</td>
                    <td className="px-6 py-4 font-mono text-slate-600">{log.date}</td>
                    <td className="px-6 py-4 font-bold text-rose-600 tabular-nums">{log.deducted > 0 ? `-${log.deducted}` : '-'}</td>
                    <td className="px-6 py-4 font-bold text-emerald-600 tabular-nums">{log.refunded > 0 ? `+${log.refunded}` : '-'}</td>
                    <td className="px-6 py-4 font-bold text-slate-900 tabular-nums">{log.balanceAfter} Credits</td>
                    <td className="px-6 py-4 text-slate-600">{log.description}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">No credit consumption logs recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Purchase History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Subscription Purchase History</h2>
            <p className="text-xs text-slate-500">Past package purchases and tax invoices</p>
          </div>
          <div>
            <select
              value={packageFilter}
              onChange={(e) => { setPackageFilter(e.target.value); setHistoryPage(1); }}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
            >
              <option value="All">Filter Package: All</option>
              {billingPackages.map(bp => (
                <option key={bp.id} value={bp.name}>{bp.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Package Name</th>
                <th className="px-6 py-3.5">Amount Paid</th>
                <th className="px-6 py-3.5">Credits Granted</th>
                <th className="px-6 py-3.5">Purchase Date</th>
                <th className="px-6 py-3.5">Expiry Date</th>
                <th className="px-6 py-3.5 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedPurchases.length > 0 ? (
                paginatedPurchases.map(pur => (
                  <tr key={pur.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-900">{pur.packageName}</td>
                    <td className="px-6 py-4 font-bold text-slate-900 tabular-nums">₹{pur.amountPaid.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4 font-bold text-indigo-700">+{pur.creditsAllotted} Credits</td>
                    <td className="px-6 py-4 font-mono text-slate-600">{pur.purchaseDate}</td>
                    <td className="px-6 py-4 font-mono text-slate-600">{pur.expiryDate}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedInvoiceForView(pur)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold flex items-center gap-1.5 ml-auto"
                      >
                        <FileText className="w-3.5 h-3.5" /> View Invoice
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">No purchase history found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Page {historyPage} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setHistoryPage(p => Math.max(p - 1, 1))}
              disabled={historyPage === 1}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setHistoryPage(p => Math.min(p + 1, totalPages))}
              disabled={historyPage === totalPages}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Instant Credit Checkout & Activation Modal - Single Screen No-Scroll */}
      {selectedPackageForCheckout && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                  <Zap className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Instant Credit Checkout & Activation</h3>
                  <p className="text-[11px] text-slate-500">Partner: <span className="font-bold text-slate-800">{activeTransporter.name}</span></p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedPackageForCheckout(null)} 
                className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="p-5 space-y-4 text-xs">
              {/* Selected Package Highlight Box */}
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block">Selected Package</span>
                    <h4 className="text-base font-black text-slate-900 mt-0.5">{selectedPackageForCheckout.name}</h4>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-black text-slate-950 font-mono">
                      ₹{selectedPackageForCheckout.price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-500 block">₹{(selectedPackageForCheckout.price / selectedPackageForCheckout.credits).toFixed(2)}/LR bill</span>
                  </div>
                </div>

                {/* 4 Key Details Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border border-indigo-100/80">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Credits</span>
                    <strong className="text-xs font-bold text-indigo-700 block mt-0.5">+{selectedPackageForCheckout.credits} LRs</strong>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-indigo-100/80">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Validity</span>
                    <strong className="text-xs font-bold text-slate-900 block mt-0.5">{selectedPackageForCheckout.validityDays} Days</strong>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-indigo-100/80">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Current Bal</span>
                    <strong className="text-xs font-bold text-slate-700 block mt-0.5">{activeTransporter.creditsRemaining} LRs</strong>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-emerald-200 bg-emerald-50/30">
                    <span className="text-[10px] text-emerald-800 font-bold uppercase block">New Balance</span>
                    <strong className="text-xs font-bold text-emerald-700 block mt-0.5">{activeTransporter.creditsRemaining + selectedPackageForCheckout.credits} LRs</strong>
                  </div>
                </div>

                {/* Single-line Package Highlights */}
                <div className="mt-3 pt-2.5 border-t border-indigo-100/80 flex items-center justify-between text-[11px] text-slate-600">
                  <span className="truncate">📦 {selectedPackageForCheckout.dataRecoveryValidity || 'Cloud Data Vault & Audit'}</span>
                  <span className="font-bold text-indigo-700 shrink-0 ml-2">⚡ Instant Activation</span>
                </div>
              </div>

              {/* PhonePe Gateway Trust Banner */}
              <div className="bg-purple-50/70 border border-purple-200/80 rounded-xl p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-100 border border-purple-200 text-purple-700 flex items-center justify-center font-bold">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block">PhonePe Secure Checkout (V2)</span>
                    <span className="text-[10px] text-slate-500">Supports UPI, RuPay, Visa, Mastercard, NetBanking</span>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-purple-700 bg-white px-2 py-0.5 rounded border border-purple-200">
                  Sandbox Active
                </span>
              </div>

              {paymentError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-semibold text-xs">
                  {paymentError}
                </div>
              )}

              {/* Billing Summary & Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Payable</span>
                  <span className="text-xl font-black text-slate-950 font-mono">
                    ₹{selectedPackageForCheckout.price.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentError(null);
                      setSelectedPackageForCheckout(null);
                    }}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingPayment}
                    className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap flex items-center gap-2 text-xs"
                  >
                    <CreditCard className="w-4 h-4" />
                    {isProcessingPayment ? 'Opening PhonePe...' : `Pay ₹${selectedPackageForCheckout.price.toLocaleString('en-IN')} via PhonePe`}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={() => startPhonePeCheckout('redirect')}
                  className="w-full py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-purple-600" />
                  <span>Open Full PhonePe Payment Page (Redirect Mode)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PhonePe Payment Success Modal */}
      {paymentSuccess && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs space-y-4 animate-fade-in text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold border border-emerald-200 shadow-sm">
              <Check className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-900">PhonePe Payment Successful!</h3>
              <p className="text-xs text-slate-500 mt-1">
                Your package <strong className="text-slate-900">{paymentSuccess.packageName}</strong> is instantly activated.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 font-mono">
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-slate-500 font-sans">PhonePe Txn ID:</span>
                <span className="font-bold text-purple-700 break-all">{paymentSuccess.transactionId}</span>
              </div>
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-slate-500 font-sans">Order ID:</span>
                <span className="font-bold text-slate-800 break-all">{paymentSuccess.orderId}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-sans">Amount Paid:</span>
                <span className="font-bold text-slate-900">₹{paymentSuccess.amount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-sans">Credits Credited:</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  +{paymentSuccess.credits} LR Bills
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-sans">New Credit Balance:</span>
                <span className="font-bold text-slate-900">{activeTransporter.creditsRemaining} Credits</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setPaymentSuccess(null)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs cursor-pointer text-xs"
              >
                Done / Return to Credit Store
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact & Clean Tax Invoice Card Modal */}
      {selectedInvoiceForView && (() => {
        const totalAmount = selectedInvoiceForView.amountPaid;
        const baseAmount = Math.round((totalAmount / 1.18) * 100) / 100;
        const gstAmount = Math.round((totalAmount - baseAmount) * 100) / 100;

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 text-xs space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-bold uppercase tracking-wider">
                    Tax Invoice
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">{selectedInvoiceForView.packageName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInvoiceForView(null)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Clean Invoice Card Details with Proper Alignment */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                {/* Meta Bar */}
                <div className="p-3 bg-white flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Invoice ID</span>
                    <span className="font-mono font-bold text-slate-900 text-xs">INV-2026-{selectedInvoiceForView.id}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Purchase Date</span>
                    <span className="font-medium text-slate-900 text-xs">{selectedInvoiceForView.purchaseDate}</span>
                  </div>
                </div>

                {/* Key-Value Details (Clean Label/Value Grid) */}
                <div className="p-3.5 space-y-2 bg-white">
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500 font-medium">Transporter:</span>
                    <span className="font-bold text-slate-900 text-right">{selectedInvoiceForView.transporterName}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500 font-medium">Company:</span>
                    <span className="font-semibold text-slate-800 text-right">{selectedInvoiceForView.companyName}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500 font-medium">Package:</span>
                    <span className="font-semibold text-slate-800 text-right">{selectedInvoiceForView.packageName}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500 font-medium">Credits Allotted:</span>
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-right">
                      +{selectedInvoiceForView.creditsAllotted} LRs
                    </span>
                  </div>
                </div>

                {/* Amount & Tax Breakdown (Clean Right-Aligned Numbers) */}
                <div className="p-3.5 bg-slate-50/80 space-y-1.5">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Taxable Base Value:</span>
                    <span className="font-mono font-medium">₹{baseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>GST (18%):</span>
                    <span className="font-mono font-medium">₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-xs">Amount Paid:</span>
                    <div className="text-right">
                      <span className="text-sm font-bold text-emerald-700 font-mono">
                        ₹{selectedInvoiceForView.amountPaid.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] text-emerald-600 font-semibold block">(GST Paid)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedInvoiceForView(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold transition-colors cursor-pointer text-xs shadow-xs"
                >
                  Close Invoice
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
