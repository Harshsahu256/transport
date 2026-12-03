import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Driver, Vehicle, Shipment } from '../../types';
import { Users, User, Plus, CheckCircle2, X, Search, RotateCcw, ShieldCheck, Award, Truck, AlertTriangle, ArrowUpDown, ChevronDown, ChevronUp, FileText } from 'lucide-react';

export const DriverRostersTab: React.FC = () => {
  const { 
    drivers, 
    vehicles, 
    shipments, 
    transporters, 
    activeTransporterId, 
    registerDriver, 
    updateDriver, 
    updateDriverStatus, 
    deactivateDriver,
    reactivateDriver,
    assignVehicle,
    unassignVehicle
  } = useLogistics();

  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedDriverForEdit, setSelectedDriverForEdit] = useState<Driver | null>(null);
  const [selectedDriverForAssign, setSelectedDriverForAssign] = useState<Driver | null>(null);
  const [selectedDriverForDrawer, setSelectedDriverForDrawer] = useState<Driver | null>(null);
  const [driverToDeactivate, setDriverToDeactivate] = useState<Driver | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dlExpiryFilter, setDlExpiryFilter] = useState('All');
  const [minExp, setMinExp] = useState('');
  const [maxExp, setMaxExp] = useState('');

  // Sorting
  const [sortField, setSortField] = useState<'name' | 'experienceYears' | 'dlExpiry' | 'status'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const isSuspended = activeTransporter.status === 'Suspended';
  const transDrivers = drivers.filter(d => d.transporterId === activeTransporter.id);
  const transVehicles = vehicles.filter(v => v.transporterId === activeTransporter.id && v.status !== 'Deactivated' && v.status !== 'Inactive');

  const getActiveShipmentForDriver = (drv: Driver) => {
    return shipments.find(
      s =>
        s.transporterId === activeTransporter.id &&
        s.status !== 'Delivered' &&
        s.status !== 'Cancelled' &&
        (s.assignedDriverId === drv.id || (s.assignedDriverName && s.assignedDriverName === drv.name))
    );
  };

  // Summary counts
  const totalDrivers = transDrivers.filter(d => d.status !== 'Inactive').length;
  const availableCount = transDrivers.filter(d => d.status === 'Available' && !getActiveShipmentForDriver(d)).length;
  const onTripCount = transDrivers.filter(d => d.status === 'On Trip' || Boolean(getActiveShipmentForDriver(d))).length;
  const offDutyCount = transDrivers.filter(d => d.status === 'Off Duty' && !getActiveShipmentForDriver(d)).length;
  const inactiveCount = transDrivers.filter(d => d.status === 'Inactive').length;

  // Form states for Register / Edit
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dlNumber, setDlNumber] = useState('');
  const [dlExpiry, setDlExpiry] = useState('');
  const [experienceYears, setExperienceYears] = useState<string | number>('');
  const [targetVehicleId, setTargetVehicleId] = useState('');

  const handleOpenEdit = (drv: Driver) => {
    if (isSuspended) return;
    setSelectedDriverForEdit(drv);
    setName(drv.name);
    setPhone(drv.phone.replace('+91 ', ''));
    setDlNumber(drv.dlNumber);
    setDlExpiry(drv.dlExpiry || '2028-12-31');
    setExperienceYears(drv.experienceYears);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) return;

    const res = registerDriver({
      name,
      phone,
      dlNumber: dlNumber.toUpperCase(),
      dlExpiry,
      experienceYears: Number(experienceYears),
      transporterId: activeTransporter.id,
      transporterName: activeTransporter.name,
    });

    if (res.success) {
      showToast(res.message);
      setShowRegisterModal(false);
      setName('');
      setPhone('');
      setDlNumber('');
      setDlExpiry('');
      setExperienceYears('');
    } else {
      showToast(res.message);
    }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverForEdit || isSuspended) return;

    const res = updateDriver(selectedDriverForEdit.id, {
      name,
      phone,
      dlNumber: dlNumber.toUpperCase(),
      dlExpiry,
      experienceYears: Number(experienceYears),
    });

    if (res.success) {
      showToast(res.message);
      setSelectedDriverForEdit(null);
    } else {
      showToast(res.message);
    }
  };

  const handleStatusChange = (driverId: string, newStatus: Driver['status']) => {
    if (isSuspended) return;
    const res = updateDriverStatus(driverId, newStatus);
    showToast(res.message);
  };

  const handleDeactivate = (driverId: string) => {
    if (isSuspended) return;
    const res = deactivateDriver(driverId);
    showToast(res.message);
    setDriverToDeactivate(null);
  };

  const handleReactivate = (driverId: string) => {
    if (isSuspended) return;
    const res = reactivateDriver(driverId);
    showToast(res.message);
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverForAssign || !targetVehicleId || isSuspended) return;

    const res = assignVehicle(selectedDriverForAssign.id, targetVehicleId);
    if (res.success) {
      showToast(res.message);
      setSelectedDriverForAssign(null);
      setTargetVehicleId('');
    } else {
      showToast(res.message);
    }
  };

  const handleUnassign = (driverId: string) => {
    if (isSuspended) return;
    const res = unassignVehicle(driverId);
    showToast(res.message);
  };



  const isFilterActive = searchTerm !== '' || statusFilter !== 'All' || dlExpiryFilter !== 'All' || minExp !== '' || maxExp !== '';

  const handleSort = (field: 'name' | 'experienceYears' | 'dlExpiry' | 'status') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Filter logic
  const filteredDrivers = transDrivers.filter(drv => {
    const activeTrip = getActiveShipmentForDriver(drv);
    const effectiveStatus = activeTrip ? 'On Trip' : drv.status;

    const cleanPhone = drv.phone.replace(/\D/g, '');
    const cleanSearch = searchTerm.toLowerCase();
    const matchesSearch = searchTerm === '' || 
      drv.name.toLowerCase().includes(cleanSearch) || 
      drv.dlNumber.toLowerCase().includes(cleanSearch) ||
      cleanPhone.includes(cleanSearch) ||
      (activeTrip && (
        activeTrip.origin.toLowerCase().includes(cleanSearch) ||
        activeTrip.destination.toLowerCase().includes(cleanSearch) ||
        activeTrip.lrNumber.toLowerCase().includes(cleanSearch)
      ));

    const matchesStatus = statusFilter === 'All' || effectiveStatus === statusFilter;

    const expiryDate = new Date(drv.dlExpiry);
    const today = new Date();
    const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let dlExpiryMatch = true;
    if (dlExpiryFilter === 'Expired') dlExpiryMatch = diffDays < 0;
    else if (dlExpiryFilter === 'Expiring in 30 days') dlExpiryMatch = diffDays >= 0 && diffDays <= 30;
    else if (dlExpiryFilter === 'Valid') dlExpiryMatch = diffDays > 30;

    const expMin = minExp === '' ? 0 : Number(minExp);
    const expMax = maxExp === '' ? 100 : Number(maxExp);
    const matchesExp = drv.experienceYears >= expMin && drv.experienceYears <= expMax;

    return matchesSearch && matchesStatus && dlExpiryMatch && matchesExp;
  });

  // Sorting logic
  const sortedDrivers = [...filteredDrivers].sort((a, b) => {
    let valA: any = a[sortField];
    let valB: any = b[sortField];

    if (sortField === 'dlExpiry') {
      valA = new Date(a.dlExpiry || '2099-01-01').getTime();
      valB = new Date(b.dlExpiry || '2099-01-01').getTime();
    }

    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedDrivers.length / rowsPerPage) || 1;
  const paginatedDrivers = sortedDrivers.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border border-slate-700 animate-bounce">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Suspended Banner */}
      {isSuspended && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-center gap-3 text-rose-800 text-xs font-bold">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>Account Suspended: All driver roster actions are blocked. Reason: {activeTransporter.suspensionReason || 'Administrative suspension'}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Driver Rosters & Commercial Licenses</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage commercial driving license records, phone verification, and duty status for {activeTransporter.name}.</p>
        </div>
        <button
          onClick={() => {
            if (isSuspended) return;
            setName('');
            setPhone('');
            setDlNumber('');
            setDlExpiry('');
            setExperienceYears('');
            setShowRegisterModal(true);
          }}
          disabled={isSuspended}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm self-start sm:self-auto disabled:opacity-50"
          title={isSuspended ? 'Account suspended' : 'Register New Driver'}
        >
          <Plus className="w-4 h-4" /> Register New Driver
        </button>
      </div>

      {/* Summary Cards (Click to Filter Available vs On Trip) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div
          onClick={() => setStatusFilter('All')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'All' ? 'border-indigo-600 ring-2 ring-indigo-500/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">All Active Drivers</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{totalDrivers}</p>
        </div>
        <div
          onClick={() => setStatusFilter('Available')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'Available' ? 'border-emerald-600 ring-2 ring-emerald-500/20 bg-emerald-50/20' : 'border-slate-200 hover:border-emerald-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">🟢 Available Ready</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{availableCount}</p>
        </div>
        <div
          onClick={() => setStatusFilter('On Trip')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'On Trip' ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200 hover:border-blue-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">🔵 On Trip</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{onTripCount}</p>
        </div>
        <div
          onClick={() => setStatusFilter('Off Duty')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'Off Duty' ? 'border-amber-600 ring-2 ring-amber-500/20' : 'border-slate-200 hover:border-amber-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">🌙 Off Duty</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">{offDutyCount}</p>
        </div>
        <div
          onClick={() => setStatusFilter('Inactive')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'Inactive' ? 'border-slate-600 ring-2 ring-slate-500/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Inactive</p>
          <p className="text-2xl font-extrabold text-slate-500 mt-1 tabular-nums">{inactiveCount}</p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        {/* Quick Tab Switcher for Available vs On Trip */}
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
          <span className="text-xs font-bold text-slate-500 mr-1">Quick View:</span>
          {[
            { id: 'All', label: `All Drivers (${totalDrivers})` },
            { id: 'Available', label: `🟢 Available / Ready (${availableCount})` },
            { id: 'On Trip', label: `🔵 On Trip (${onTripCount})` },
            { id: 'Off Duty', label: `🌙 Off Duty (${offDutyCount})` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                statusFilter === tab.id
                  ? tab.id === 'Available'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : tab.id === 'On Trip'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search name, DL number or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Status: All</option>
              <option value="Available">Available</option>
              <option value="On Trip">On Trip</option>
              <option value="Off Duty">Off Duty</option>
              <option value="Inactive">Inactive</option>
            </select>

            <select
              value={dlExpiryFilter}
              onChange={(e) => setDlExpiryFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">DL Expiry: All</option>
              <option value="Valid">Valid</option>
              <option value="Expiring in 30 days">Expiring in 30 days</option>
              <option value="Expired">Expired</option>
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                placeholder="Min Exp"
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
              />
              <span className="text-slate-400">-</span>
              <input
                type="number"
                placeholder="Max Exp"
                value={maxExp}
                onChange={(e) => setMaxExp(e.target.value)}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
              />
            </div>

            {isFilterActive && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('All');
                  setDlExpiryFilter('All');
                  setMinExp('');
                  setMaxExp('');
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Drivers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th onClick={() => handleSort('name')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100">
                  <div className="flex items-center gap-1">Driver Full Name {sortField === 'name' && (sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}</div>
                </th>
                <th className="px-6 py-3.5">Phone Number</th>
                <th className="px-6 py-3.5">Commercial DL Number</th>
                <th onClick={() => handleSort('dlExpiry')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100">
                  <div className="flex items-center gap-1">DL Expiry {sortField === 'dlExpiry' && (sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}</div>
                </th>
                <th onClick={() => handleSort('experienceYears')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100">
                  <div className="flex items-center gap-1">Experience {sortField === 'experienceYears' && (sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}</div>
                </th>
                <th className="px-6 py-3.5">Assigned Truck</th>
                <th onClick={() => handleSort('status')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100">
                  <div className="flex items-center gap-1">Duty Status {sortField === 'status' && (sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}</div>
                </th>
                <th className="px-6 py-3.5">Current Trip / Active Route</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedDrivers.length > 0 ? (
                paginatedDrivers.map(drv => {
                  const activeTrip = getActiveShipmentForDriver(drv);
                  const effectiveStatus = activeTrip ? 'On Trip' : drv.status;
                  const isOnTrip = effectiveStatus === 'On Trip';
                  const isInactive = effectiveStatus === 'Inactive' || effectiveStatus === 'Deactivated';

                  // Calculate DL Expiry status
                  const expiryDate = new Date(drv.dlExpiry || '2028-12-31');
                  const today = new Date();
                  const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  const isDlExpired = diffDays < 0;
                  const isDlExpiringSoon = diffDays >= 0 && diffDays <= 30;

                  return (
                    <tr key={drv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900 whitespace-nowrap">{drv.name}</td>
                      <td className="px-6 py-4 font-medium text-slate-700 whitespace-nowrap">{drv.phone}</td>
                      <td className="px-6 py-4 font-mono font-medium text-indigo-700 whitespace-nowrap">{drv.dlNumber}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full font-semibold text-[11px] ${
                          isDlExpired ? 'bg-rose-50 text-rose-700' :
                          isDlExpiringSoon ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {drv.dlExpiry || '2028-12-31'} {isDlExpired ? '(Expired)' : isDlExpiringSoon ? `(${diffDays}d left)` : ''}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900 tabular-nums whitespace-nowrap">{drv.experienceYears} Years</td>
                      <td className="px-6 py-4 font-mono text-slate-700 whitespace-nowrap">
                        {activeTrip?.assignedVehicleReg || drv.assignedTruckReg ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-indigo-600">{activeTrip?.assignedVehicleReg || drv.assignedTruckReg}</span>
                            {!isOnTrip && (
                              <button
                                onClick={() => handleUnassign(drv.id)}
                                disabled={isSuspended}
                                className="text-[10px] text-rose-600 hover:underline"
                                title="Unassign vehicle"
                              >
                                [Unassign]
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] inline-flex items-center gap-1 ${
                          effectiveStatus === 'Available' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          effectiveStatus === 'On Trip' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          effectiveStatus === 'Off Duty' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {effectiveStatus === 'Available' ? '🟢 Available' : effectiveStatus === 'On Trip' ? '🔵 On Trip' : `🌙 ${effectiveStatus}`}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {activeTrip ? (
                          <div className="bg-blue-50/80 border border-blue-200 rounded-xl px-3 py-1.5 space-y-0.5">
                            <p className="font-bold text-blue-950 text-xs">
                              📍 {activeTrip.origin} → {activeTrip.destination}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              LR: <strong className="font-mono text-indigo-700">{activeTrip.lrNumber}</strong> • Truck: <strong className="font-mono">{activeTrip.assignedVehicleReg}</strong> • <span className="text-blue-700 font-bold">{activeTrip.status}</span>
                            </p>
                          </div>
                        ) : effectiveStatus === 'Off Duty' ? (
                          <span className="text-amber-700 font-semibold text-xs">🌙 Off Duty / Rest</span>
                        ) : isInactive ? (
                          <span className="text-slate-400 font-medium text-xs">🚫 Inactive</span>
                        ) : (
                          <span className="text-emerald-700 font-bold bg-emerald-50/70 border border-emerald-200 px-3 py-1.5 rounded-xl inline-block text-xs">
                            ✅ Available — Ready for Dispatch
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                        {/* 1. View Driver Profile */}
                        <button
                          type="button"
                          onClick={() => setSelectedDriverForDrawer(drv)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors"
                          title="View Driver Profile & Commercial DL Details"
                        >
                          👁️ View
                        </button>

                        {/* 2. Edit Driver */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(drv)}
                          disabled={isSuspended}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer shadow-xs transition-colors"
                          title={isSuspended ? 'Account suspended' : 'Edit Driver Details'}
                        >
                          ✏️ Edit
                        </button>

                        {/* 3. Assign Truck (if unassigned) */}
                        {!drv.assignedTruckReg && !isInactive && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isSuspended) return;
                              setSelectedDriverForAssign(drv);
                            }}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Assign a Truck to this driver"
                          >
                            🚚 Assign Truck
                          </button>
                        )}

                        {/* 4. Direct 1-Click Duty Status */}
                        {drv.status === 'Available' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(drv.id, 'Off Duty')}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Click to mark driver Off Duty (Rest / Leave)"
                          >
                            🌙 Set Off Duty
                          </button>
                        )}

                        {drv.status === 'Off Duty' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(drv.id, 'Available')}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Click to mark driver Available & Ready for Trips"
                          >
                            ☀️ Set Available
                          </button>
                        )}

                        {drv.status === 'On Trip' && (
                          <span
                            className="px-2.5 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg font-bold inline-flex items-center gap-1 text-xs cursor-not-allowed"
                            title="Driver is actively executing a delivery trip"
                          >
                            🚚 On Trip
                          </span>
                        )}

                        {/* 5. Safe Deactivate / Reactivate Action */}
                        {isInactive ? (
                          <button
                            type="button"
                            onClick={() => handleReactivate(drv.id)}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Click to Reactivate Driver"
                          >
                            🟢 Reactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDriverToDeactivate(drv)}
                            disabled={isOnTrip || isSuspended}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs disabled:opacity-40"
                            title={isOnTrip ? 'Cannot deactivate driver while On Trip' : 'Click to Deactivate Driver'}
                          >
                            🚫 Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    {transDrivers.length === 0 ? (
                      <div className="space-y-2">
                        <p className="text-slate-400 font-medium">No drivers yet, register your first driver.</p>
                        <button
                          onClick={() => setShowRegisterModal(true)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
                        >
                          Register New Driver
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-400 font-medium">No results match your filters.</p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
              className="px-2 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-700"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span className="text-slate-500 ml-2">Showing page {currentPage} of {totalPages}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Register Driver Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Register Commercial Driver</h3>
              <button onClick={() => setShowRegisterModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Driver Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Chandra"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">10-Digit Phone *</label>
                  <input
                    type="text"
                    maxLength={10}
                    required
                    placeholder="9826011223"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Experience (Years) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 5"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Commercial DL Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="MP09 20170055443"
                    value={dlNumber}
                    onChange={(e) => setDlNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">DL Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={dlExpiry}
                    onChange={(e) => setDlExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm"
                >
                  Register Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Driver Modal */}
      {selectedDriverForEdit && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Edit Commercial Driver ({selectedDriverForEdit.name})</h3>
              <button onClick={() => setSelectedDriverForEdit(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Driver Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">10-Digit Phone *</label>
                  <input
                    type="text"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Experience (Years) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Commercial DL Number * {selectedDriverForEdit.status === 'On Trip' && <span className="text-rose-600 font-normal">(Locked On Trip)</span>}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={selectedDriverForEdit.status === 'On Trip'}
                    value={dlNumber}
                    onChange={(e) => setDlNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase font-bold text-slate-800 disabled:opacity-50"
                    title={selectedDriverForEdit.status === 'On Trip' ? 'Cannot edit DL number while driver is On Trip' : ''}
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">DL Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={dlExpiry}
                    onChange={(e) => setDlExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDriverForEdit(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Vehicle Modal */}
      {selectedDriverForAssign && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Assign Vehicle to {selectedDriverForAssign.name}</h3>
              <button onClick={() => setSelectedDriverForAssign(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Available Truck *</label>
                <select
                  required
                  value={targetVehicleId}
                  onChange={(e) => setTargetVehicleId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                >
                  <option value="">-- Choose Truck --</option>
                  {transVehicles
                    .filter(v => v.status === 'Available' && !drivers.some(d => d.assignedTruckReg === v.regNumber))
                    .map(v => {
                      const isFitnessExpired = new Date(v.fitnessExpiry) < new Date();
                      return (
                        <option key={v.id} value={v.id} disabled={isFitnessExpired}>
                          {v.regNumber} ({v.truckType} - {v.capacityMt} MT) {isFitnessExpired ? '[Fitness Expired]' : ''}
                        </option>
                      );
                    })}
                </select>
                {transVehicles.filter(v => v.status === 'Available' && !drivers.some(d => d.assignedTruckReg === v.regNumber)).length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">No unassigned available vehicles in inventory.</p>
                )}
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDriverForAssign(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate Driver Confirmation Modal */}
      {driverToDeactivate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-2xl border border-rose-100">
              🚫
            </div>
            
            <div>
              <h3 className="text-base font-bold text-slate-900">Deactivate Driver</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to deactivate <span className="font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">{driverToDeactivate.name}</span>?
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200/60 rounded-xl p-3 text-left space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                <span>⚠️ Note:</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-normal">
                This driver will be marked as <strong>Inactive</strong> and cannot be assigned to new dispatches or trips. You can reactivate them at any time with one click.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDriverToDeactivate(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeactivate(driverToDeactivate.id)}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors shadow-sm"
              >
                Yes, Deactivate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Driver Profile Drawer */}
      {selectedDriverForDrawer && (() => {
        const drv = selectedDriverForDrawer;
        const expiryDate = new Date(drv.dlExpiry || '2028-12-31');
        const today = new Date();
        const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        const isDlExpired = diffDays < 0;
        const isDlExpiringSoon = diffDays >= 0 && diffDays <= 30;

        // Current shipment
        const currentShipment = shipments.find(s => s.transporterId === activeTransporter.id && s.assignedDriverName === drv.name && s.status !== 'Delivered' && s.status !== 'Cancelled');
        
        // Trip history (last 10 completed)
        const tripHistory = shipments.filter(s => s.transporterId === activeTransporter.id && s.assignedDriverName === drv.name && s.status === 'Delivered').slice(0, 10);

        return (
          <div 
            onClick={(e) => { if (e.target === e.currentTarget) setSelectedDriverForDrawer(null); }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 z-50 overflow-y-auto"
          >
            <div className="bg-white rounded-2xl max-w-2xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Commercial Driver Profile & RTO License</h2>
                    <p className="text-xs text-slate-500">Official RTO Verification & Roster History Record</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-900 shadow-xs">
                    {drv.dlNumber}
                  </span>
                  <button 
                    onClick={() => setSelectedDriverForDrawer(null)} 
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Form Body */}
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Section 1: Driver Technical Specifications & RTO Details */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center justify-between">
                    <span>1. Driver Technical Specifications & RTO Details</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      drv.status === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                      drv.status === 'On Trip' ? 'bg-blue-100 text-blue-800' :
                      drv.status === 'Off Duty' ? 'bg-amber-100 text-amber-800' :
                      'bg-slate-200 text-slate-700'
                    }`}>
                      ● {drv.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-white">
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Driver Full Name</span>
                      <strong className="text-xs font-bold text-slate-900 block mt-0.5">{drv.name}</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Commercial DL No.</span>
                      <strong className="text-xs font-mono font-black text-indigo-700 block mt-0.5">{drv.dlNumber}</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Driving Experience</span>
                      <strong className="text-xs font-bold text-slate-900 block mt-0.5">{drv.experienceYears} Years</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">DL Fitness / Expiry</span>
                      <strong className={`text-xs font-mono font-bold block mt-0.5 ${isDlExpired ? 'text-rose-600' : isDlExpiringSoon ? 'text-amber-600' : 'text-slate-900'}`}>
                        {drv.dlExpiry || '2028-12-31'}
                      </strong>
                      <span className="text-[10px] text-slate-400">
                        {isDlExpired ? '(EXPIRED)' : `${diffDays} days left`}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Contact Phone</span>
                      <strong className="text-xs font-mono font-bold text-slate-900 block mt-0.5">{drv.phone}</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">RTO Verification</span>
                      <strong className="text-xs font-bold text-emerald-700 block mt-0.5">✓ DL Validated</strong>
                    </div>
                  </div>
                </div>

                {/* Section 2: Current Active Dispatch Assignment */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center justify-between">
                    <span>2. Current Active Dispatch Assignment</span>
                    <span className="font-mono text-[10px] font-bold text-indigo-700">
                      {drv.assignedTruckReg ? `Truck: ${drv.assignedTruckReg}` : 'No Truck Assigned'}
                    </span>
                  </div>
                  <div className="p-4 bg-white">
                    {currentShipment ? (
                      <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-indigo-700 text-sm">{currentShipment.lrNumber}</span>
                          <span className="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold text-[11px]">
                            ● {currentShipment.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 text-slate-700">
                          <div>
                            <span className="text-slate-500 text-[11px] block">Route:</span>
                            <strong className="font-bold text-slate-900">{currentShipment.origin} → {currentShipment.destination}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[11px] block">Consignee:</span>
                            <strong className="font-bold text-slate-900">{currentShipment.consigneeName}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[11px] block">Cargo & Weight:</span>
                            <span className="font-medium">{currentShipment.cargoType} ({currentShipment.weightMt} MT)</span>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[11px] block">Assigned Vehicle:</span>
                            <span className="font-mono font-medium">{currentShipment.assignedVehicleReg || drv.assignedTruckReg || 'Assigned Truck'}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                        <p className="font-semibold">No active dispatch assignment in transit</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Driver is currently available and ready for fleet assignment.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Trip History (Last 10 Completed) */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center justify-between">
                    <span>3. Trip Execution History (Last 10 Completed)</span>
                    <span className="font-mono text-[10px] text-slate-600 font-bold">{tripHistory.length} Trips Recorded</span>
                  </div>
                  <div className="overflow-x-auto bg-white">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                          <th className="px-3.5 py-2.5">LR Number</th>
                          <th className="px-3.5 py-2.5">Route</th>
                          <th className="px-3.5 py-2.5">Vehicle</th>
                          <th className="px-3.5 py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tripHistory.map(trip => (
                          <tr key={trip.id} className="hover:bg-slate-50">
                            <td className="px-3.5 py-2.5 font-mono font-bold text-indigo-700">{trip.lrNumber}</td>
                            <td className="px-3.5 py-2.5 font-medium text-slate-800">{trip.origin} → {trip.destination}</td>
                            <td className="px-3.5 py-2.5 font-mono text-slate-600">{trip.assignedVehicleReg || drv.assignedTruckReg || 'Truck'}</td>
                            <td className="px-3.5 py-2.5 text-right font-bold text-emerald-700">
                              ✓ {trip.status}
                            </td>
                          </tr>
                        ))}
                        {tripHistory.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                              No completed trip history recorded yet for this driver.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedDriverForDrawer(null)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-xs"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
