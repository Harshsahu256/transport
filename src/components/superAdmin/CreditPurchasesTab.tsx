/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Eye, X, Printer, Search } from 'lucide-react';

interface SimpleReceiptData {
  id: string;
  date: string;
  paidBy: string;
  gstinOrCompany: string;
  paymentFor: string;
  amount: number;
  status: string;
}

export const CreditPurchasesTab: React.FC = () => {
  const { packagePurchases, companies } = useLogistics();
  const [activeTab, setActiveTab] = useState<'packages' | 'registrations'>('packages');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<SimpleReceiptData | null>(null);

  // Registration fee records from companies
  const registrationPayments = companies.map((comp, idx) => ({
    id: `REG-${2026}-${101 + idx}`,
    companyName: comp.name,
    gstin: comp.gstin,
    amount: comp.regFee || 25000,
    date: comp.submittedAt || comp.createdAt || '15 Jan 2026',
    status: 'Paid',
  }));

  // Simple Revenue Totals
  const totalPackageRevenue = packagePurchases.reduce((sum, p) => sum + p.amountPaid, 0);
  const totalRegistrationRevenue = registrationPayments.reduce((sum, r) => sum + r.amount, 0);
  const grandTotalRevenue = totalPackageRevenue + totalRegistrationRevenue;

  // Filtered lists
  const filteredPackages = packagePurchases.filter(
    (p) =>
      p.transporterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.packageName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredRegistrations = registrationPayments.filter(
    (r) =>
      r.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.gstin.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* Simple Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Revenue Ledger & Payment History</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Simple record of package purchases and company registration fee payments.
        </p>
      </div>

      {/* Simple Summary Strip (Only Essential Totals) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Total Revenue</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            ₹{grandTotalRevenue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Package Purchases Revenue</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalPackageRevenue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Company Registration Fees</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalRegistrationRevenue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Simple Tab Switcher + Search */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('packages')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'packages'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Package Purchases ({packagePurchases.length})
          </button>
          <button
            onClick={() => setActiveTab('registrations')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'registrations'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Company Registration Fees ({registrationPayments.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900"
          />
        </div>
      </div>

      {/* Simple Payment History Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'packages' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Transporter</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Amount Paid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredPackages.length > 0 ? (
                  filteredPackages.map((pur) => (
                    <tr key={pur.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {pur.purchaseDate}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        {pur.transporterName}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {pur.companyName}
                      </td>
                      <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">
                        {pur.packageName} ({pur.creditsAllotted} Credits)
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        ₹{pur.amountPaid.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          Paid
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() =>
                            setSelectedReceipt({
                              id: pur.id,
                              date: pur.purchaseDate,
                              paidBy: pur.transporterName,
                              gstinOrCompany: `Company: ${pur.companyName}`,
                              paymentFor: `${pur.packageName} (${pur.creditsAllotted} Credits)`,
                              amount: pur.amountPaid,
                              status: 'Paid',
                            })
                          }
                          title="View Receipt"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No package purchase records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Company Name</th>
                  <th className="px-4 py-3">GSTIN</th>
                  <th className="px-4 py-3">Fee Paid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRegistrations.length > 0 ? (
                  filteredRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{reg.date}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        {reg.companyName}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {reg.gstin}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        ₹{reg.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          Paid
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() =>
                            setSelectedReceipt({
                              id: reg.id,
                              date: reg.date,
                              paidBy: reg.companyName,
                              gstinOrCompany: `GSTIN: ${reg.gstin}`,
                              paymentFor: 'One-Time Company Registration Fee',
                              amount: reg.amount,
                              status: 'Paid',
                            })
                          }
                          title="View Receipt"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No registration payment records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Simple View Payment Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-300">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Payment Receipt</h3>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Receipt No:</span>
                <span className="font-mono font-bold text-slate-900">{selectedReceipt.id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Date:</span>
                <span className="font-semibold text-slate-900">{selectedReceipt.date}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Paid By:</span>
                <span className="font-bold text-slate-900">{selectedReceipt.paidBy}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Details:</span>
                <span className="font-medium text-slate-800">{selectedReceipt.gstinOrCompany}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Payment For:</span>
                <span className="font-semibold text-slate-900">{selectedReceipt.paymentFor}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Status:</span>
                <span className="font-bold text-emerald-700">{selectedReceipt.status}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="font-bold text-slate-900">Total Amount Paid:</span>
                <span className="text-base font-bold text-slate-900">
                  ₹{selectedReceipt.amount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
