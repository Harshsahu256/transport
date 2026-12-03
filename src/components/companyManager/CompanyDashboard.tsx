/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Truck, Users, Database, ShieldAlert, ArrowLeft } from 'lucide-react';

export const CompanyDashboard: React.FC = () => {
  const { shipments, transporters, companies, activeTenantId, setIsViewingCompanyLanding } = useLogistics();

  const activeCompany = companies.find(c => c.id === activeTenantId) || companies[0];

  if (activeCompany.status === 'Suspended') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setIsViewingCompanyLanding(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Company Portal Landing
          </button>
        </div>
        <div className="bg-rose-50 border border-rose-200 p-8 rounded-3xl text-center space-y-4 max-w-2xl mx-auto mt-12 shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-rose-950">Account Suspended</h2>
          <p className="text-xs font-bold text-rose-800">
            Your account has been suspended by SaaS Administrator.
          </p>
          <div className="p-4 bg-white rounded-2xl border border-rose-200 text-left space-y-1.5 shadow-xs">
            <p className="text-xs font-bold text-slate-700">Suspension Reason:</p>
            <p className="text-xs text-rose-700 font-medium">
              {activeCompany.suspensionReason || 'Operational audit failure, KYC documentation pending, or platform dues unpaid.'}
            </p>
            {activeCompany.suspendedAt && (
              <p className="text-[11px] text-slate-400 mt-2">Suspended At: {activeCompany.suspendedAt}</p>
            )}
          </div>
          <p className="text-xs text-slate-500 pt-2">Please contact platform support at support@aasmo.in to resolve this suspension and reactivate your portal.</p>
        </div>
      </div>
    );
  }

  const companyShipments = shipments.filter(s => s.companyId === activeCompany.id);
  const companyTransporters = transporters.filter(t => t.companyId === activeCompany.id);

  const activeShipmentsCount = companyShipments.filter(s => s.status !== 'Delivered').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-200/60 px-2.5 py-0.5 rounded-lg">GSTIN: {activeCompany.gstin}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{activeCompany.name} Operations Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">Tenant HQ: {activeCompany.address}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-700">
            <ShieldAlert className="w-4 h-4" /> Status: Active Registered
          </div>
          <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700">
            <Database className="w-4 h-4" /> ERP: {activeCompany.erpStatus}
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Shipments</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{activeShipmentsCount}</span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">In Dispatch</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Total LRs generated: {companyShipments.length}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Linked Transporters</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{companyTransporters.length}</span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">Active Partners</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Fleet network collaboration</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">ERP Sync Status</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-lg font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">Connected</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Real-time webhooks active</p>
        </div>
      </div>

      {/* Recent Activity / Shipments Table preview */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent LRs & Shipments</h2>
          <span className="text-xs font-medium text-slate-500">Showing latest dispatches for {activeCompany.name}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">LR Number</th>
                <th className="py-3 px-4">Origin → Destination</th>
                <th className="py-3 px-4">Consignee</th>
                <th className="py-3 px-4">Transporter</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Freight (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {companyShipments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No shipments dispatched yet for this tenant.
                  </td>
                </tr>
              ) : (
                companyShipments.slice(0, 5).map(ship => (
                  <tr key={ship.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{ship.lrNumber}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{ship.origin} → {ship.destination}</td>
                    <td className="py-3.5 px-4 text-slate-600">{ship.consigneeName}</td>
                    <td className="py-3.5 px-4 text-slate-700">{ship.transporterName}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        ship.status === 'Delivered' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                      }`}>
                        {ship.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">₹{ship.freightAmount.toLocaleString('en-IN')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
