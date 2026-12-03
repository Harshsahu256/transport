import React from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Truck, Users, CreditCard, Layers, AlertTriangle, ArrowUpRight, CheckCircle2, Clock, Calendar, Bell, ShieldAlert, RefreshCw } from 'lucide-react';

interface TransporterDashboardProps {
  setActiveTab: (tab: string) => void;
}

export const TransporterDashboard: React.FC<TransporterDashboardProps> = ({ setActiveTab }) => {
  const { transporters, activeTransporterId, shipments, vehicles, drivers, activityLogs, discrepancyTickets } = useLogistics();

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const assignedShipments = shipments.filter(s => s.transporterId === activeTransporter.id);
  const transVehicles = vehicles.filter(v => v.transporterId === activeTransporter.id && v.status !== 'Deactivated');
  const transDrivers = drivers.filter(d => d.transporterId === activeTransporter.id && d.status !== 'Deactivated');
  const transTickets = (discrepancyTickets || []).filter(t => t.transporterId === activeTransporter.id);
  const openTicketsCount = transTickets.filter(t => t.status === 'Open' || t.status === 'In Investigation').length;

  const activeTripsCount = assignedShipments.filter(s => s.status !== 'Delivered' && s.status !== 'Cancelled').length;
  const pendingDeliveries = assignedShipments.filter(s => s.status !== 'Delivered' && s.status !== 'Cancelled').length;
  const completedDeliveries = assignedShipments.filter(s => s.status === 'Delivered').length;

  const isLowCredits = activeTransporter.creditsRemaining < 20;

  // Package Expiry calculation
  const hasActivePackage = Boolean(activeTransporter?.packageExpiry);
  const packageExpiryDate = hasActivePackage ? new Date(activeTransporter.packageExpiry!) : null;
  const daysLeft = packageExpiryDate ? Math.ceil((packageExpiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
  const isExpiringSoon = hasActivePackage && daysLeft <= 7 && daysLeft > 0;
  const isExpired = hasActivePackage && daysLeft <= 0;

  const recentLogs = activityLogs.filter(l => l.role === 'transporter_partner' || l.description.includes(activeTransporter.name)).slice(0, 5);

  if (activeTransporter.status === 'Suspended') {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 max-w-2xl mx-auto my-12 text-center space-y-4 shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-950">Account Suspended by Super Admin</h2>
        <p className="text-sm text-rose-800 font-medium leading-relaxed">
          Your account has been suspended by SaaS Administrator. Reason: <strong className="text-slate-950">{activeTransporter.suspensionReason || 'Operational policy violation'}</strong>. All actions are blocked. Please contact platform support.
        </p>
        {activeTransporter.suspendedAt && (
          <p className="text-xs text-slate-400">Suspended At: {activeTransporter.suspendedAt}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Credit Warning Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{activeTransporter.name} Fleet Operations</h1>
          <p className="text-xs text-slate-500 mt-0.5">Linked Tenant: {activeTransporter.companyName} | GSTIN: {activeTransporter.gstin}</p>
        </div>
        <button
          onClick={() => setActiveTab('credit_store')}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors shadow-sm self-start sm:self-auto"
        >
          <CreditCard className="w-4 h-4" /> Top-Up Bill Credits
        </button>
      </div>

      {/* Banners */}
      {isLowCredits && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-900">Low Bill Credits Warning</h3>
              <p className="text-xs text-amber-700">You have only <span className="font-bold">{activeTransporter.creditsRemaining} credits</span> remaining. Top up to continue accepting dispatches.</p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('credit_store')}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Buy Credit Package
          </button>
        </div>
      )}

      {(isExpiringSoon || isExpired) && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 font-bold">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-rose-900">
                {isExpired ? 'SaaS Package Expired' : 'SaaS Package Expiring Soon'}
              </h3>
              <p className="text-xs text-rose-700">
                {isExpired ? 'Your plan has expired. Renew immediately to restore full feature access.' : `Your subscription package expires in ${daysLeft} days.`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('credit_store')}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Renew Plan
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Assigned Shipments */}
        <div onClick={() => setActiveTab('shipments')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Assigned Shipments</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{assignedShipments.length}</span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
              {activeTripsCount} Active
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Total LRs dispatched to fleet</p>
        </div>

        {/* 2. Pending Deliveries */}
        <div onClick={() => setActiveTab('shipments')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Deliveries</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-amber-600 tabular-nums">{pendingDeliveries}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">In-transit or out for delivery</p>
        </div>

        {/* 3. Completed Deliveries */}
        <div onClick={() => setActiveTab('shipments')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Deliveries</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-emerald-600 tabular-nums">{completedDeliveries}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Successfully delivered with OTP</p>
        </div>

        {/* 4. Vehicles */}
        <div onClick={() => setActiveTab('vehicles')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fleet Vehicles</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{transVehicles.length}</span>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              {transVehicles.filter(v => v.status === 'Available').length} Available
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Multi-axle & container trucks</p>
        </div>

        {/* 5. Drivers */}
        <div onClick={() => setActiveTab('drivers')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Drivers</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{transDrivers.length}</span>
            <span className="text-xs font-medium text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
              {transDrivers.filter(d => d.status === 'Available').length} Ready
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Commercial DL rosters</p>
        </div>

        {/* 6. Discrepancy Tickets */}
        <div onClick={() => setActiveTab('tickets')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-rose-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Discrepancy Tickets</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{transTickets.length}</span>
            {openTicketsCount > 0 ? (
              <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                {openTicketsCount} Open
              </span>
            ) : (
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                0 Open
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Claims & damage investigations</p>
        </div>

        {/* 7. Available Credits */}
        <div onClick={() => setActiveTab('credit_store')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Bill Credits</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-indigo-700 tabular-nums">{activeTransporter.creditsRemaining} Credits</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Valid for LR generation</p>
        </div>

        {/* 8. Package Expiry */}
        <div onClick={() => setActiveTab('credit_store')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Package Expiry</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className={`text-2xl font-extrabold tabular-nums ${hasActivePackage && daysLeft <= 7 ? 'text-rose-600' : 'text-slate-900'}`}>
              {!hasActivePackage ? 'No Plan' : daysLeft > 0 ? `${daysLeft} Days` : 'Expired'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Subscription validity</p>
        </div>
      </div>

      {/* Status Breakdown & Recent Notifications Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Shipment Status Breakdown</h2>
          <div className="space-y-3">
            {[
              { label: 'Allocated', count: assignedShipments.filter(s => s.status === 'Allocated' || s.status === 'Allocated to Transporter').length, color: 'bg-blue-500' },
              { label: 'Picked Up', count: assignedShipments.filter(s => s.status === 'Picked Up').length, color: 'bg-indigo-500' },
              { label: 'In Transit', count: assignedShipments.filter(s => s.status === 'In Transit').length, color: 'bg-amber-500' },
              { label: 'Out for Delivery', count: assignedShipments.filter(s => s.status === 'Out for Delivery').length, color: 'bg-purple-500' },
              { label: 'Delivered', count: assignedShipments.filter(s => s.status === 'Delivered').length, color: 'bg-emerald-500' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${item.color}`}></span>
                  <span className="font-semibold text-slate-700">{item.label}</span>
                </div>
                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Last 5 Notifications / Activity Logs */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600" /> Recent Fleet Activity & Notifications
            </h2>
            <span className="text-xs text-slate-400 font-medium">Live Audit Log</span>
          </div>
          <div className="space-y-3">
            {recentLogs.length > 0 ? (
              recentLogs.map((log) => (
                <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{log.type}</p>
                    <p className="text-slate-600 mt-0.5">{log.description}</p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">{log.timestamp}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">No recent fleet activity logs recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
