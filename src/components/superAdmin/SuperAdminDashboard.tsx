import React from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Building2, Truck, CreditCard, Activity, TrendingUp, CheckCircle2, ShieldCheck, ArrowUpRight } from 'lucide-react';

interface SuperAdminDashboardProps {
  setActiveTab: (tab: string) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ setActiveTab }) => {
  const { companies, transporters, packagePurchases, activityLogs } = useLogistics();

  // Compute total SaaS revenue: Sum of all company registration fees + sum of all package purchases
  const totalRegFees = companies.reduce((sum, c) => sum + c.regFee, 0);
  const totalPackageSales = packagePurchases.reduce((sum, p) => sum + p.amountPaid, 0);
  const totalRevenue = totalRegFees + totalPackageSales;

  const activeCompaniesCount = companies.filter(c => c.status === 'Active').length;
  const totalTransportersCount = transporters.length;
  const totalPackagesSold = packagePurchases.length;

  return (
    <div className="space-y-6">
      {/* Header title */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Platform Overview & SaaS Metrics</h1>
        <p className="text-xs text-slate-500 mt-0.5">Real-time telemetry and revenue ledger for platform owner governance.</p>
      </div>

      {/* KPI Summary Cards (Clickable Drill-Downs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div
          onClick={() => setActiveTab('companies')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-indigo-600">Companies</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{companies.length}</span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              {activeCompaniesCount} Active
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Click to manage tenants →</p>
        </div>

        <div
          onClick={() => setActiveTab('transporters')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-blue-500 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-blue-600">Registered Transporters</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{totalTransportersCount}</span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">Fleet Partners</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Click to view directory →</p>
        </div>

        <div
          onClick={() => setActiveTab('ledger')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-emerald-600">Total SaaS Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" /> Click credit ledger →
          </p>
        </div>

        <div
          onClick={() => setActiveTab('packages')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-amber-500 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-amber-600">Packages Sold</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{totalPackagesSold}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Click billing packages →</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">System Health</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-600 tabular-nums">99.98%</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Zero downtime SLA</p>
        </div>
      </div>

      {/* Visual Charts / Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Revenue Trend */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Monthly Revenue Trend (₹ INR)</h2>
              <p className="text-xs text-slate-500">Combined registration fees and package credit purchases</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">
              <TrendingUp className="w-3.5 h-3.5" /> FY 2025-26
            </div>
          </div>

          <div className="h-64 flex items-end justify-between gap-3 pt-8 px-2 border-b border-slate-100">
            {[
              { month: 'Nov', rev: 0, height: '8%' },
              { month: 'Dec', rev: 0, height: '8%' },
              { month: 'Jan', rev: 0, height: '8%' },
              { month: 'Feb', rev: 0, height: '8%' },
              { month: 'Mar', rev: 0, height: '8%' },
              { month: 'Apr', rev: totalRevenue, height: totalRevenue > 0 ? '100%' : '8%' },
            ].map((item, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="text-[10px] font-bold text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  ₹{item.rev.toLocaleString('en-IN')}
                </div>
                <div
                  className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-t-lg transition-all duration-300"
                  style={{ height: item.height }}
                ></div>
                <span className="text-xs font-medium text-slate-500">{item.month}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-3 text-xs text-slate-500">
            <span>Registration Fees: ₹{totalRegFees.toLocaleString('en-IN')}</span>
            <span className="font-bold text-slate-900">Total Live Revenue: ₹{totalRevenue.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Transporter Package Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 mb-1">Package Tier Distribution</h2>
            <p className="text-xs text-slate-500 mb-4">Active subscriptions across fleet partners</p>

            {(() => {
              const total = packagePurchases.length || 0;
              const entCount = packagePurchases.filter(p => p.packageId === 'pkg-3' || p.packageName.includes('Enterprise')).length;
              const comCount = packagePurchases.filter(p => p.packageId === 'pkg-2' || p.packageName.includes('Commercial')).length;
              const startCount = packagePurchases.filter(p => p.packageId === 'pkg-1' || p.packageName.includes('Starter')).length;
              const entPct = total > 0 ? Math.round((entCount / total) * 100) : 0;
              const comPct = total > 0 ? Math.round((comCount / total) * 100) : 0;
              const startPct = total > 0 ? Math.round((startCount / total) * 100) : 0;

              return (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>Enterprise Logistics Bundle (1,000 Credits)</span>
                      <span className="tabular-nums">{entPct}% ({entCount})</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${entPct}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>Commercial Fleet Package (200 Credits)</span>
                      <span className="tabular-nums">{comPct}% ({comCount})</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full" style={{ width: `${comPct}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>Starter Tier Package (50 Credits)</span>
                      <span className="tabular-nums">{startPct}% ({startCount})</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${startPct}%` }}></div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="mt-6 p-3 bg-slate-50 rounded-xl border border-slate-200/60">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Active Packages Sold: {totalPackagesSold}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Transporters can purchase credit packages anytime from the Credit Store.</p>
          </div>
        </div>
      </div>

      {/* Recent Activity Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Recent Platform Activity Ledger</h2>
            <p className="text-xs text-slate-500">Live feed of tenant onboarding, package purchases, and system events</p>
          </div>
          <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">
            {activityLogs.length} Events Recorded
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {activityLogs.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-400">
              No activity events recorded yet. Events will appear here as actions are performed.
            </div>
          ) : (
            activityLogs.slice(0, 5).map(log => (
              <div key={log.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-xs">
                    {log.role === 'super_admin' ? 'SA' : log.role === 'company_manager' ? 'CM' : 'TP'}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{log.type}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{log.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  {log.amount && (
                    <span className="text-xs font-bold text-emerald-600 block tabular-nums">
                      +₹{log.amount.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">{log.timestamp}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
