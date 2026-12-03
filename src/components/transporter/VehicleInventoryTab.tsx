/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Vehicle } from '../../types';
import { Truck, Plus, CheckCircle2, X, Search, RotateCcw, AlertTriangle, ShieldCheck, Edit3, Eye, Power, RefreshCw, ArrowUpDown } from 'lucide-react';

export const VehicleInventoryTab: React.FC = () => {
  const { vehicles, transporters, activeTransporterId, shipments, registerVehicle, updateVehicle, updateVehicleStatus, deactivateVehicle, reactivateVehicle } = useLogistics();
  
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedVehicleForEdit, setSelectedVehicleForEdit] = useState<Vehicle | null>(null);
  const [selectedVehicleForRc, setSelectedVehicleForRc] = useState<Vehicle | null>(null);
  const [vehicleToDeactivate, setVehicleToDeactivate] = useState<Vehicle | null>(null);

  // Loading skeleton state simulation
  const [isLoading, setIsLoading] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [fitnessFilter, setFitnessFilter] = useState('All'); // 'All' | 'Expired' | 'Expiring in 30 days' | 'Valid'
  const [minCapacity, setMinCapacity] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('');

  // Sorting
  const [sortField, setSortField] = useState<'regNumber' | 'capacityMt' | 'fitnessExpiry' | 'status'>('regNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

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

  // Transporter vehicles excluding legacy 'Deactivated'
  const transVehicles = vehicles.filter(v => v.transporterId === activeTransporter.id && v.status !== 'Deactivated');

  const getActiveShipmentForVehicle = (veh: Vehicle) => {
    return shipments.find(
      s =>
        s.transporterId === activeTransporter.id &&
        s.status !== 'Delivered' &&
        s.status !== 'Cancelled' &&
        (s.assignedVehicleId === veh.id || (s.assignedVehicleReg && s.assignedVehicleReg === veh.regNumber))
    );
  };

  // Summary counts
  const totalVehicles = transVehicles.length;
  const availableVehiclesCount = transVehicles.filter(v => v.status === 'Available' && !getActiveShipmentForVehicle(v)).length;
  const onTripVehiclesCount = transVehicles.filter(v => v.status === 'On Trip' || Boolean(getActiveShipmentForVehicle(v))).length;
  const maintenanceVehiclesCount = transVehicles.filter(v => v.status === 'Maintenance' && !getActiveShipmentForVehicle(v)).length;
  const inactiveVehiclesCount = transVehicles.filter(v => v.status === 'Inactive').length;
  const expiringSoonCount = transVehicles.filter(v => {
    const days = Math.ceil((new Date(v.fitnessExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days <= 30 && days >= 0;
  }).length;

  // Form state for register
  const [regNumber, setRegNumber] = useState('');
  const [truckType, setTruckType] = useState<'32ft Multi-Axle' | '20ft Container' | 'Open Trailer' | 'Light Commercial' | '24ft Taurus'>('32ft Multi-Axle');
  const [capacityMt, setCapacityMt] = useState<string | number>('');
  const [fitnessExpiry, setFitnessExpiry] = useState('');

  // Form state for edit
  const [editRegNumber, setEditRegNumber] = useState('');
  const [editTruckType, setEditTruckType] = useState<'32ft Multi-Axle' | '20ft Container' | 'Open Trailer' | 'Light Commercial' | '24ft Taurus'>('32ft Multi-Axle');
  const [editCapacityMt, setEditCapacityMt] = useState(21.0);
  const [editFitnessExpiry, setEditFitnessExpiry] = useState('');

  const handleOpenEditModal = (veh: Vehicle) => {
    if (isSuspended) return;
    setSelectedVehicleForEdit(veh);
    setEditRegNumber(veh.regNumber);
    setEditTruckType(veh.truckType);
    setEditCapacityMt(veh.capacityMt);
    setEditFitnessExpiry(veh.fitnessExpiry);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) return;

    const res = registerVehicle({
      regNumber: regNumber.toUpperCase(),
      truckType,
      capacityMt: Number(capacityMt),
      fitnessExpiry,
      transporterId: activeTransporter.id,
      transporterName: activeTransporter.name,
    });

    if (res.success) {
      showToast(res.message);
      setShowRegisterModal(false);
      setRegNumber('');
      setCapacityMt('');
      setFitnessExpiry('');
    } else {
      showToast(res.message);
    }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleForEdit || isSuspended) return;

    const res = updateVehicle(selectedVehicleForEdit.id, {
      regNumber: editRegNumber.toUpperCase(),
      truckType: editTruckType,
      capacityMt: Number(editCapacityMt),
      fitnessExpiry: editFitnessExpiry,
    });

    if (res.success) {
      showToast(res.message);
      setSelectedVehicleForEdit(null);
    } else {
      showToast(res.message);
    }
  };

  const handleStatusChange = (vehicleId: string, newStatus: Vehicle['status']) => {
    if (isSuspended) return;
    const res = updateVehicleStatus(vehicleId, newStatus);
    showToast(res.message);
  };

  const handleOpenDeactivateModal = (veh: Vehicle) => {
    if (isSuspended) return;
    setVehicleToDeactivate(veh);
  };

  const handleConfirmDeactivate = () => {
    if (!vehicleToDeactivate || isSuspended) return;
    const res = deactivateVehicle(vehicleToDeactivate.id);
    showToast(res.message);
    setVehicleToDeactivate(null);
  };

  const handleReactivate = (vehicleId: string) => {
    if (isSuspended) return;
    const res = reactivateVehicle(vehicleId);
    showToast(res.message);
  };

  // Filter logic
  const filteredVehicles = transVehicles.filter(veh => {
    const activeTrip = getActiveShipmentForVehicle(veh);
    const effectiveStatus = activeTrip ? 'On Trip' : veh.status;

    const matchesSearch =
      searchTerm === '' ||
      veh.regNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (activeTrip && (
        activeTrip.origin.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activeTrip.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activeTrip.lrNumber.toLowerCase().includes(searchTerm.toLowerCase())
      ));
    const matchesType = typeFilter === 'All' || veh.truckType === typeFilter;
    const matchesStatus = statusFilter === 'All' || effectiveStatus === statusFilter;

    // Fitness filter
    const daysToExpiry = Math.ceil((new Date(veh.fitnessExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    let matchesFitness = true;
    if (fitnessFilter === 'Expired') matchesFitness = daysToExpiry < 0;
    else if (fitnessFilter === 'Expiring in 30 days') matchesFitness = daysToExpiry >= 0 && daysToExpiry <= 30;
    else if (fitnessFilter === 'Valid') matchesFitness = daysToExpiry > 30;

    // Capacity range filter
    const minCap = minCapacity !== '' ? Number(minCapacity) : 0;
    const maxCap = maxCapacity !== '' ? Number(maxCapacity) : 9999;
    const matchesCapacity = veh.capacityMt >= minCap && veh.capacityMt <= maxCap;

    return matchesSearch && matchesType && matchesStatus && matchesFitness && matchesCapacity;
  });

  // Sorting logic
  const sortedVehicles = [...filteredVehicles].sort((a, b) => {
    let valA: any = a[sortField];
    let valB: any = b[sortField];

    if (sortField === 'fitnessExpiry') {
      valA = new Date(a.fitnessExpiry).getTime();
      valB = new Date(b.fitnessExpiry).getTime();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedVehicles.length / rowsPerPage) || 1;
  const paginatedVehicles = sortedVehicles.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const hasActiveFilters = searchTerm !== '' || typeFilter !== 'All' || statusFilter !== 'All' || fitnessFilter !== 'All' || minCapacity !== '' || maxCapacity !== '';

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border border-slate-700 animate-bounce">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Suspension Banner */}
      {isSuspended && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-center gap-3 text-xs text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <strong className="font-bold">Account Suspended:</strong> Your transporter account is currently suspended. All vehicle management actions are blocked.
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Vehicle Inventory & Fleet Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage trucks, RC fitness validity, and maintenance status for {activeTransporter.name}.</p>
        </div>
        <button
          onClick={() => setShowRegisterModal(true)}
          disabled={isSuspended}
          title={isSuspended ? 'Account suspended' : 'Register New Vehicle'}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm self-start sm:self-auto disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Register New Vehicle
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
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">All Trucks</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{totalVehicles}</p>
        </div>
        <div
          onClick={() => setStatusFilter('Available')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'Available' ? 'border-emerald-600 ring-2 ring-emerald-500/20 bg-emerald-50/20' : 'border-slate-200 hover:border-emerald-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">🟢 Available (Ready)</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{availableVehiclesCount}</p>
        </div>
        <div
          onClick={() => setStatusFilter('On Trip')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'On Trip' ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200 hover:border-blue-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">🔵 On Trip</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{onTripVehiclesCount}</p>
        </div>
        <div
          onClick={() => setStatusFilter('Maintenance')}
          className={`bg-white p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            statusFilter === 'Maintenance' ? 'border-amber-600 ring-2 ring-amber-500/20' : 'border-slate-200 hover:border-amber-300'
          }`}
        >
          <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">⚙️ Maintenance</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{maintenanceVehiclesCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-rose-600 uppercase tracking-wider">Fitness Expiring (&lt;30d)</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{expiringSoonCount}</p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        {/* Quick Tab Switcher for Available vs On Trip */}
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
          <span className="text-xs font-bold text-slate-500 mr-1">Quick View:</span>
          {[
            { id: 'All', label: `All Trucks (${totalVehicles})` },
            { id: 'Available', label: `🟢 Available (${availableVehiclesCount})` },
            { id: 'On Trip', label: `🔵 On Trip (${onTripVehiclesCount})` },
            { id: 'Maintenance', label: `⚙️ Maintenance (${maintenanceVehiclesCount})` },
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
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search registration no (e.g. MP-09)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Type: All</option>
              <option value="32ft Multi-Axle">32ft Multi-Axle</option>
              <option value="20ft Container">20ft Container</option>
              <option value="Open Trailer">Open Trailer</option>
              <option value="Light Commercial">Light Commercial</option>
              <option value="24ft Taurus">24ft Taurus</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Status: All</option>
              <option value="Available">Available</option>
              <option value="On Trip">On Trip</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Inactive">Inactive</option>
            </select>

            <select
              value={fitnessFilter}
              onChange={(e) => setFitnessFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Fitness: All</option>
              <option value="Valid">Valid (&gt;30d)</option>
              <option value="Expiring in 30 days">Expiring in 30 days</option>
              <option value="Expired">Expired</option>
            </select>

            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Min MT"
                value={minCapacity}
                onChange={(e) => setMinCapacity(e.target.value)}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
              />
              <span className="text-slate-400">-</span>
              <input
                type="number"
                placeholder="Max MT"
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(e.target.value)}
                className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
              />
            </div>

            {hasActiveFilters && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setTypeFilter('All');
                  setStatusFilter('All');
                  setFitnessFilter('All');
                  setMinCapacity('');
                  setMaxCapacity('');
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fleet Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5 cursor-pointer hover:text-slate-900" onClick={() => toggleSort('regNumber')}>
                  <div className="flex items-center gap-1.5">
                    Registration Number <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3.5">Truck Type</th>
                <th className="px-6 py-3.5 cursor-pointer hover:text-slate-900" onClick={() => toggleSort('capacityMt')}>
                  <div className="flex items-center gap-1.5">
                    Capacity (MT) <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3.5 cursor-pointer hover:text-slate-900" onClick={() => toggleSort('fitnessExpiry')}>
                  <div className="flex items-center gap-1.5">
                    Fitness Expiry <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3.5 cursor-pointer hover:text-slate-900" onClick={() => toggleSort('status')}>
                  <div className="flex items-center gap-1.5">
                    Availability Status <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3.5">Current Location / Active Route</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-32"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-40"></div></td>
                    <td className="px-6 py-4 text-right"><div className="h-4 bg-slate-200 rounded w-24 ml-auto"></div></td>
                  </tr>
                ))
              ) : paginatedVehicles.length > 0 ? (
                paginatedVehicles.map(veh => {
                  const isFitnessExpired = new Date(veh.fitnessExpiry) < new Date();
                  const activeTrip = getActiveShipmentForVehicle(veh);
                  const effectiveStatus = activeTrip ? 'On Trip' : veh.status;
                  const isOnTrip = effectiveStatus === 'On Trip';
                  const isInactive = effectiveStatus === 'Inactive';

                  return (
                    <tr key={veh.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-slate-900 flex items-center gap-2 whitespace-nowrap">
                        <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                        {veh.regNumber}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700 whitespace-nowrap">{veh.truckType}</td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-900 whitespace-nowrap">{veh.capacityMt} MT</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`font-mono font-semibold px-2 py-0.5 rounded ${
                          isFitnessExpired ? 'bg-rose-50 text-rose-700' : 'text-slate-700 bg-slate-100'
                        }`}>
                          {veh.fitnessExpiry} {isFitnessExpired && '(Expired)'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] inline-flex items-center gap-1 ${
                          effectiveStatus === 'Available' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          effectiveStatus === 'On Trip' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          effectiveStatus === 'Maintenance' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {effectiveStatus === 'Available' ? '🟢 Available' : effectiveStatus === 'On Trip' ? '🔵 On Trip' : `⚙️ ${effectiveStatus}`}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {activeTrip ? (
                          <div className="bg-blue-50/80 border border-blue-200 rounded-xl px-3 py-1.5 space-y-0.5">
                            <p className="font-bold text-blue-950 text-xs">
                              📍 {activeTrip.origin} → {activeTrip.destination}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              LR: <strong className="font-mono text-indigo-700">{activeTrip.lrNumber}</strong> • Driver: <strong>{activeTrip.assignedDriverName || 'Assigned'}</strong> • <span className="text-blue-700 font-bold">{activeTrip.status}</span>
                            </p>
                          </div>
                        ) : effectiveStatus === 'Maintenance' ? (
                          <span className="text-amber-700 font-semibold text-xs">⚙️ In Garage / Under Maintenance</span>
                        ) : effectiveStatus === 'Inactive' ? (
                          <span className="text-slate-400 font-medium text-xs">🚫 Inactive</span>
                        ) : (
                          <span className="text-emerald-700 font-bold bg-emerald-50/70 border border-emerald-200 px-3 py-1.5 rounded-xl inline-block text-xs">
                            ✅ Available at Hub — Ready for Dispatch
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedVehicleForRc(veh)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors"
                          title="View RC Inspection & Vehicle Profile"
                        >
                          👁️ View RC
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(veh)}
                          disabled={isSuspended}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
                          title={isOnTrip ? 'Cannot edit registration or capacity while On Trip' : 'Edit Vehicle Details'}
                        >
                          ✏️ Edit
                        </button>

                        {/* Direct 1-Click Status Action: Maintenance / Available */}
                        {veh.status === 'Available' && (
                          <button
                            onClick={() => handleStatusChange(veh.id, 'Maintenance')}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Click to put vehicle in Maintenance (Garage/Repairs)"
                          >
                            ⚙️ Set Maintenance
                          </button>
                        )}

                        {veh.status === 'Maintenance' && (
                          <button
                            onClick={() => handleStatusChange(veh.id, 'Available')}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Click to mark vehicle Available & Ready for Trips"
                          >
                            🟢 Set Available
                          </button>
                        )}

                        {veh.status === 'On Trip' && (
                          <span
                            className="px-2.5 py-1.5 bg-slate-100 text-slate-400 rounded-lg font-medium inline-flex items-center gap-1 text-xs cursor-not-allowed"
                            title="Vehicle is actively on a trip"
                          >
                            🚚 On Trip
                          </span>
                        )}

                        {/* Direct Deactivate / Reactivate Action */}
                        {isInactive ? (
                          <button
                            type="button"
                            onClick={() => handleReactivate(veh.id)}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs"
                            title="Reactivate Vehicle"
                          >
                            🟢 Reactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenDeactivateModal(veh)}
                            disabled={isSuspended || isOnTrip}
                            className="px-2 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer shadow-xs transition-colors text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                            title={isOnTrip ? 'Cannot deactivate while on trip' : 'Deactivate Vehicle'}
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
                  <td colSpan={6} className="text-center py-12">
                    {transVehicles.length === 0 ? (
                      <div className="space-y-3">
                        <p className="text-sm font-bold text-slate-700">No vehicles yet, register your first vehicle</p>
                        <button
                          onClick={() => setShowRegisterModal(true)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
                        >
                          Register Vehicle
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-slate-500">No results match your filters.</p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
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

      {/* Register Vehicle Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Register New Commercial Vehicle</h3>
              <button onClick={() => setShowRegisterModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Registration Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MP-09-CD-9988"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">Format: XX-00-XX-0000</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Truck Type *</label>
                <select
                  value={truckType}
                  onChange={(e) => setTruckType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none"
                >
                  <option value="32ft Multi-Axle">32ft Multi-Axle</option>
                  <option value="20ft Container">20ft Container</option>
                  <option value="Open Trailer">Open Trailer</option>
                  <option value="Light Commercial">Light Commercial</option>
                  <option value="24ft Taurus">24ft Taurus</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Capacity (Metric Tons) *</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  placeholder="e.g. 21.0"
                  value={capacityMt}
                  onChange={(e) => setCapacityMt(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">RC Fitness Expiry Date *</label>
                <input
                  type="date"
                  required
                  value={fitnessExpiry}
                  onChange={(e) => setFitnessExpiry(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none"
                />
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
                  Register Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Vehicle Modal */}
      {selectedVehicleForEdit && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Edit Vehicle: {selectedVehicleForEdit.regNumber}</h3>
              <button onClick={() => setSelectedVehicleForEdit(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              {selectedVehicleForEdit.status === 'On Trip' && (
                <div className="bg-amber-50 p-3 rounded-xl text-amber-800 font-medium border border-amber-200">
                  ⚠️ Vehicle is currently <strong>On Trip</strong>. Registration number and capacity editing are locked.
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Registration Number *</label>
                <input
                  type="text"
                  required
                  disabled={selectedVehicleForEdit.status === 'On Trip'}
                  value={editRegNumber}
                  onChange={(e) => setEditRegNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase font-bold text-slate-900 disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Truck Type *</label>
                <select
                  value={editTruckType}
                  onChange={(e) => setEditTruckType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                >
                  <option value="32ft Multi-Axle">32ft Multi-Axle</option>
                  <option value="20ft Container">20ft Container</option>
                  <option value="Open Trailer">Open Trailer</option>
                  <option value="Light Commercial">Light Commercial</option>
                  <option value="24ft Taurus">24ft Taurus</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Capacity (Metric Tons) *</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  disabled={selectedVehicleForEdit.status === 'On Trip'}
                  value={editCapacityMt}
                  onChange={(e) => setEditCapacityMt(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">RC Fitness Expiry Date *</label>
                <input
                  type="date"
                  required
                  value={editFitnessExpiry}
                  onChange={(e) => setEditFitnessExpiry(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedVehicleForEdit(null)}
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

      {/* Deactivate Vehicle Confirmation Modal */}
      {vehicleToDeactivate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-2xl border border-rose-100">
              🚫
            </div>
            
            <div>
              <h3 className="text-base font-bold text-slate-900">Deactivate Vehicle</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to deactivate <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">{vehicleToDeactivate.regNumber}</span>?
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200/60 rounded-xl p-3 text-left space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                <span>⚠️ Note:</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-normal">
                This vehicle will be marked as <strong>Inactive</strong> and cannot be assigned to new trips or dispatches. You can reactivate it at any time with one click.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVehicleToDeactivate(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors shadow-xs"
              >
                Confirm Deactivate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View RC & Vehicle Profile Centered Modal */}
      {selectedVehicleForRc && (() => {
        const currentShipment = shipments.find(s => s.assignedVehicleReg === selectedVehicleForRc.regNumber && s.status !== 'Delivered' && s.status !== 'Cancelled');
        const tripHistory = shipments.filter(s => s.assignedVehicleReg === selectedVehicleForRc.regNumber && s.status === 'Delivered').slice(0, 10);
        const fitnessDays = Math.ceil((new Date(selectedVehicleForRc.fitnessExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        const isFitnessValid = fitnessDays > 0;

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">RC Inspection & Vehicle Profile</h2>
                    <p className="text-xs text-slate-500">Official RTO Registration & Fleet Verification Record</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-900 shadow-xs">
                    {selectedVehicleForRc.regNumber}
                  </span>
                  <button 
                    onClick={() => setSelectedVehicleForRc(null)} 
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Form Body */}
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Section 1: RTO Registration & Technical Specifications */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center justify-between">
                    <span>1. Vehicle Technical Specifications & RTO Details</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      selectedVehicleForRc.status === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                      selectedVehicleForRc.status === 'On Trip' ? 'bg-blue-100 text-blue-800' :
                      selectedVehicleForRc.status === 'Maintenance' ? 'bg-amber-100 text-amber-800' :
                      'bg-slate-200 text-slate-700'
                    }`}>
                      ● {selectedVehicleForRc.status}
                    </span>
                  </div>
                  <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-white">
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Registration No.</span>
                      <strong className="text-xs font-mono font-black text-slate-900 block mt-0.5">{selectedVehicleForRc.regNumber}</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Truck Type</span>
                      <strong className="text-xs font-bold text-slate-900 block mt-0.5">{selectedVehicleForRc.truckType}</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Payload Capacity</span>
                      <strong className="text-xs font-bold text-slate-900 block mt-0.5">{selectedVehicleForRc.capacityMt} MT</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Fitness Expiry</span>
                      <strong className={`text-xs font-mono font-bold block mt-0.5 ${isFitnessValid ? 'text-slate-900' : 'text-rose-600'}`}>
                        {selectedVehicleForRc.fitnessExpiry}
                      </strong>
                      <span className="text-[10px] text-slate-400">
                        {isFitnessValid ? `(${fitnessDays} days left)` : '(EXPIRED)'}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Transporter Fleet</span>
                      <strong className="text-xs font-bold text-slate-900 block mt-0.5">{selectedVehicleForRc.transporterName || activeTransporter.name}</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">RTO Verification</span>
                      <strong className="text-xs font-bold text-emerald-700 block mt-0.5">✓ RC Validated</strong>
                    </div>
                  </div>
                </div>

                {/* Section 2: Current Active Dispatch Assignment */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    2. Current Active Dispatch Assignment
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
                            <span className="text-slate-500 text-[11px] block">Assigned Driver:</span>
                            <span className="font-medium">{currentShipment.assignedDriverName || 'Assigned to Trip'}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                        <p className="font-semibold">No active shipment in transit</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Vehicle is currently available and ready for new dispatch allocation.</p>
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
                          <th className="px-3.5 py-2.5">Driver</th>
                          <th className="px-3.5 py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tripHistory.map(trip => (
                          <tr key={trip.id} className="hover:bg-slate-50">
                            <td className="px-3.5 py-2.5 font-mono font-bold text-indigo-700">{trip.lrNumber}</td>
                            <td className="px-3.5 py-2.5 font-medium text-slate-800">{trip.origin} → {trip.destination}</td>
                            <td className="px-3.5 py-2.5 text-slate-600">{trip.assignedDriverName || 'Driver'}</td>
                            <td className="px-3.5 py-2.5 text-right font-bold text-emerald-700">
                              ✓ {trip.status}
                            </td>
                          </tr>
                        ))}
                        {tripHistory.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                              No completed trip history recorded yet for this vehicle.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">
                  RTO Record Verified • Fleet Inventory
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedVehicleForRc(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition-colors cursor-pointer text-xs shadow-xs"
                >
                  Close Form
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
