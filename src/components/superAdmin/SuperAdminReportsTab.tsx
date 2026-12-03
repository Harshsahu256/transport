import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Printer } from 'lucide-react';

export const SuperAdminReportsTab: React.FC = () => {
  const { companies, packagePurchases, shipments, discrepancyTickets } = useLogistics();
  const [reportType, setReportType] = useState<'financial' | 'companies' | 'disputes'>('financial');

  // Essential summary calculations
  const totalRegFees = companies.reduce((sum, c) => sum + (c.regFee || 0), 0);
  const totalPackageSales = packagePurchases.reduce((sum, p) => sum + p.amountPaid, 0);
  const totalRevenue = totalRegFees + totalPackageSales;

  const totalShipments = shipments.length;
  const deliveredShipments = shipments.filter((s) => s.status === 'Delivered').length;

  return (
    <div className="space-y-5">
      {/* Simple Header + Print Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Super Admin Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Simple overview of revenue, company shipments, and dispute tickets.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" /> Print Report
        </button>
      </div>

      {/* Simple Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Total Revenue</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Total Shipments (Delivered / Total)</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            {deliveredShipments} / {totalShipments}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Dispute Tickets</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{discrepancyTickets.length}</p>
        </div>
      </div>

      {/* Simple Report Type Switcher */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setReportType('financial')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            reportType === 'financial'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          1. Revenue Report
        </button>
        <button
          onClick={() => setReportType('companies')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            reportType === 'companies'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          2. Company Shipments Report
        </button>
        <button
          onClick={() => setReportType('disputes')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            reportType === 'disputes'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          3. Dispute Tickets Report
        </button>
      </div>

      {/* Simple Report Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {reportType === 'financial' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {c.createdAt || '15 Jan 2026'}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      Company Registration Fee
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      ₹{c.regFee.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                        Paid
                      </span>
                    </td>
                  </tr>
                ))}
                {packagePurchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {p.purchaseDate}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      {p.transporterName}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      Package ({p.packageName})
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      ₹{p.amountPaid.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                        Paid
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'companies' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="px-4 py-3">Company Name</th>
                  <th className="px-4 py-3">GSTIN</th>
                  <th className="px-4 py-3">Total Shipments</th>
                  <th className="px-4 py-3">Delivered</th>
                  <th className="px-4 py-3">In Transit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {companies.map((comp) => {
                  const compShipments = shipments.filter((s) => s.companyId === comp.id);
                  const compDelivered = compShipments.filter(
                    (s) => s.status === 'Delivered'
                  ).length;
                  const compTransit = compShipments.length - compDelivered;

                  return (
                    <tr key={comp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        {comp.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {comp.gstin}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                        {compShipments.length}
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700 whitespace-nowrap">
                        {compDelivered}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-700 whitespace-nowrap">
                        {compTransit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {reportType === 'disputes' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="px-4 py-3">Ticket No</th>
                  <th className="px-4 py-3">LR Number</th>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Transporter</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {discrepancyTickets.length > 0 ? (
                  discrepancyTickets.map((tck) => (
                    <tr key={tck.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {tck.ticketNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {tck.lrNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-rose-700 whitespace-nowrap">
                        {tck.category}
                      </td>
                      <td className="px-4 py-3 text-slate-800 whitespace-nowrap">
                        {tck.companyName}
                      </td>
                      <td className="px-4 py-3 text-slate-800 whitespace-nowrap">
                        {tck.transporterName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                            tck.status === 'Resolved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {tck.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No dispute tickets found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
