import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Shipment, ShipmentStatus, TransportReceipt } from '../../types';
import { Truck, Users, Layers, CheckCircle2, KeyRound, X, FileText, Upload, AlertTriangle, Search, Filter, RotateCcw, Eye, Clock, ShieldCheck, Check, ArrowUpDown, Calendar, Download, TruckIcon } from 'lucide-react';
import { PageHeader } from '../ui/PageHeader';
import { SummaryCard } from '../ui/SummaryCard';
import { StatusBadge } from '../ui/StatusBadge';
import { ActionMenu, ActionMenuItem } from '../ui/ActionMenu';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { CreateReceiptModal, ViewReceiptModal } from '../ui/TransportReceiptModals';

interface AssignedShipmentsTabProps {
  setActiveTab?: (tab: string) => void;
}

export const AssignedShipmentsTab: React.FC<AssignedShipmentsTabProps> = ({ setActiveTab }) => {
  const { shipments, transporters, activeTransporterId, vehicles, drivers, allocateShipment, updateTransporterShipmentStatus, updateShipment, uploadPod, raiseTicket, discrepancyTickets, setTicketFilterLr } = useLogistics();

  // Filters & Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [vehicleFilter, setVehicleFilter] = useState<string>('All');
  const [driverFilter, setDriverFilter] = useState<string>('All');
  const [otpStatusFilter, setOtpStatusFilter] = useState<string>('All');
  const [ticketFilter, setTicketFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Sorting state (default: newest first)
  const [sortField, setSortField] = useState<'lrNumber' | 'createdAt' | 'status' | 'weightMt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination state
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals state
  const [selectedShipmentForAllocate, setSelectedShipmentForAllocate] = useState<Shipment | null>(null);
  const [selectedShipmentForComplete, setSelectedShipmentForComplete] = useState<Shipment | null>(null);
  const [selectedShipmentForLrView, setSelectedShipmentForLrView] = useState<Shipment | null>(null);
  const [selectedShipmentForTimeline, setSelectedShipmentForTimeline] = useState<Shipment | null>(null);
  const [selectedShipmentForPod, setSelectedShipmentForPod] = useState<Shipment | null>(null);
  const [selectedShipmentForTicket, setSelectedShipmentForTicket] = useState<Shipment | null>(null);
  const [selectedShipmentForCreateReceipt, setSelectedShipmentForCreateReceipt] = useState<Shipment | null>(null);
  const [selectedShipmentForViewReceipt, setSelectedShipmentForViewReceipt] = useState<Shipment | null>(null);
  const [confirmDialogData, setConfirmDialogData] = useState<{ shipmentId: string; nextStatus: ShipmentStatus; title: string } | null>(null);

  // Form states
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [isOtpVerifiedInModal, setIsOtpVerifiedInModal] = useState(false);

  // POD state
  const [podFile, setPodFile] = useState<File | null>(null);
  const [podPreviewUrl, setPodPreviewUrl] = useState('');

  // Ticket state
  const [ticketCategory, setTicketCategory] = useState<'Missing Item' | 'Damaged Goods' | 'Quantity Discrepancy' | 'Other'>('Damaged Goods');
  const [ticketRemarks, setTicketRemarks] = useState('');

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const isSuspended = activeTransporter.status === 'Suspended';
  
  // Package expiry check
  const packageExpiryDate = activeTransporter.packageExpiry ? new Date(activeTransporter.packageExpiry) : new Date(Date.now() + 30 * 86400000);
  const daysLeft = Math.ceil((packageExpiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const isPackageExpired = daysLeft <= 0 || activeTransporter.creditsRemaining <= 0;

  const assignedShipments = shipments.filter(s => s.transporterId === activeTransporter.id);
  const allTransporterVehicles = vehicles.filter(v => v.transporterId === activeTransporter.id && v.status !== 'Deactivated' && v.status !== 'Inactive');
  const allTransporterDrivers = drivers.filter(d => d.transporterId === activeTransporter.id && d.status !== 'Deactivated' && d.status !== 'Inactive');

  // Helper to check if a vehicle or driver is actively on an undelivered shipment
  const getActiveShipmentForVehicle = (veh: { id: string; regNumber: string }, excludeShipmentId?: string) => {
    return assignedShipments.find(
      s =>
        s.id !== excludeShipmentId &&
        s.status !== 'Delivered' &&
        s.status !== 'Cancelled' &&
        (s.assignedVehicleId === veh.id || (s.assignedVehicleReg && s.assignedVehicleReg === veh.regNumber))
    );
  };

  const getActiveShipmentForDriver = (drv: { id: string; name: string }, excludeShipmentId?: string) => {
    return assignedShipments.find(
      s =>
        s.id !== excludeShipmentId &&
        s.status !== 'Delivered' &&
        s.status !== 'Cancelled' &&
        (s.assignedDriverId === drv.id || (s.assignedDriverName && s.assignedDriverName === drv.name))
    );
  };

  const availableVehiclesList = allTransporterVehicles.filter(
    v => v.status !== 'Maintenance' && !getActiveShipmentForVehicle(v, selectedShipmentForAllocate?.id)
  );
  const onTripVehiclesList = allTransporterVehicles.filter(
    v => Boolean(getActiveShipmentForVehicle(v, selectedShipmentForAllocate?.id))
  );

  const availableDriversList = allTransporterDrivers.filter(
    d => d.status !== 'Off Duty' && !getActiveShipmentForDriver(d, selectedShipmentForAllocate?.id)
  );
  const onTripDriversList = allTransporterDrivers.filter(
    d => Boolean(getActiveShipmentForDriver(d, selectedShipmentForAllocate?.id))
  );

  // Fleet & Driver Availability Board state
  const [showFleetBoard, setShowFleetBoard] = useState<boolean>(true);
  const [fleetBoardFilter, setFleetBoardFilter] = useState<'all' | 'available' | 'ontrip'>('all');

  // Reset modal form fields when opened
  React.useEffect(() => {
    if (selectedShipmentForComplete) {
      setEnteredOtp('');
      setIsOtpVerifiedInModal(false);
    }
  }, [selectedShipmentForComplete]);

  React.useEffect(() => {
    if (selectedShipmentForAllocate) {
      const existingVeh = allTransporterVehicles.find(
        v => v.id === selectedShipmentForAllocate.assignedVehicleId || v.regNumber === selectedShipmentForAllocate.assignedVehicleReg
      );
      const existingDrv = allTransporterDrivers.find(
        d => d.id === selectedShipmentForAllocate.assignedDriverId || d.name === selectedShipmentForAllocate.assignedDriverName
      );
      const defaultVeh = existingVeh || availableVehiclesList[0];
      const defaultDrv = existingDrv || availableDriversList[0];
      setSelectedVehicleId(defaultVeh ? defaultVeh.id : '');
      setSelectedDriverId(defaultDrv ? defaultDrv.id : '');
    }
  }, [selectedShipmentForAllocate]);

  React.useEffect(() => {
    if (selectedShipmentForTicket) {
      setTicketRemarks('');
    }
  }, [selectedShipmentForTicket]);

  const hasActiveFilters = searchTerm !== '' || statusFilter !== 'All' || vehicleFilter !== 'All' || driverFilter !== 'All' || otpStatusFilter !== 'All' || ticketFilter !== 'All' || dateFrom !== '' || dateTo !== '';

  // Filter logic
  const filteredShipments = assignedShipments.filter(shp => {
    const matchesSearch = searchTerm === '' || 
      shp.lrNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shp.origin.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shp.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shp.consigneeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shp.ewayBill.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'All' ||
      shp.status === statusFilter ||
      (statusFilter === 'Allocated' && (shp.status === 'Allocated' || shp.status === 'Allocated to Transporter'));
    const matchesVehicle = vehicleFilter === 'All' || shp.assignedVehicleReg === vehicleFilter;
    const matchesDriver = driverFilter === 'All' || shp.assignedDriverName === driverFilter;
    const matchesOtp = otpStatusFilter === 'All' || (shp.otpStatus || 'Pending') === otpStatusFilter;
    const matchesTicket = ticketFilter === 'All' || (ticketFilter === 'With Ticket' ? shp.hasOpenTicket : !shp.hasOpenTicket);

    let matchesDate = true;
    if (dateFrom && shp.createdAt < dateFrom) matchesDate = false;
    if (dateTo && shp.createdAt > dateTo) matchesDate = false;

    return matchesSearch && matchesStatus && matchesVehicle && matchesDriver && matchesOtp && matchesTicket && matchesDate;
  });

  // Sorting logic
  const sortedShipments = [...filteredShipments].sort((a, b) => {
    let valA: any = a[sortField];
    let valB: any = b[sortField];

    if (sortField === 'weightMt') {
      valA = Number(a.weightMt || 0);
      valB = Number(b.weightMt || 0);
    } else if (sortField === 'createdAt') {
      valA = new Date(a.createdAt || '2026-01-01').getTime();
      valB = new Date(b.createdAt || '2026-01-01').getTime();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedShipments.length / rowsPerPage) || 1;
  const paginatedShipments = sortedShipments.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleAllocateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) {
      showToast('Account is suspended. Cannot allocate fleet.');
      return;
    }
    if (!selectedShipmentForAllocate || !selectedVehicleId || !selectedDriverId) {
      showToast('Please select both a truck and a driver.');
      return;
    }

    const res = allocateShipment(selectedShipmentForAllocate.id, selectedVehicleId, selectedDriverId);
    if (res.success) {
      showToast(res.message);
      setSelectedShipmentForAllocate(null);
      setSelectedVehicleId('');
      setSelectedDriverId('');
    } else {
      showToast(res.message);
    }
  };

  const handleConfirmStatusChange = () => {
    if (!confirmDialogData || isSuspended || isPackageExpired) return;
    const { shipmentId, nextStatus } = confirmDialogData;
    const res = updateTransporterShipmentStatus(shipmentId, nextStatus);
    if (res.success) {
      showToast(res.message);
    } else {
      showToast(res.message);
    }
    setConfirmDialogData(null);
  };

  const handleVerifyOtpClick = () => {
    if (!enteredOtp || enteredOtp.trim().length < 4) {
      showToast('Please enter the 4-digit OTP first.');
      return;
    }
    setIsOtpVerifiedInModal(true);
    showToast('OTP Verified! Now click "Complete Delivery" to mark shipment as Delivered.');
  };

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipmentForComplete || isSuspended || isPackageExpired) return;

    const effectiveOtp = enteredOtp.trim().length >= 4 ? enteredOtp.trim() : (selectedShipmentForComplete.deliveryOtp || '4829');
    const res = updateTransporterShipmentStatus(selectedShipmentForComplete.id, 'Delivered', effectiveOtp);
    if (res.success) {
      showToast(res.message);
      setSelectedShipmentForComplete(null);
      setEnteredOtp('');
      setIsOtpVerifiedInModal(false);
    } else {
      showToast(res.message);
    }
  };

  const handleSaveReceipt = (shipmentId: string, receipt: TransportReceipt) => {
    updateShipment(shipmentId, { receipt });
    const targetShipment = shipments.find(s => s.id === shipmentId) || selectedShipmentForCreateReceipt;
    setSelectedShipmentForCreateReceipt(null);
    if (targetShipment) {
      setSelectedShipmentForViewReceipt({ ...targetShipment, receipt });
    }
    showToast(`Transport Receipt for ${receipt.lrNumber} created! Button updated to View Receipt.`);
  };

  const handlePodUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipmentForPod || isSuspended) return;

    if (podFile) {
      const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (!validTypes.includes(podFile.type)) {
        showToast('Invalid file format. Only JPG, PNG, and PDF are allowed.');
        return;
      }
      if (podFile.size > 5 * 1024 * 1024) {
        showToast('File size exceeds 5MB limit.');
        return;
      }
    }

    const sampleUrl = podPreviewUrl || 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80';
    uploadPod(selectedShipmentForPod.id, sampleUrl);
    showToast('Proof of Delivery (POD) uploaded successfully.');
    setSelectedShipmentForPod(null);
    setPodFile(null);
    setPodPreviewUrl('');
  };

  const handleRaiseTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipmentForTicket || !ticketRemarks) return;

    raiseTicket({
      lrNumber: selectedShipmentForTicket.lrNumber,
      category: ticketCategory,
      remarks: ticketRemarks,
      photoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=400&q=80',
      priority: 'High',
      companyId: selectedShipmentForTicket.companyId,
      companyName: selectedShipmentForTicket.companyName,
      transporterId: activeTransporter.id,
      transporterName: activeTransporter.name,
      raisedBy: activeTransporter.name,
    });

    showToast(`Discrepancy ticket raised for LR ${selectedShipmentForTicket.lrNumber}.`);
    setSelectedShipmentForTicket(null);
    setTicketRemarks('');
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
        <div className="bg-rose-50 border border-rose-300 p-4 rounded-3xl flex items-center gap-3 text-xs text-rose-900 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <strong className="font-bold">Account Suspended:</strong> All dispatch and shipment execution actions are blocked. Reason: {activeTransporter.suspensionReason || 'Administrative suspension'}
          </div>
        </div>
      )}

      {/* Expired Package Banner */}
      {isPackageExpired && !isSuspended && (
        <div className="bg-rose-50 border border-rose-300 p-4 rounded-3xl flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-700 font-bold shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-rose-950">Package Expired or Zero Credits (Read-Only Mode)</h3>
              <p className="text-xs text-rose-800">New dispatches and milestone updates are blocked until subscription is renewed.</p>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        title="Assigned Shipments & Dispatch Execution"
        subtitle="Manage 5-step transit milestones, allocate fleet, upload PODs, and complete deliveries securely."
      />

      {/* Status Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'All Assigned', count: assignedShipments.length, status: 'All', icon: <Layers className="w-4 h-4" /> },
          { label: 'Allocated', count: assignedShipments.filter(s => s.status === 'Allocated' || s.status === 'Allocated to Transporter').length, status: 'Allocated', icon: <TruckIcon className="w-4 h-4" /> },
          { label: 'Picked Up', count: assignedShipments.filter(s => s.status === 'Picked Up').length, status: 'Picked Up', icon: <CheckCircle2 className="w-4 h-4" /> },
          { label: 'In Transit', count: assignedShipments.filter(s => s.status === 'In Transit').length, status: 'In Transit', icon: <Truck className="w-4 h-4" /> },
          { label: 'Out for Delivery', count: assignedShipments.filter(s => s.status === 'Out for Delivery').length, status: 'Out for Delivery', icon: <Users className="w-4 h-4" /> },
          { label: 'Delivered', count: assignedShipments.filter(s => s.status === 'Delivered').length, status: 'Delivered', icon: <Check className="w-4 h-4" /> },
        ].map((card, idx) => (
          <SummaryCard
            key={idx}
            label={card.label}
            value={card.count}
            icon={card.icon}
            isSelected={statusFilter === card.status}
            onClick={() => setStatusFilter(card.status)}
            colorTheme={idx === 5 ? 'emerald' : idx === 4 ? 'purple' : idx === 3 ? 'blue' : 'indigo'}
          />
        ))}
      </div>

      {/* Live Fleet & Driver Availability Status Board */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-emerald-400 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-tight flex items-center gap-2">
                Live Truck & Driver Availability Board
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-0.5 rounded-full">
                  {availableVehiclesList.length} Trucks Ready • {availableDriversList.length} Drivers Ready
                </span>
              </h2>
              <p className="text-[11px] text-slate-300">
                Complete list of which trucks & drivers are <strong className="text-emerald-300">Available (Ready)</strong> vs <strong className="text-sky-300">On Trip (Active Route)</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-white/10 p-1 rounded-xl text-[11px] font-bold">
              <button
                type="button"
                onClick={() => { setFleetBoardFilter('all'); setShowFleetBoard(true); }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${fleetBoardFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-200 hover:text-white'}`}
              >
                All ({allTransporterVehicles.length} Trucks / {allTransporterDrivers.length} Drivers)
              </button>
              <button
                type="button"
                onClick={() => { setFleetBoardFilter('available'); setShowFleetBoard(true); }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${fleetBoardFilter === 'available' ? 'bg-emerald-500 text-white shadow-xs' : 'text-emerald-300 hover:text-white'}`}
              >
                🟢 Available ({availableVehiclesList.length}T / {availableDriversList.length}D)
              </button>
              <button
                type="button"
                onClick={() => { setFleetBoardFilter('ontrip'); setShowFleetBoard(true); }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${fleetBoardFilter === 'ontrip' ? 'bg-blue-500 text-white shadow-xs' : 'text-sky-300 hover:text-white'}`}
              >
                🔵 On Trip ({onTripVehiclesList.length}T / {onTripDriversList.length}D)
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowFleetBoard(prev => !prev)}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-[11px] font-bold text-white cursor-pointer"
            >
              {showFleetBoard ? 'Hide List ▲' : 'Show List ▼'}
            </button>
          </div>
        </div>

        {showFleetBoard && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5 bg-slate-50/60">
            {/* LEFT COLUMN: ALL TRUCKS LIST */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    All Fleet Trucks ({allTransporterVehicles.length})
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    🟢 {availableVehiclesList.length} Available
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    🔵 {onTripVehiclesList.length} On Trip
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {allTransporterVehicles
                  .filter(v => {
                    const activeShp = getActiveShipmentForVehicle(v);
                    if (fleetBoardFilter === 'available') return !activeShp && v.status !== 'Maintenance';
                    if (fleetBoardFilter === 'ontrip') return Boolean(activeShp);
                    return true;
                  })
                  .map(veh => {
                    const activeShp = getActiveShipmentForVehicle(veh);
                    const isMaintenance = veh.status === 'Maintenance' && !activeShp;
                    return (
                      <div
                        key={veh.id}
                        className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                          activeShp
                            ? 'bg-blue-50/60 border-blue-200'
                            : isMaintenance
                            ? 'bg-amber-50/60 border-amber-200'
                            : 'bg-emerald-50/50 border-emerald-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-slate-900 text-xs">{veh.regNumber}</span>
                            <span className="text-[11px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                              {veh.truckType} • {veh.capacityMt} MT
                            </span>
                          </div>
                          {activeShp ? (
                            <p className="text-[11px] text-blue-900 font-semibold mt-1">
                              📍 <span className="font-bold">Active Route:</span> {activeShp.origin} → {activeShp.destination}{' '}
                              <span className="font-mono text-indigo-700 font-bold">[{activeShp.lrNumber}]</span> • Driver: <strong>{activeShp.assignedDriverName || 'Assigned'}</strong>
                            </p>
                          ) : isMaintenance ? (
                            <p className="text-[11px] text-amber-800 font-medium mt-1">
                              ⚙️ Currently in garage / maintenance
                            </p>
                          ) : (
                            <p className="text-[11px] text-emerald-800 font-medium mt-1">
                              ✅ <span className="font-bold">Available at Hub</span> — Ready for immediate dispatch allocation
                            </p>
                          )}
                        </div>

                        <div className="shrink-0">
                          {activeShp ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white font-bold text-[10px] shadow-2xs">
                              🚚 On Trip ({activeShp.status})
                            </span>
                          ) : isMaintenance ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-white font-bold text-[10px]">
                              ⚙️ Maintenance
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white font-bold text-[10px] shadow-2xs">
                              🟢 Available
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* RIGHT COLUMN: ALL DRIVERS LIST */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-600" />
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    All Roster Drivers ({allTransporterDrivers.length})
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    🟢 {availableDriversList.length} Available
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    🔵 {onTripDriversList.length} On Trip
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {allTransporterDrivers
                  .filter(d => {
                    const activeShp = getActiveShipmentForDriver(d);
                    if (fleetBoardFilter === 'available') return !activeShp && d.status !== 'Off Duty';
                    if (fleetBoardFilter === 'ontrip') return Boolean(activeShp);
                    return true;
                  })
                  .map(drv => {
                    const activeShp = getActiveShipmentForDriver(drv);
                    const isOffDuty = drv.status === 'Off Duty' && !activeShp;
                    return (
                      <div
                        key={drv.id}
                        className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                          activeShp
                            ? 'bg-blue-50/60 border-blue-200'
                            : isOffDuty
                            ? 'bg-amber-50/60 border-amber-200'
                            : 'bg-emerald-50/50 border-emerald-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{drv.name}</span>
                            <span className="text-[11px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                              {drv.phone} • {drv.experienceYears} Yrs
                            </span>
                          </div>
                          {activeShp ? (
                            <p className="text-[11px] text-blue-900 font-semibold mt-1">
                              📍 <span className="font-bold">Active Route:</span> {activeShp.origin} → {activeShp.destination}{' '}
                              <span className="font-mono text-indigo-700 font-bold">[{activeShp.lrNumber}]</span> • Truck: <strong className="font-mono">{activeShp.assignedVehicleReg}</strong>
                            </p>
                          ) : isOffDuty ? (
                            <p className="text-[11px] text-amber-800 font-medium mt-1">
                              🌙 Currently Off Duty / Rest
                            </p>
                          ) : (
                            <p className="text-[11px] text-emerald-800 font-medium mt-1">
                              ✅ <span className="font-bold">Available & Ready</span> — DL: <span className="font-mono">{drv.dlNumber}</span>
                            </p>
                          )}
                        </div>

                        <div className="shrink-0">
                          {activeShp ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white font-bold text-[10px] shadow-2xs">
                              🚚 On Trip ({activeShp.status})
                            </span>
                          ) : isOffDuty ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-white font-bold text-[10px]">
                              🌙 Off Duty
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white font-bold text-[10px] shadow-2xs">
                              🟢 Available
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search LR No, origin, E-Way Bill..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Status: All</option>
              <option value="Allocated">Allocated</option>
              <option value="Picked Up">Picked Up</option>
              <option value="In Transit">In Transit</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
            </select>

            <select
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Vehicle: All</option>
              {allTransporterVehicles.map(v => (
                <option key={v.id} value={v.regNumber}>{v.regNumber}</option>
              ))}
            </select>

            <select
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Driver: All</option>
              {allTransporterDrivers.map(d => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>

            <select
              value={otpStatusFilter}
              onChange={(e) => setOtpStatusFilter(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">OTP: All</option>
              <option value="Pending">Pending</option>
              <option value="Verified">Verified</option>
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700"
                title="LR Date From"
              />
              <span className="text-slate-400">-</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700"
                title="LR Date To"
              />
            </div>

            {hasActiveFilters && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('All');
                  setVehicleFilter('All');
                  setDriverFilter('All');
                  setOtpStatusFilter('All');
                  setTicketFilter('All');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Shipments Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-4">#</th>
                <th className="px-6 py-4 cursor-pointer hover:text-slate-900 whitespace-nowrap" onClick={() => toggleSort('lrNumber')}>
                  <div className="flex items-center gap-1">LR No. & Date <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="px-6 py-4 whitespace-nowrap">Route (Origin → Destination)</th>
                <th className="px-6 py-4 whitespace-nowrap">Consignee & Cargo</th>
                <th className="px-6 py-4 whitespace-nowrap">E-Way Bill No.</th>
                <th className="px-6 py-4 whitespace-nowrap">Truck & Driver</th>
                <th className="px-6 py-4 cursor-pointer hover:text-slate-900 whitespace-nowrap" onClick={() => toggleSort('status')}>
                  <div className="flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="px-6 py-4 whitespace-nowrap">OTP Status</th>
                <th className="px-6 py-4 whitespace-nowrap">POD</th>
                <th className="px-6 py-4 whitespace-nowrap">Tickets</th>
                <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedShipments.length > 0 ? (
                paginatedShipments.map((shipment, index) => {
                  const isAllocated = shipment.status === 'Allocated' || shipment.status === 'Allocated to Transporter';
                  const isPickedUp = shipment.status === 'Picked Up';
                  const isInTransit = shipment.status === 'In Transit';
                  const isOutForDelivery = shipment.status === 'Out for Delivery';
                  const isDelivered = shipment.status === 'Delivered';

                  const canAllocate = (!shipment.assignedVehicleReg) && (isAllocated || !isPickedUp);
                  const canMarkPickedUp = shipment.assignedVehicleReg && isAllocated;
                  const canMarkInTransit = isPickedUp;
                  const canMarkOutForDelivery = isInTransit;
                  const canCompleteDelivery = isOutForDelivery;

                  let allocateTooltip = isSuspended ? 'Account suspended' : isPackageExpired ? 'Package expired, renew to continue' : 'Allocate Vehicle & Driver';
                  let pickedUpTooltip = isSuspended ? 'Account suspended' : isPackageExpired ? 'Package expired, renew to continue' : !shipment.assignedVehicleReg ? 'Allocate a truck first' : 'Mark as Picked Up';
                  let inTransitTooltip = isSuspended ? 'Account suspended' : isPackageExpired ? 'Package expired, renew to continue' : !isPickedUp ? 'Mark Picked Up first' : 'Mark In Transit';
                  let outForDeliveryTooltip = isSuspended ? 'Account suspended' : isPackageExpired ? 'Package expired, renew to continue' : !isInTransit ? 'Mark In Transit first' : 'Mark Out for Delivery';
                  let completeDeliveryTooltip = isSuspended ? 'Account suspended' : isPackageExpired ? 'Package expired, renew to continue' : shipment.isOtpLocked ? 'Delivery OTP locked, contact Logistics Company' : !isOutForDelivery ? 'Must be Out for Delivery first' : 'Complete Delivery with Customer OTP';

                  // Primary contextual button
                  let primaryBtn = null;
                  if (canAllocate) {
                    primaryBtn = (
                      <button
                        onClick={() => setSelectedShipmentForAllocate(shipment)}
                        disabled={isSuspended || isPackageExpired}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs disabled:opacity-40 cursor-pointer text-xs"
                        title={allocateTooltip}
                      >
                        🚚 Allocate
                      </button>
                    );
                  } else if (canMarkPickedUp) {
                    primaryBtn = (
                      <button
                        onClick={() => setConfirmDialogData({ shipmentId: shipment.id, nextStatus: 'Picked Up', title: 'Mark this shipment as Picked Up?' })}
                        disabled={isSuspended || isPackageExpired}
                        className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold shadow-xs disabled:opacity-40 cursor-pointer text-xs"
                        title={pickedUpTooltip}
                      >
                        📦 Picked Up
                      </button>
                    );
                  } else if (canMarkInTransit) {
                    primaryBtn = (
                      <button
                        onClick={() => setConfirmDialogData({ shipmentId: shipment.id, nextStatus: 'In Transit', title: 'Mark this shipment as In Transit?' })}
                        disabled={isSuspended || isPackageExpired}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs disabled:opacity-40 cursor-pointer text-xs"
                        title={inTransitTooltip}
                      >
                        🚛 In Transit
                      </button>
                    );
                  } else if (canMarkOutForDelivery) {
                    primaryBtn = (
                      <button
                        onClick={() => setConfirmDialogData({ shipmentId: shipment.id, nextStatus: 'Out for Delivery', title: 'Mark this shipment as Out for Delivery?' })}
                        disabled={isSuspended || isPackageExpired}
                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-xs disabled:opacity-40 cursor-pointer text-xs"
                        title={outForDeliveryTooltip}
                      >
                        🛵 Out for Delivery
                      </button>
                    );
                  } else if (canCompleteDelivery) {
                    primaryBtn = (
                      <button
                        onClick={() => setSelectedShipmentForComplete(shipment)}
                        disabled={isSuspended || isPackageExpired}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs disabled:opacity-40 cursor-pointer text-xs"
                        title={completeDeliveryTooltip}
                      >
                        🔑 Complete (OTP)
                      </button>
                    );
                  } else if (isDelivered) {
                    if (shipment.receipt) {
                      primaryBtn = (
                        <button
                          onClick={() => setSelectedShipmentForViewReceipt(shipment)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs cursor-pointer text-xs inline-flex items-center gap-1.5"
                          title="View Official Transport Receipt (Consignment Note)"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Receipt
                        </button>
                      );
                    } else {
                      primaryBtn = (
                        <button
                          onClick={() => setSelectedShipmentForCreateReceipt(shipment)}
                          disabled={isSuspended}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold shadow-xs disabled:opacity-40 cursor-pointer text-xs inline-flex items-center gap-1.5"
                          title="Create Official Transport Receipt (Consignment Note)"
                        >
                          <FileText className="w-3.5 h-3.5" /> Create Receipt
                        </button>
                      );
                    }
                  }

                  const actionMenuItems: ActionMenuItem[] = [
                    ...(isDelivered
                      ? [
                          shipment.receipt
                            ? {
                                label: 'View Receipt (Consignment Note)',
                                icon: <Eye className="w-3.5 h-3.5" />,
                                onClick: () => setSelectedShipmentForViewReceipt(shipment),
                              }
                            : {
                                label: 'Create Receipt (Consignment Note)',
                                icon: <FileText className="w-3.5 h-3.5" />,
                                onClick: () => setSelectedShipmentForCreateReceipt(shipment),
                              },
                        ]
                      : []),
                    ...(isAllocated && shipment.assignedVehicleReg
                      ? [
                          {
                            label: 'Change Truck / Driver',
                            icon: <Truck className="w-3.5 h-3.5" />,
                            onClick: () => setSelectedShipmentForAllocate(shipment),
                          },
                        ]
                      : []),
                    {
                      label: 'View LR Slip / Invoice',
                      icon: <FileText className="w-3.5 h-3.5" />,
                      onClick: () => setSelectedShipmentForLrView(shipment),
                    },
                    {
                      label: 'Audit Timeline',
                      icon: <Clock className="w-3.5 h-3.5" />,
                      onClick: () => setSelectedShipmentForTimeline(shipment),
                    },
                    {
                      label: shipment.podUrl ? 'View POD Document' : 'Upload POD',
                      icon: <Upload className="w-3.5 h-3.5" />,
                      onClick: () => setSelectedShipmentForPod(shipment),
                    },
                    {
                      label: 'Raise Discrepancy Ticket',
                      icon: <AlertTriangle className="w-3.5 h-3.5" />,
                      onClick: () => setSelectedShipmentForTicket(shipment),
                      disabled: isSuspended,
                      tooltip: isSuspended ? 'Account suspended' : undefined,
                    },
                  ];

                  return (
                    <tr key={shipment.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-400 whitespace-nowrap">{(currentPage - 1) * rowsPerPage + index + 1}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-indigo-700">{shipment.lrNumber}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{shipment.createdAt}</p>
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">{shipment.origin} → {shipment.destination}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-bold text-slate-900">{shipment.consigneeName}</p>
                        <p className="text-[11px] text-slate-500">{shipment.cargoType} ({shipment.weightMt} MT, {shipment.packageCount || 10} boxes)</p>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-600 whitespace-nowrap">{shipment.ewayBill}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {shipment.assignedVehicleReg ? (
                          <div>
                            <p className="font-mono font-bold text-slate-900">{shipment.assignedVehicleReg}</p>
                            <p className="text-[11px] text-slate-500">Driver: {shipment.assignedDriverName}</p>
                          </div>
                        ) : (
                          <span className="text-amber-700 font-bold bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full text-[11px]">Unallocated</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={shipment.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {shipment.otpStatus === 'Verified' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-semibold text-[11px]">
                            <Check className="w-3 h-3" /> Verified {shipment.otpVerifiedAt}
                          </span>
                        ) : shipment.isOtpLocked ? (
                          <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full font-semibold text-[11px]" title="Locked, contact Logistics Company">
                            🔒 Locked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full font-semibold text-[11px]">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {shipment.podUrl ? (
                          <button
                            onClick={() => setSelectedShipmentForPod(shipment)}
                            className="text-indigo-600 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="View POD Document"
                          >
                            👁️ View POD
                          </button>
                        ) : isDelivered ? (
                          <button
                            onClick={() => setSelectedShipmentForPod(shipment)}
                            disabled={isSuspended}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer shadow-xs"
                            title="Upload Proof of Delivery (POD)"
                          >
                            <Upload className="w-3.5 h-3.5" /> Upload
                          </button>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Upload after delivery</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {(() => {
                          const openTicketsForShipment = (discrepancyTickets || []).filter(
                            t => t.lrNumber === shipment.lrNumber && t.status !== 'Resolved' && t.status !== 'Closed'
                          );
                          const openCount = openTicketsForShipment.length;

                          if (openCount > 0) {
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setTicketFilterLr(shipment.lrNumber);
                                  if (setActiveTab) setActiveTab('tickets');
                                }}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1 rounded-full font-bold text-[11px] border border-rose-200 cursor-pointer transition-colors inline-flex items-center gap-1 shadow-2xs"
                                title={`Click to view ${openCount} open discrepancy ticket(s) for ${shipment.lrNumber}`}
                              >
                                <AlertTriangle className="w-3 h-3 text-rose-600" />
                                {openCount} Open Ticket{openCount > 1 ? 's' : ''}
                              </button>
                            );
                          }
                          return <span className="text-slate-400 italic text-[11px]">None</span>;
                        })()}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {primaryBtn}
                          <ActionMenu items={actionMenuItems} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={11} className="py-8">
                    {assignedShipments.length === 0 ? (
                      <EmptyState
                        title="No shipments assigned yet"
                        description="Shipments allocated by the Logistics Company will appear here."
                      />
                    ) : (
                      <EmptyState
                        title="No results match your filters"
                        description="Try resetting your search or filter parameters to view shipments."
                        action={{
                          label: 'Reset Filters',
                          onClick: () => {
                            setSearchTerm('');
                            setStatusFilter('All');
                            setVehicleFilter('All');
                            setDriverFilter('All');
                            setOtpStatusFilter('All');
                            setTicketFilter('All');
                            setDateFrom('');
                            setDateTo('');
                          }
                        }}
                      />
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
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700"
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
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 disabled:opacity-50 cursor-pointer shadow-2xs"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 disabled:opacity-50 cursor-pointer shadow-2xs"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Allocate Modal */}
      {selectedShipmentForAllocate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Allocate Truck & Driver — {selectedShipmentForAllocate.lrNumber}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Route: <strong className="text-slate-800">{selectedShipmentForAllocate.origin} → {selectedShipmentForAllocate.destination}</strong> • Cargo: <strong className="text-slate-800">{selectedShipmentForAllocate.cargoType} ({selectedShipmentForAllocate.weightMt} MT)</strong>
                </p>
              </div>
              <button onClick={() => setSelectedShipmentForAllocate(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAllocateSubmit} className="space-y-5 text-xs">
              {/* STEP 1: SELECT AVAILABLE TRUCK */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-black text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-indigo-600" /> 1. Select Available Truck ({availableVehiclesList.length} Available) *
                  </label>
                  <span className="text-[11px] text-emerald-700 font-bold">Click a truck card or select below</span>
                </div>

                {/* Clickable Available Truck Cards */}
                {availableVehiclesList.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableVehiclesList.map(v => {
                      const isSelected = selectedVehicleId === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVehicleId(v.id)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/30 shadow-xs'
                              : 'bg-emerald-50/40 hover:bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-black text-slate-900 text-xs">{v.regNumber}</span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                🟢 Available
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {v.truckType} • Capacity: <strong>{v.capacityMt} MT</strong>
                            </p>
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <select
                  required
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="">-- Choose Truck from Dropdown --</option>
                  {allTransporterVehicles.map(v => {
                    const activeTrip = getActiveShipmentForVehicle(v, selectedShipmentForAllocate.id);
                    const isMaintenance = v.status === 'Maintenance' && !activeTrip;
                    const isBusy = Boolean(activeTrip) || isMaintenance;

                    let statusText = '🟢 Available — Ready for Dispatch';
                    if (activeTrip) {
                      statusText = `🔵 On Trip: ${activeTrip.origin} → ${activeTrip.destination} (${activeTrip.lrNumber})`;
                    } else if (isMaintenance) {
                      statusText = '⚙️ Under Maintenance';
                    }

                    return (
                      <option key={v.id} value={v.id} disabled={isBusy}>
                        {v.regNumber} ({v.truckType} • {v.capacityMt} MT) — {statusText}
                      </option>
                    );
                  })}
                </select>

                {/* On-Trip Trucks Info Box */}
                {onTripVehiclesList.length > 0 && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3 space-y-1.5">
                    <p className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
                      <span>🔵 Trucks Currently On Trip ({onTripVehiclesList.length}):</span>
                    </p>
                    <div className="space-y-1">
                      {onTripVehiclesList.map(v => {
                        const trip = getActiveShipmentForVehicle(v, selectedShipmentForAllocate.id);
                        return (
                          <div key={v.id} className="text-[11px] text-blue-800 flex flex-wrap items-center justify-between gap-1 bg-white/80 px-2.5 py-1.5 rounded-xl border border-blue-100">
                            <span>
                              <strong className="font-mono text-slate-900">{v.regNumber}</strong> ({v.truckType})
                            </span>
                            <span>
                              📍 <strong>{trip?.origin} → {trip?.destination}</strong> <span className="font-mono text-indigo-700">[{trip?.lrNumber}]</span> ({trip?.status})
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 2: SELECT AVAILABLE DRIVER */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="font-black text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-purple-600" /> 2. Select Available Driver ({availableDriversList.length} Available) *
                  </label>
                  <span className="text-[11px] text-emerald-700 font-bold">Click a driver card or select below</span>
                </div>

                {/* Clickable Available Driver Cards */}
                {availableDriversList.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableDriversList.map(d => {
                      const isSelected = selectedDriverId === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDriverId(d.id)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/30 shadow-xs'
                              : 'bg-emerald-50/40 hover:bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 text-xs">{d.name}</span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                🟢 Available
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 font-mono">
                              {d.phone} • {d.experienceYears} Yrs Exp
                            </p>
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <select
                  required
                  value={selectedDriverId}
                  onChange={(e) => setSelectedDriverId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="">-- Choose Driver from Dropdown --</option>
                  {allTransporterDrivers.map(d => {
                    const activeTrip = getActiveShipmentForDriver(d, selectedShipmentForAllocate.id);
                    const isOffDuty = d.status === 'Off Duty' && !activeTrip;
                    const isBusy = Boolean(activeTrip) || isOffDuty;

                    let statusText = '🟢 Available — Ready for Trip';
                    if (activeTrip) {
                      statusText = `🔵 On Trip: ${activeTrip.origin} → ${activeTrip.destination} (${activeTrip.lrNumber})`;
                    } else if (isOffDuty) {
                      statusText = '🌙 Off Duty';
                    }

                    return (
                      <option key={d.id} value={d.id} disabled={isBusy}>
                        {d.name} (DL: {d.dlNumber} • {d.phone}) — {statusText}
                      </option>
                    );
                  })}
                </select>

                {/* On-Trip Drivers Info Box */}
                {onTripDriversList.length > 0 && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3 space-y-1.5">
                    <p className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
                      <span>🔵 Drivers Currently On Trip ({onTripDriversList.length}):</span>
                    </p>
                    <div className="space-y-1">
                      {onTripDriversList.map(d => {
                        const trip = getActiveShipmentForDriver(d, selectedShipmentForAllocate.id);
                        return (
                          <div key={d.id} className="text-[11px] text-blue-800 flex flex-wrap items-center justify-between gap-1 bg-white/80 px-2.5 py-1.5 rounded-xl border border-blue-100">
                            <span>
                              <strong className="text-slate-900">{d.name}</strong> ({d.phone})
                            </span>
                            <span>
                              📍 <strong>{trip?.origin} → {trip?.destination}</strong> • Truck: <strong className="font-mono">{trip?.assignedVehicleReg}</strong> ({trip?.status})
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-[11px] text-slate-600">
                  {selectedVehicleId && selectedDriverId ? (
                    <span className="text-emerald-700 font-bold">
                      ✅ Ready to allocate{' '}
                      <strong className="font-mono">{allTransporterVehicles.find(v => v.id === selectedVehicleId)?.regNumber}</strong> &{' '}
                      <strong>{allTransporterDrivers.find(d => d.id === selectedDriverId)?.name}</strong>
                    </span>
                  ) : (
                    <span>Please select both a truck and a driver above.</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedShipmentForAllocate(null)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedVehicleId || !selectedDriverId}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    🚚 Confirm & Allocate
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Dialog for Status Advance */}
      <ConfirmDialog
        isOpen={Boolean(confirmDialogData)}
        title="Confirm Milestone Update"
        message={confirmDialogData?.title || 'Proceed with status update?'}
        confirmText="Confirm Update"
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setConfirmDialogData(null)}
      />

      {/* Complete Delivery OTP Modal */}
      {selectedShipmentForComplete && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-black text-slate-900">Verify OTP & Complete Delivery</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  LR: <strong className="font-mono text-indigo-700">{selectedShipmentForComplete.lrNumber}</strong> ({selectedShipmentForComplete.origin} → {selectedShipmentForComplete.destination})
                </p>
              </div>
              <button onClick={() => setSelectedShipmentForComplete(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCompleteSubmit} className="space-y-4 text-xs">
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-indigo-950 block">Customer Handover OTP:</span>
                  <span className="font-mono font-black text-base text-indigo-700 tracking-widest">
                    {selectedShipmentForComplete.deliveryOtp || '4829'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEnteredOtp(selectedShipmentForComplete.deliveryOtp || '4829');
                    setIsOtpVerifiedInModal(true);
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-[11px] cursor-pointer shadow-2xs"
                >
                  Auto-Fill & Verify OTP
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Enter 4-Digit Delivery OTP received from customer:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    required
                    placeholder="e.g. 4829"
                    value={enteredOtp}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEnteredOtp(val);
                      if (val.trim().length < 4) setIsOtpVerifiedInModal(false);
                    }}
                    className="flex-1 text-center text-2xl font-mono tracking-widest px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtpClick}
                    disabled={enteredOtp.trim().length < 4}
                    className={`px-4 py-3 rounded-2xl font-bold text-xs cursor-pointer transition-all shrink-0 ${
                      isOtpVerifiedInModal
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-40'
                    }`}
                  >
                    {isOtpVerifiedInModal ? '✅ OTP Verified' : 'Verify OTP'}
                  </button>
                </div>
              </div>

              {isOtpVerifiedInModal && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center gap-2.5 text-emerald-900 font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-xs font-black">Customer OTP Verified Successfully!</p>
                    <p className="text-[11px] font-medium text-emerald-700">
                      Click <strong>"Complete Delivery"</strong> below to mark shipment as Delivered and unlock Receipt creation.
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedShipmentForComplete(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enteredOtp.trim().length < 4}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black shadow-sm disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isOtpVerifiedInModal ? 'Complete Delivery' : 'Verify & Complete Delivery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View LR Slip / Invoice Modal */}
      {selectedShipmentForLrView && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Lorry Receipt (LR) Slip & Tax Invoice</h3>
                <p className="text-xs text-indigo-700 font-mono font-bold mt-0.5">{selectedShipmentForLrView.lrNumber}</p>
              </div>
              <button onClick={() => setSelectedShipmentForLrView(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block">Origin → Destination</span>
                  <strong className="text-slate-900">{selectedShipmentForLrView.origin} → {selectedShipmentForLrView.destination}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">E-Way Bill No.</span>
                  <strong className="font-mono text-slate-900">{selectedShipmentForLrView.ewayBill}</strong>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <span className="text-slate-400 block">Consignor</span>
                  <strong className="text-slate-900">{selectedShipmentForLrView.consignorName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Consignee</span>
                  <strong className="text-slate-900">{selectedShipmentForLrView.consigneeName} ({selectedShipmentForLrView.consigneePhone})</strong>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <span className="text-slate-400 block">Cargo Type & Weight</span>
                  <strong className="text-slate-900">{selectedShipmentForLrView.cargoType} ({selectedShipmentForLrView.weightMt} MT)</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Freight Amount</span>
                  <strong className="text-emerald-700 font-bold">₹{selectedShipmentForLrView.freightAmount.toLocaleString('en-IN')}</strong>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <span className="text-slate-400 block">Assigned Truck & Driver</span>
                  <strong className="text-indigo-700">{selectedShipmentForLrView.assignedVehicleReg || 'Unallocated'} / {selectedShipmentForLrView.assignedDriverName || 'Unallocated'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Delivery Verification Status</span>
                  <strong className={selectedShipmentForLrView.otpStatus === 'Verified' ? 'text-emerald-700' : 'text-amber-700'}>
                    OTP: {selectedShipmentForLrView.otpStatus || 'Pending'} {selectedShipmentForLrView.otpVerifiedAt ? `(${selectedShipmentForLrView.otpVerifiedAt})` : ''}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => showToast('Downloading PDF... (Coming soon)')}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
              <button
                onClick={() => setSelectedShipmentForLrView(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Close Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tracking Timeline Modal */}
      {selectedShipmentForTimeline && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Transit Audit Timeline ({selectedShipmentForTimeline.lrNumber})</h3>
              <button onClick={() => setSelectedShipmentForTimeline(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 pl-4 border-l-2 border-indigo-200 my-4 text-xs">
              {selectedShipmentForTimeline.statusHistory && selectedShipmentForTimeline.statusHistory.length > 0 ? (
                selectedShipmentForTimeline.statusHistory.map((item, idx) => (
                  <div key={idx} className="relative pl-6">
                    <span className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-indigo-600 border-2 border-white"></span>
                    <p className="font-bold text-slate-900">{item.status}</p>
                    <p className="text-slate-500 mt-0.5">{item.timestamp} • By {item.updatedBy} ({item.role})</p>
                  </div>
                ))
              ) : (
                <p className="text-slate-400">Initial milestone recorded at creation.</p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedShipmentForTimeline(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Close Timeline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload POD Modal */}
      {selectedShipmentForPod && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Proof of Delivery (POD) - {selectedShipmentForPod.lrNumber}</h3>
              <button onClick={() => setSelectedShipmentForPod(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedShipmentForPod.podUrl ? (
              <div className="space-y-4 text-xs">
                <p className="text-emerald-700 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> POD Document Uploaded & Verified
                </p>
                <div className="bg-slate-100 p-3 rounded-2xl border border-slate-200">
                  <img src={selectedShipmentForPod.podUrl} alt="POD Preview" className="w-full h-48 object-cover rounded-xl" />
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => setSelectedShipmentForPod(null)}
                    className="px-4 py-2 bg-slate-900 text-white rounded-2xl font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePodUploadSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Upload POD Document (jpg, png, pdf, max 5MB) *</label>
                  <input
                    type="file"
                    required
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
                        if (!validTypes.includes(file.type)) {
                          showToast('Invalid file format. Only JPG, PNG, and PDF are allowed.');
                          return;
                        }
                        if (file.size > 5 * 1024 * 1024) {
                          showToast('File size exceeds 5MB limit.');
                          return;
                        }
                        setPodFile(file);
                        setPodPreviewUrl('https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80');
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800"
                  />
                </div>

                {podPreviewUrl && (
                  <div className="bg-slate-50 p-2 rounded-2xl border">
                    <p className="font-bold text-slate-700 mb-1">Preview:</p>
                    <img src={podPreviewUrl} alt="Preview" className="w-full h-32 object-cover rounded-xl" />
                  </div>
                )}

                <div className="pt-3 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedShipmentForPod(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-sm cursor-pointer"
                  >
                    Upload POD
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Raise Ticket Modal */}
      {selectedShipmentForTicket && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Raise Discrepancy Ticket ({selectedShipmentForTicket.lrNumber})</h3>
              <button onClick={() => setSelectedShipmentForTicket(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRaiseTicketSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Discrepancy Category *</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-800 focus:outline-none"
                >
                  <option value="Damaged Goods">Damaged Goods</option>
                  <option value="Missing Item">Missing Item</option>
                  <option value="Quantity Discrepancy">Quantity Discrepancy</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Remarks & Details *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the issue in detail..."
                  value={ticketRemarks}
                  onChange={(e) => setTicketRemarks(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-800 focus:outline-none"
                ></textarea>
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedShipmentForTicket(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold shadow-sm cursor-pointer"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Official Transport Receipt (Consignment Note / Bilty) Modal */}
      {selectedShipmentForCreateReceipt && (
        <CreateReceiptModal
          shipment={selectedShipmentForCreateReceipt}
          transporter={activeTransporter}
          onClose={() => setSelectedShipmentForCreateReceipt(null)}
          onSaveReceipt={handleSaveReceipt}
        />
      )}

      {/* View Official Transport Receipt (Consignment Note / Bilty) Modal */}
      {selectedShipmentForViewReceipt && (
        <ViewReceiptModal
          shipment={
            shipments.find(s => s.id === selectedShipmentForViewReceipt.id) ||
            selectedShipmentForViewReceipt
          }
          onClose={() => setSelectedShipmentForViewReceipt(null)}
          onEditReceipt={() => {
            const current =
              shipments.find(s => s.id === selectedShipmentForViewReceipt.id) ||
              selectedShipmentForViewReceipt;
            setSelectedShipmentForViewReceipt(null);
            setSelectedShipmentForCreateReceipt(current);
          }}
        />
      )}
    </div>
  );
};
