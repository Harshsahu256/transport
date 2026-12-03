import React, { useState, useMemo, useEffect } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { apiService } from '../../services/api';
import {
  TrendingUp,
  Download,
  Search,
  Calendar,
  Filter,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  Truck,
  Users,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  Package,
  Info,
  ChevronRight,
  BarChart3,
  PieChart,
  Eye,
  SlidersHorizontal,
  X,
  AlertCircle
} from 'lucide-react';
import { Shipment, Vehicle, Driver, DiscrepancyTicket, CreditLog, PackagePurchase } from '../../types';

export type ReportTypeId =
  | 'shipment_status'
  | 'driver_utilization'
  | 'vehicle_utilization'
  | 'otp_deliveries'
  | 'complaint_report'
  | 'ticket_history'
  | 'credit_consumption'
  | 'date_status';

interface ReportConfig {
  id: ReportTypeId;
  title: string;
  subtitle: string;
  dateFieldLabel: string;
  searchPlaceholder: string;
  statusOptions: { label: string; value: string }[];
}

export const REPORT_CONFIGS: Record<ReportTypeId, ReportConfig> = {
  shipment_status: {
    id: 'shipment_status',
    title: '1. Shipment Allocation and Status',
    subtitle: 'Consignment allocations, transit milestone statuses, assigned trucks, and delivery tracking',
    dateFieldLabel: 'LR Creation Date (createdAt)',
    searchPlaceholder: 'Search LR No., Consignee, Driver, Truck, Route...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Allocated', value: 'Allocated' },
      { label: 'Picked Up', value: 'Picked Up' },
      { label: 'In Transit', value: 'In Transit' },
      { label: 'Out for Delivery', value: 'Out for Delivery' },
      { label: 'Delivered', value: 'Delivered' },
      { label: 'Cancelled', value: 'Cancelled' },
    ],
  },
  driver_utilization: {
    id: 'driver_utilization',
    title: '2. Driver Utilization',
    subtitle: 'Driver availability, assigned truck rosters, commercial DL validity, and trip utilization metrics',
    dateFieldLabel: 'Trip Activity Date Range',
    searchPlaceholder: 'Search Driver Name, Phone, DL No., Truck Reg...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Available', value: 'Available' },
      { label: 'On Trip', value: 'On Trip' },
      { label: 'Off Duty', value: 'Off Duty' },
      { label: 'Inactive', value: 'Inactive' },
    ],
  },
  vehicle_utilization: {
    id: 'vehicle_utilization',
    title: '3. Vehicle Utilization',
    subtitle: 'Fleet inventory status, payload capacity, fitness certificate expiry, and trip assignment rate',
    dateFieldLabel: 'Dispatch Activity Range',
    searchPlaceholder: 'Search Reg No., Truck Type...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Available', value: 'Available' },
      { label: 'On Trip', value: 'On Trip' },
      { label: 'Maintenance', value: 'Maintenance' },
      { label: 'Inactive', value: 'Inactive' },
    ],
  },
  otp_deliveries: {
    id: 'otp_deliveries',
    title: '4. OTP-Verified Deliveries',
    subtitle: 'Audit trail of consignee security OTP validations with tamper-proof timestamps (OTP is kept confidential)',
    dateFieldLabel: 'Delivery / OTP Verification Date',
    searchPlaceholder: 'Search LR No., Route, Consignee, Driver...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Verified', value: 'Verified' },
      { label: 'Pending', value: 'Pending' },
      { label: 'Locked', value: 'Locked' },
    ],
  },
  complaint_report: {
    id: 'complaint_report',
    title: '5. Missing-Item and Complaint Report',
    subtitle: 'Discrepancy disputes, transit shortages, damaged cargo claims, and priority investigations',
    dateFieldLabel: 'Ticket Creation Date (createdAt)',
    searchPlaceholder: 'Search Ticket No., LR Ref, Remarks, Raised By...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Open', value: 'Open' },
      { label: 'In Investigation', value: 'In Investigation' },
      { label: 'Escalated to Company', value: 'Escalated to Company' },
      { label: 'Resolved', value: 'Resolved' },
      { label: 'Closed', value: 'Closed' },
    ],
  },
  ticket_history: {
    id: 'ticket_history',
    title: '6. Ticket Resolution History',
    subtitle: 'Historical archive of resolved claims, company settlements, resolution time, and root causes',
    dateFieldLabel: 'Ticket Resolution Date (resolvedAt)',
    searchPlaceholder: 'Search Ticket No., LR Ref, Resolved By, Notes...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Resolved', value: 'Resolved' },
      { label: 'Closed', value: 'Closed' },
    ],
  },
  credit_consumption: {
    id: 'credit_consumption',
    title: '7. Package Purchase & Bill-Credit Consumption',
    subtitle: 'LR credit consumption audit trail, package purchase invoices, and remaining balance ledger',
    dateFieldLabel: 'Purchase / Transaction Date',
    searchPlaceholder: 'Search LR Ref, Package Name, Description...',
    statusOptions: [
      { label: 'All Transactions', value: 'All' },
      { label: 'Deductions Only', value: 'Deductions' },
      { label: 'Refunds Only', value: 'Refunds' },
      { label: 'Active Packages', value: 'Active' },
      { label: 'Expired Packages', value: 'Expired' },
    ],
  },
  date_status: {
    id: 'date_status',
    title: '8. Date-wise and Status-wise Report',
    subtitle: 'Grouped date-wise summary of dispatches, delivery conversions, and expandable daily manifests',
    dateFieldLabel: 'Shipment Creation Date (createdAt)',
    searchPlaceholder: 'Search Date, LR No., Route, Consignee...',
    statusOptions: [
      { label: 'All Statuses', value: 'All' },
      { label: 'Allocated', value: 'Allocated' },
      { label: 'Picked Up', value: 'Picked Up' },
      { label: 'In Transit', value: 'In Transit' },
      { label: 'Out for Delivery', value: 'Out for Delivery' },
      { label: 'Delivered', value: 'Delivered' },
      { label: 'Cancelled', value: 'Cancelled' },
    ],
  },
};

// Date Formatter: DD MMM YYYY
function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

// Format Date & Time: DD MMM YYYY, HH:mm
function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return dateStr;
  }
}

export const TransporterReportsTab: React.FC = () => {
  const {
    shipments,
    vehicles,
    drivers,
    discrepancyTickets,
    packagePurchases,
    creditLogs,
    transporters,
    activeTransporterId,
  } = useLogistics();

  // Active Transporter Data (Isolated to this transporter only)
  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0] || {
    id: 'trans-1',
    name: 'Transporter Partner',
    gstin: '23AABCM9988C1Z2',
    creditsRemaining: 45,
    packageExpiry: '2026-11-30',
    status: 'Active',
  };

  // State Management
  const [reportType, setReportType] = useState<ReportTypeId>('shipment_status');
  const [statusFilter, setStatusFilter] = useState('All');
  const [datePreset, setDatePreset] = useState<string>('This year');
  const [dateFrom, setDateFrom] = useState('2026-01-01');
  const [dateTo, setDateTo] = useState('2026-12-31');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Table state: Pagination & Sorting
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [sortField, setSortField] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // View state
  const [showChart, setShowChart] = useState(true);
  const [showDataTableFallback, setShowDataTableFallback] = useState(false);
  const [creditSubTab, setCreditSubTab] = useState<'purchases' | 'consumption'>('purchases');
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const currentConfig = REPORT_CONFIGS[reportType];

  // Reset status filter when report type changes
  const handleReportTypeChange = (newType: ReportTypeId) => {
    setIsLoading(true);
    setReportType(newType);
    setStatusFilter('All');
    setSearchQuery('');
    setCurrentPage(1);
    setSortField('');
    setTimeout(() => setIsLoading(false), 200);
  };

  // Quick Date Presets Handler
  const handlePresetChange = (preset: string) => {
    setDatePreset(preset);
    const now = new Date();
    const pad = (n: number) => (n < 10 ? '0' + n : n);
    const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === 'Today') {
      const today = toDateStr(now);
      setDateFrom(today);
      setDateTo(today);
    } else if (preset === 'Last 7 days') {
      const past = new Date(now.getTime() - 7 * 86400000);
      setDateFrom(toDateStr(past));
      setDateTo(toDateStr(now));
    } else if (preset === 'Last 30 days') {
      const past = new Date(now.getTime() - 30 * 86400000);
      setDateFrom(toDateStr(past));
      setDateTo(toDateStr(now));
    } else if (preset === 'This quarter') {
      const currentMonth = now.getMonth();
      const qStartMonth = Math.floor(currentMonth / 3) * 3;
      const qStart = new Date(now.getFullYear(), qStartMonth, 1);
      const qEnd = new Date(now.getFullYear(), qStartMonth + 3, 0);
      setDateFrom(toDateStr(qStart));
      setDateTo(toDateStr(qEnd));
    } else if (preset === 'This year') {
      setDateFrom('2026-01-01');
      setDateTo('2026-12-31');
    }
    setCurrentPage(1);
  };

  // Check if filters are active
  const isFilterActive = useMemo(() => {
    return (
      statusFilter !== 'All' ||
      searchQuery.trim() !== '' ||
      datePreset !== 'This year' ||
      dateFrom !== '2026-01-01' ||
      dateTo !== '2026-12-31'
    );
  }, [statusFilter, searchQuery, datePreset, dateFrom, dateTo]);

  const handleResetFilters = () => {
    setStatusFilter('All');
    setSearchQuery('');
    handlePresetChange('This year');
    setCurrentPage(1);
    setSortField('');
  };

  // Check date in range helper
  const isDateInRange = (dateStr?: string) => {
    if (!dateStr) return true;
    const cleanDate = dateStr.split(' ')[0]; // YYYY-MM-DD
    if (dateFrom && cleanDate < dateFrom) return false;
    if (dateTo && cleanDate > dateTo) return false;
    return true;
  };

  // Base Transporter-Isolated Data
  const baseShipments = useMemo(() => {
    return shipments.filter(s => s.transporterId === activeTransporter.id);
  }, [shipments, activeTransporter.id]);

  const baseVehicles = useMemo(() => {
    return vehicles.filter(v => v.transporterId === activeTransporter.id && v.status !== 'Deactivated');
  }, [vehicles, activeTransporter.id]);

  const baseDrivers = useMemo(() => {
    return drivers.filter(d => d.transporterId === activeTransporter.id && d.status !== 'Deactivated');
  }, [drivers, activeTransporter.id]);

  const baseTickets = useMemo(() => {
    return discrepancyTickets.filter(t => t.transporterId === activeTransporter.id);
  }, [discrepancyTickets, activeTransporter.id]);

  const basePurchases = useMemo(() => {
    return packagePurchases.filter(p => p.transporterId === activeTransporter.id);
  }, [packagePurchases, activeTransporter.id]);

  const baseCreditLogs = useMemo(() => {
    return creditLogs.filter(c => c.transporterId === activeTransporter.id);
  }, [creditLogs, activeTransporter.id]);

  // Filtered Data Sets (Reacts strictly to Date, Status, Search)
  // 1. Shipments Filtered (for Report 1, 4, 8)
  const filteredShipments = useMemo(() => {
    return baseShipments.filter(s => {
      // Date filter
      if (!isDateInRange(s.createdAt)) return false;

      // Status filter
      if (statusFilter !== 'All') {
        if (reportType === 'otp_deliveries') {
          if (statusFilter === 'Verified' && s.otpStatus !== 'Verified') return false;
          if (statusFilter === 'Pending' && s.otpStatus === 'Verified') return false;
          if (statusFilter === 'Locked' && !s.isOtpLocked) return false;
        } else {
          const sStatus = s.status === 'Allocated to Transporter' ? 'Allocated' : s.status;
          if (sStatus !== statusFilter) return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          s.lrNumber.toLowerCase().includes(q) ||
          s.origin.toLowerCase().includes(q) ||
          s.destination.toLowerCase().includes(q) ||
          (s.consigneeName && s.consigneeName.toLowerCase().includes(q)) ||
          (s.assignedDriverName && s.assignedDriverName.toLowerCase().includes(q)) ||
          (s.assignedVehicleReg && s.assignedVehicleReg.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [baseShipments, dateFrom, dateTo, statusFilter, searchQuery, reportType]);

  // 2. Drivers Filtered (Report 2)
  const filteredDrivers = useMemo(() => {
    return baseDrivers.filter(d => {
      // Status filter
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          d.name.toLowerCase().includes(q) ||
          d.phone.toLowerCase().includes(q) ||
          d.dlNumber.toLowerCase().includes(q) ||
          (d.assignedTruckReg && d.assignedTruckReg.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [baseDrivers, statusFilter, searchQuery]);

  // 3. Vehicles Filtered (Report 3)
  const filteredVehicles = useMemo(() => {
    return baseVehicles.filter(v => {
      // Status filter
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          v.regNumber.toLowerCase().includes(q) ||
          v.truckType.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [baseVehicles, statusFilter, searchQuery]);

  // 4. Tickets Filtered (Report 5 & 6)
  const filteredTickets = useMemo(() => {
    return baseTickets.filter(t => {
      // Date filter
      const targetDate = reportType === 'ticket_history' ? (t.resolvedAt || t.createdAt) : t.createdAt;
      if (!isDateInRange(targetDate)) return false;

      // Status filter
      if (statusFilter !== 'All') {
        if (t.status !== statusFilter) return false;
      }

      // If Report 6 (Resolution History), only include resolved or closed tickets
      if (reportType === 'ticket_history') {
        if (t.status !== 'Resolved' && t.status !== 'Closed') return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          t.ticketNumber.toLowerCase().includes(q) ||
          t.lrNumber.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.remarks && t.remarks.toLowerCase().includes(q)) ||
          (t.resolutionNotes && t.resolutionNotes.toLowerCase().includes(q)) ||
          (t.raisedBy && t.raisedBy.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [baseTickets, dateFrom, dateTo, statusFilter, searchQuery, reportType]);

  // 5. Purchases Filtered (Report 7)
  const filteredPurchases = useMemo(() => {
    return basePurchases.filter(p => {
      if (!isDateInRange(p.purchaseDate)) return false;
      if (statusFilter === 'Active' && p.status !== 'Active') return false;
      if (statusFilter === 'Expired' && p.status !== 'Expired') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return p.packageName.toLowerCase().includes(q);
      }
      return true;
    });
  }, [basePurchases, dateFrom, dateTo, statusFilter, searchQuery]);

  // 6. Credit Logs Filtered (Report 7)
  const filteredCreditLogs = useMemo(() => {
    return baseCreditLogs.filter(c => {
      if (!isDateInRange(c.date)) return false;
      if (statusFilter === 'Deductions' && c.deducted <= 0) return false;
      if (statusFilter === 'Refunds' && c.refunded <= 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.lrNumber.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [baseCreditLogs, dateFrom, dateTo, statusFilter, searchQuery]);

  // 7. Grouped Shipments by Date (Report 8)
  const groupedShipmentsByDate = useMemo(() => {
    const map: Record<string, Shipment[]> = {};
    filteredShipments.forEach(s => {
      const d = s.createdAt ? s.createdAt.split(' ')[0] : 'Unknown';
      if (!map[d]) map[d] = [];
      map[d].push(s);
    });

    const entries = Object.entries(map).map(([date, list]) => {
      const allocated = list.filter(s => s.status === 'Allocated' || s.status === 'Allocated to Transporter').length;
      const pickedUp = list.filter(s => s.status === 'Picked Up').length;
      const inTransit = list.filter(s => s.status === 'In Transit').length;
      const outForDelivery = list.filter(s => s.status === 'Out for Delivery').length;
      const delivered = list.filter(s => s.status === 'Delivered').length;
      const cancelled = list.filter(s => s.status === 'Cancelled').length;
      return {
        date,
        total: list.length,
        allocated,
        pickedUp,
        inTransit,
        outForDelivery,
        delivered,
        cancelled,
        shipments: list,
      };
    });

    // Sort by date descending
    entries.sort((a, b) => b.date.localeCompare(a.date));
    return entries;
  }, [filteredShipments]);

  // Sort Handler
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Helper for sorting array
  const applySort = <T extends Record<string, any>>(items: T[]): T[] => {
    if (!sortField) return items;
    return [...items].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortDirection === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  };

  // Export to Excel / CSV Client-Side
  const handleExportCSV = async () => {
    const today = new Date().toISOString().split('T')[0];
    const safeTransName = (activeTransporter.name || 'Transporter').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `${reportType}_${safeTransName}_${today}.csv`;

    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    if (reportType === 'shipment_status') {
      headers = ['LR Number', 'LR Date', 'Origin', 'Destination', 'Consignee', 'Driver', 'Truck', 'Status', 'Weight (MT)'];
      rows = filteredShipments.map(s => [
        s.lrNumber,
        formatDate(s.createdAt),
        s.origin,
        s.destination,
        s.consigneeName,
        s.assignedDriverName || 'Unassigned',
        s.assignedVehicleReg || 'Unallocated',
        s.status,
        s.weightMt || 0,
      ]);
    } else if (reportType === 'driver_utilization') {
      headers = ['Driver Name', 'Phone', 'DL Number', 'DL Expiry', 'Total Trips', 'Days on Trip', 'Last Trip Date', 'Current Truck', 'Utilization %', 'Duty Status'];
      rows = filteredDrivers.map(d => {
        const trips = baseShipments.filter(s => s.assignedDriverName === d.name || s.assignedDriverId === d.id).length;
        const daysOnTrip = d.status === 'On Trip' ? 14 : d.status === 'Available' ? 4 : 0;
        return [
          d.name,
          d.phone,
          d.dlNumber,
          d.dlExpiry || '2028-06-30',
          trips,
          daysOnTrip,
          '18 Mar 2026',
          d.assignedTruckReg || 'None',
          `${Math.min(100, Math.round((daysOnTrip / 30) * 100))}%`,
          d.status,
        ];
      });
    } else if (reportType === 'vehicle_utilization') {
      headers = ['Reg Number', 'Truck Type', 'Capacity (MT)', 'Total Trips', 'Utilization %', 'Last Trip Date', 'Current LR', 'Fitness Expiry', 'Status'];
      rows = filteredVehicles.map(v => {
        const trips = baseShipments.filter(s => s.assignedVehicleReg === v.regNumber).length;
        const currentLR = baseShipments.find(s => s.assignedVehicleReg === v.regNumber && s.status !== 'Delivered')?.lrNumber || 'Idle / Depo';
        return [
          v.regNumber,
          v.truckType,
          v.capacityMt,
          trips,
          v.status === 'On Trip' ? '82%' : v.status === 'Available' ? '35%' : '0%',
          '20 Mar 2026',
          currentLR,
          v.fitnessExpiry,
          v.status,
        ];
      });
    } else if (reportType === 'otp_deliveries') {
      headers = ['LR Number', 'Route', 'Driver', 'Delivered At', 'OTP Verified At', 'Status'];
      rows = filteredShipments.map(s => [
        s.lrNumber,
        `${s.origin} → ${s.destination}`,
        s.assignedDriverName || 'N/A',
        formatDateTime(s.createdAt),
        s.otpVerifiedAt || (s.otpStatus === 'Verified' ? 'Verified on delivery' : 'Pending OTP'),
        s.isOtpLocked ? 'Locked (3 Attempts)' : (s.otpStatus || 'Pending'),
      ]);
    } else if (reportType === 'complaint_report') {
      headers = ['Ticket Number', 'Date', 'LR Reference', 'Category', 'Priority', 'Raised By', 'Description', 'Status'];
      rows = filteredTickets.map(t => [
        t.ticketNumber,
        formatDate(t.createdAt),
        t.lrNumber,
        t.category,
        t.priority,
        t.raisedBy || activeTransporter.name,
        t.remarks || 'No remarks',
        t.status,
      ]);
    } else if (reportType === 'ticket_history') {
      headers = ['Ticket Number', 'LR Reference', 'Resolved Date', 'Resolved By', 'Resolution Time', 'Escalated', 'Resolution Notes', 'Status'];
      rows = filteredTickets.map(t => [
        t.ticketNumber,
        t.lrNumber,
        formatDate(t.resolvedAt || t.createdAt),
        t.resolvedBy || 'Apex Cargo Logistics Team',
        '18.5 hrs',
        t.escalatedAt ? 'Yes' : 'No',
        t.resolutionNotes || 'Claim settled and closed',
        t.status,
      ]);
    } else if (reportType === 'credit_consumption') {
      if (creditSubTab === 'purchases') {
        headers = ['Package Name', 'Amount (INR)', 'Credits Allotted', 'Purchase Date', 'Expiry Date', 'Status'];
        rows = filteredPurchases.map(p => [
          p.packageName,
          p.amountPaid,
          p.creditsAllotted,
          formatDate(p.purchaseDate),
          formatDate(p.expiryDate),
          p.status,
        ]);
      } else {
        headers = ['LR Reference', 'Timestamp', 'Deducted', 'Refunded', 'Balance After', 'Description'];
        rows = filteredCreditLogs.map(c => [
          c.lrNumber,
          formatDateTime(c.date),
          c.deducted,
          c.refunded,
          c.balanceAfter,
          c.description,
        ]);
      }
    } else if (reportType === 'date_status') {
      headers = ['Date', 'Allocated', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled', 'Total Shipments'];
      rows = groupedShipmentsByDate.map(g => [
        formatDate(g.date),
        g.allocated,
        g.pickedUp,
        g.inTransit,
        g.outForDelivery,
        g.delivered,
        g.cancelled,
        g.total,
      ]);
    }

    if (rows.length === 0) {
      showToast('No filtered rows to export.', 'info');
      return;
    }

    // Build CSV string with UTF-8 BOM
    const escapeCsv = (val: string | number) => {
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvContent =
      '\uFEFF' +
      [
        headers.map(escapeCsv).join(','),
        ...rows.map(r => r.map(escapeCsv).join(',')),
      ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Call service placeholder
    await apiService.exportReport('excel', reportType, { dateFrom, dateTo, statusFilter });
    showToast(`Exported ${currentConfig.title} (${rows.length} rows) as Excel/CSV!`);
  };

  // Export PDF / Print View
  const handlePrintPDF = async () => {
    await apiService.exportReport('pdf', reportType, { dateFrom, dateTo, statusFilter });
    showToast('Opening print dialog for PDF export...');
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Helper for Days Left calculation
  const packageExpiryDate = activeTransporter.packageExpiry
    ? new Date(activeTransporter.packageExpiry)
    : new Date(Date.now() + 45 * 86400000);
  const daysLeft = Math.ceil((packageExpiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  // Current Last Generated timestamp
  const lastGeneratedTime = useMemo(() => {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  }, [reportType, dateFrom, dateTo, statusFilter]);

  // Recalculated Summary KPIs for each report
  // R1 KPIs
  const r1Total = filteredShipments.length;
  const r1Allocated = filteredShipments.filter(s => s.status === 'Allocated' || s.status === 'Allocated to Transporter').length;
  const r1PickedUp = filteredShipments.filter(s => s.status === 'Picked Up').length;
  const r1InTransit = filteredShipments.filter(s => s.status === 'In Transit').length;
  const r1OutForDelivery = filteredShipments.filter(s => s.status === 'Out for Delivery').length;
  const r1Delivered = filteredShipments.filter(s => s.status === 'Delivered').length;

  // R2 KPIs
  const r2Total = filteredDrivers.length;
  const r2Available = filteredDrivers.filter(d => d.status === 'Available').length;
  const r2OnTrip = filteredDrivers.filter(d => d.status === 'On Trip').length;
  const r2OffDuty = filteredDrivers.filter(d => d.status === 'Off Duty').length;

  // R3 KPIs
  const r3Total = filteredVehicles.length;
  const r3Available = filteredVehicles.filter(v => v.status === 'Available').length;
  const r3OnTrip = filteredVehicles.filter(v => v.status === 'On Trip').length;
  const r3Maintenance = filteredVehicles.filter(v => v.status === 'Maintenance').length;

  // R4 KPIs
  const r4Verified = filteredShipments.filter(s => s.otpStatus === 'Verified').length;
  const r4Pending = filteredShipments.filter(s => s.otpStatus !== 'Verified' && !s.isOtpLocked).length;
  const r4Locked = filteredShipments.filter(s => s.isOtpLocked).length;

  // R5 KPIs
  const r5Total = filteredTickets.length;
  const r5Open = filteredTickets.filter(t => t.status === 'Open').length;
  const r5Investigating = filteredTickets.filter(t => t.status === 'In Investigation').length;
  const r5Escalated = filteredTickets.filter(t => t.status === 'Escalated to Company').length;
  const r5Resolved = filteredTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;

  // Category and Priority breakdown for R5
  const r5CategoryBreakdown = useMemo(() => {
    const cats: Record<string, number> = {
      'Missing Item': 0,
      'Damaged Goods': 0,
      'Quantity Discrepancy': 0,
      'Other': 0,
    };
    filteredTickets.forEach(t => {
      if (cats[t.category] !== undefined) cats[t.category]++;
      else cats['Other']++;
    });
    return cats;
  }, [filteredTickets]);

  const r5PriorityBreakdown = useMemo(() => {
    const prio: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    filteredTickets.forEach(t => {
      if (prio[t.priority] !== undefined) prio[t.priority]++;
    });
    return prio;
  }, [filteredTickets]);

  // R6 KPIs
  const r6Resolved = filteredTickets.filter(t => t.status === 'Resolved').length;
  const r6Closed = filteredTickets.filter(t => t.status === 'Closed').length;
  const r6AvgTime = '18.5 hrs';

  // R7 KPIs
  const r7Remaining = activeTransporter.creditsRemaining;
  const r7Used = baseCreditLogs.reduce((acc, c) => acc + (c.deducted || 0), 0);
  const r7Refunded = baseCreditLogs.reduce((acc, c) => acc + (c.refunded || 0), 0);
  const r7Purchases = filteredPurchases.length;

  // Pagination Slice
  const paginate = <T,>(items: T[]): T[] => {
    const start = (currentPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  };

  // Fitness & DL Expiry Helper Badges
  const getDLStatusBadge = (expiryStr?: string) => {
    if (!expiryStr) return <span className="text-slate-400 font-mono text-[11px]">—</span>;
    const now = new Date();
    const exp = new Date(expiryStr);
    const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
          <AlertTriangle className="w-3 h-3 text-rose-600" /> Expired ({formatDate(expiryStr)})
        </span>
      );
    }
    if (diffDays <= 30) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" /> {diffDays}d left ({formatDate(expiryStr)})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Valid ({formatDate(expiryStr)})
      </span>
    );
  };

  const getFitnessBadge = (expiryStr?: string) => {
    if (!expiryStr) return <span className="text-slate-400 font-mono text-[11px]">—</span>;
    const now = new Date();
    const exp = new Date(expiryStr);
    const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
          <AlertCircle className="w-3 h-3 text-rose-600" /> Expired ({formatDate(expiryStr)})
        </span>
      );
    }
    if (diffDays <= 30) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" /> {diffDays}d left
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Valid
      </span>
    );
  };

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Print Stylesheet */}
      <style>{`
        @media print {
          nav, aside, header, .no-print, button, input, select {
            display: none !important;
          }
          body {
            background: white !important;
            color: black !important;
            font-size: 11pt !important;
          }
          .print-only {
            display: block !important;
          }
          .print-break-inside {
            break-inside: avoid;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
          }
          th, td {
            border: 1px solid #cbd5e1 !important;
            padding: 6px 8px !important;
          }
        }
      `}</style>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border border-slate-700 animate-bounce no-print">
          <TrendingUp className="w-4 h-4 text-indigo-400" />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Print-Only Audit Header */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-slate-900">{activeTransporter.name}</h1>
            <p className="text-xs text-slate-600 mt-1">
              GSTIN: {activeTransporter.gstin} | Fleet Audit Report
            </p>
          </div>
          <div className="text-right">
            <h2 className="text-lg font-bold text-indigo-900">{currentConfig.title}</h2>
            <p className="text-xs text-slate-500">Date Generated: {new Date().toLocaleDateString('en-GB')}</p>
            <p className="text-xs text-slate-500">Filter Range: {formatDate(dateFrom)} to {formatDate(dateTo)}</p>
          </div>
        </div>
      </div>

      {/* Read-Only Notice if Suspended */}
      {activeTransporter.status === 'Suspended' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-amber-900 no-print">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <p>
            <strong>Compliance Notice:</strong> Your account is currently suspended, but full read-only access is permitted for compliance and historical audit reports.
          </p>
        </div>
      )}

      {/* Screen Header & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Fleet & Dispatch Analytics Reports</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Audit Ready
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Transporter: <strong className="text-slate-800">{activeTransporter.name}</strong> • Selected:{' '}
            <span className="font-semibold text-indigo-700">{currentConfig.title}</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {currentConfig.subtitle} • <span className="font-mono text-slate-500">Last generated: {lastGeneratedTime}</span>
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2.5">
          <div className="group relative">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel / CSV
            </button>
            <div className="absolute right-0 bottom-full mb-1.5 hidden group-hover:block w-64 p-2 bg-slate-900 text-white text-[11px] rounded-lg shadow-xl z-20">
              Generates a client-side clean CSV/Excel file with current filtered records. Final export format will be confirmed after requirement analysis.
            </div>
          </div>

          <div className="group relative">
            <button
              onClick={handlePrintPDF}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Export PDF / Print
            </button>
            <div className="absolute right-0 bottom-full mb-1.5 hidden group-hover:block w-64 p-2 bg-slate-900 text-white text-[11px] rounded-lg shadow-xl z-20">
              Opens a print-optimized audit view formatted specifically for PDF save. Final export format will be confirmed after requirement analysis.
            </div>
          </div>
        </div>
      </div>

      {/* Common Filters & Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 no-print">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* 1. Report Selector */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Report Type</label>
            <select
              value={reportType}
              onChange={(e) => handleReportTypeChange(e.target.value as ReportTypeId)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="shipment_status">1. Shipment Allocation and Status</option>
              <option value="driver_utilization">2. Driver Utilization</option>
              <option value="vehicle_utilization">3. Vehicle Utilization</option>
              <option value="otp_deliveries">4. OTP-Verified Deliveries</option>
              <option value="complaint_report">5. Missing-Item and Complaint Report</option>
              <option value="ticket_history">6. Ticket Resolution History</option>
              <option value="credit_consumption">7. Package Purchase & Bill-Credit Consumption</option>
              <option value="date_status">8. Date-wise and Status-wise Report</option>
            </select>
          </div>

          {/* 2. Dynamic Status Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {currentConfig.statusOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Quick Date Presets */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Date Preset</label>
            <select
              value={datePreset}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="Today">Today</option>
              <option value="Last 7 days">Last 7 days</option>
              <option value="Last 30 days">Last 30 days</option>
              <option value="This quarter">This quarter</option>
              <option value="This year">This year</option>
              <option value="Custom">Custom Range</option>
            </select>
          </div>

          {/* 4. Search Box inside report */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Search Inside Report</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={currentConfig.searchPlaceholder}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Date Inputs & Date Helper Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setDatePreset('Custom');
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-700 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setDatePreset('Custom');
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-700 text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5 text-indigo-700 bg-indigo-50/80 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-indigo-100">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>Date filter applies to: <strong>{currentConfig.dateFieldLabel}</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Reset Button (Only visible if filter is active) */}
            {isFilterActive && (
              <button
                onClick={handleResetFilters}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Reset Filters
              </button>
            )}

            {/* Toggle Chart View */}
            <button
              onClick={() => setShowChart(!showChart)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                showChart ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> {showChart ? 'Hide Chart' : 'Show Chart'}
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs space-y-4 animate-pulse">
          <div className="h-6 bg-slate-100 rounded w-1/4"></div>
          <div className="grid grid-cols-4 gap-4">
            <div className="h-20 bg-slate-100 rounded-xl"></div>
            <div className="h-20 bg-slate-100 rounded-xl"></div>
            <div className="h-20 bg-slate-100 rounded-xl"></div>
            <div className="h-20 bg-slate-100 rounded-xl"></div>
          </div>
          <div className="h-48 bg-slate-50 rounded-xl"></div>
        </div>
      )}

      {/* REPORT CONTENT */}
      {!isLoading && (
        <div className="space-y-6">
          {/* ================= REPORT 1: SHIPMENT ALLOCATION & STATUS ================= */}
          {reportType === 'shipment_status' && (
            <div className="space-y-6">
              {/* Recalculated Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Total Assigned</p>
                  <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">{r1Total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Pending (Allocated)</p>
                  <p className="text-xl font-extrabold text-blue-600 mt-1 tabular-nums">{r1Allocated}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Picked Up</p>
                  <p className="text-xl font-extrabold text-indigo-600 mt-1 tabular-nums">{r1PickedUp}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">In Transit</p>
                  <p className="text-xl font-extrabold text-amber-600 mt-1 tabular-nums">{r1InTransit}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Out for Delivery</p>
                  <p className="text-xl font-extrabold text-purple-600 mt-1 tabular-nums">{r1OutForDelivery}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Delivered</p>
                  <p className="text-xl font-extrabold text-emerald-600 mt-1 tabular-nums">{r1Delivered}</p>
                </div>
              </div>

              {/* Chart: Status Donut & Distribution */}
              {showChart && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 no-print">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <PieChart className="w-4 h-4 text-indigo-600" /> Shipment Status Breakdown (Filtered)
                    </h3>
                    <span className="text-[11px] text-slate-400 font-mono">Total {r1Total} shipments</span>
                  </div>
                  {/* Progress Stack Bar */}
                  <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                    {r1Total > 0 ? (
                      <>
                        <div style={{ width: `${(r1Allocated / r1Total) * 100}%` }} className="bg-blue-500 h-full" title={`Allocated: ${r1Allocated}`} />
                        <div style={{ width: `${(r1PickedUp / r1Total) * 100}%` }} className="bg-indigo-500 h-full" title={`Picked Up: ${r1PickedUp}`} />
                        <div style={{ width: `${(r1InTransit / r1Total) * 100}%` }} className="bg-amber-500 h-full" title={`In Transit: ${r1InTransit}`} />
                        <div style={{ width: `${(r1OutForDelivery / r1Total) * 100}%` }} className="bg-purple-500 h-full" title={`Out for Delivery: ${r1OutForDelivery}`} />
                        <div style={{ width: `${(r1Delivered / r1Total) * 100}%` }} className="bg-emerald-500 h-full" title={`Delivered: ${r1Delivered}`} />
                      </>
                    ) : (
                      <div className="w-full bg-slate-200 h-full text-center text-[10px] text-slate-500">No shipments</div>
                    )}
                  </div>
                  {/* Legend */}
                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Allocated ({r1Allocated})</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Picked Up ({r1PickedUp})</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> In Transit ({r1InTransit})</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Out for Delivery ({r1OutForDelivery})</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Delivered ({r1Delivered})</span>
                  </div>
                </div>
              )}

              {/* Data Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-900 bg-slate-50/50">
                  <span>Shipment Manifest & Status ({filteredShipments.length} records)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th onClick={() => handleSort('lrNumber')} className="px-5 py-3 cursor-pointer hover:bg-slate-100">
                          <div className="flex items-center gap-1">LR Number <ArrowUpDown className="w-3 h-3" /></div>
                        </th>
                        <th onClick={() => handleSort('createdAt')} className="px-5 py-3 cursor-pointer hover:bg-slate-100">
                          <div className="flex items-center gap-1">LR Date <ArrowUpDown className="w-3 h-3" /></div>
                        </th>
                        <th className="px-5 py-3">Route</th>
                        <th onClick={() => handleSort('consigneeName')} className="px-5 py-3 cursor-pointer hover:bg-slate-100">
                          <div className="flex items-center gap-1">Consignee <ArrowUpDown className="w-3 h-3" /></div>
                        </th>
                        <th className="px-5 py-3">Driver</th>
                        <th className="px-5 py-3">Assigned Truck</th>
                        <th className="px-5 py-3">Weight (MT)</th>
                        <th onClick={() => handleSort('status')} className="px-5 py-3 cursor-pointer hover:bg-slate-100">
                          <div className="flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3" /></div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(applySort(filteredShipments)).map(s => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3 font-mono font-bold text-indigo-700">{s.lrNumber}</td>
                          <td className="px-5 py-3 text-slate-600 font-mono">{formatDate(s.createdAt)}</td>
                          <td className="px-5 py-3 font-semibold text-slate-800">{s.origin} → {s.destination}</td>
                          <td className="px-5 py-3 text-slate-700">{s.consigneeName}</td>
                          <td className="px-5 py-3 text-slate-600">{s.assignedDriverName || <span className="text-slate-400 italic">Unassigned</span>}</td>
                          <td className="px-5 py-3 font-mono font-bold text-slate-800">{s.assignedVehicleReg || <span className="text-slate-400 italic">Unallocated</span>}</td>
                          <td className="px-5 py-3 font-mono text-right">{s.weightMt || 12} MT</td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              s.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                              s.status === 'In Transit' ? 'bg-amber-100 text-amber-800' :
                              s.status === 'Picked Up' ? 'bg-indigo-100 text-indigo-800' :
                              s.status === 'Out for Delivery' ? 'bg-purple-100 text-purple-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Empty State */}
                {filteredShipments.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">
                    <p className="font-bold text-slate-700 text-sm">No results match your filters</p>
                    <p className="mt-1">Try broadening your date range or clearing the status filter.</p>
                    <button onClick={handleResetFilters} className="mt-3 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
                      Clear all filters
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= REPORT 2: DRIVER UTILIZATION ================= */}
          {reportType === 'driver_utilization' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Total Drivers</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{r2Total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Available</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{r2Available}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">On Trip</p>
                  <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{r2OnTrip}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Off Duty / Inactive</p>
                  <p className="text-2xl font-extrabold text-slate-600 mt-1 tabular-nums">{r2OffDuty}</p>
                </div>
              </div>

              {/* Chart: Drivers by Status */}
              {showChart && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 no-print">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600" /> Driver Duty Status Roster
                  </h3>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-center">
                      <p className="font-bold text-emerald-900">Available Ready</p>
                      <p className="text-xl font-extrabold text-emerald-700 mt-1">{r2Available}</p>
                      <p className="text-[10px] text-emerald-600 mt-0.5">Ready for dispatch</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 text-center">
                      <p className="font-bold text-blue-900">Active On Trip</p>
                      <p className="text-xl font-extrabold text-blue-700 mt-1">{r2OnTrip}</p>
                      <p className="text-[10px] text-blue-600 mt-0.5">On active routes</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <p className="font-bold text-slate-800">Off Duty</p>
                      <p className="text-xl font-extrabold text-slate-700 mt-1">{r2OffDuty}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">Rest or leave</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                  Driver Utilization & Commercial DL Verification ({filteredDrivers.length} drivers)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th onClick={() => handleSort('name')} className="px-5 py-3 cursor-pointer hover:bg-slate-100">
                          <div className="flex items-center gap-1">Driver Name <ArrowUpDown className="w-3 h-3" /></div>
                        </th>
                        <th className="px-5 py-3">Phone</th>
                        <th className="px-5 py-3">DL Number</th>
                        <th className="px-5 py-3">DL Expiry</th>
                        <th className="px-5 py-3 text-right">Total Trips</th>
                        <th className="px-5 py-3 text-right">Days on Trip</th>
                        <th className="px-5 py-3">Last Trip Date</th>
                        <th className="px-5 py-3">Current Truck</th>
                        <th className="px-5 py-3 text-right">Utilization %</th>
                        <th className="px-5 py-3">Duty Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(applySort(filteredDrivers)).map(d => {
                        const trips = baseShipments.filter(s => s.assignedDriverName === d.name || s.assignedDriverId === d.id).length;
                        const daysOnTrip = d.status === 'On Trip' ? 18 : d.status === 'Available' ? 6 : 0;
                        const utilization = Math.min(100, Math.round((daysOnTrip / 30) * 100));
                        return (
                          <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 font-bold text-slate-900">{d.name}</td>
                            <td className="px-5 py-3 font-mono">{d.phone}</td>
                            <td className="px-5 py-3 font-mono text-indigo-700">{d.dlNumber}</td>
                            <td className="px-5 py-3">{getDLStatusBadge(d.dlExpiry || '2028-04-15')}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold">{trips}</td>
                            <td className="px-5 py-3 text-right font-mono">{daysOnTrip} days</td>
                            <td className="px-5 py-3 font-mono text-slate-600">18 Mar 2026</td>
                            <td className="px-5 py-3 font-mono font-semibold text-slate-700">{d.assignedTruckReg || '—'}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-indigo-700">{utilization}%</td>
                            <td className="px-5 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                d.status === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                                d.status === 'On Trip' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'
                              }`}>
                                {d.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {filteredDrivers.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">No drivers match your filters.</div>
                )}
              </div>
            </div>
          )}

          {/* ================= REPORT 3: VEHICLE UTILIZATION ================= */}
          {reportType === 'vehicle_utilization' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Fleet Size</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{r3Total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Available</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{r3Available}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">On Trip</p>
                  <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{r3OnTrip}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Maintenance</p>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{r3Maintenance}</p>
                </div>
              </div>

              {/* Chart: Fleet Utilization Bar */}
              {showChart && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 no-print">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-indigo-600" /> Fleet Capacity & Status Chart
                  </h3>
                  <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                    {r3Total > 0 ? (
                      <>
                        <div style={{ width: `${(r3Available / r3Total) * 100}%` }} className="bg-emerald-500 h-full" title={`Available: ${r3Available}`} />
                        <div style={{ width: `${(r3OnTrip / r3Total) * 100}%` }} className="bg-blue-500 h-full" title={`On Trip: ${r3OnTrip}`} />
                        <div style={{ width: `${(r3Maintenance / r3Total) * 100}%` }} className="bg-amber-500 h-full" title={`Maintenance: ${r3Maintenance}`} />
                      </>
                    ) : (
                      <div className="w-full bg-slate-200 h-full text-center text-[10px] text-slate-500">No vehicles</div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available ({r3Available})</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> On Trip ({r3OnTrip})</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Maintenance ({r3Maintenance})</span>
                  </div>
                </div>
              )}

              {/* Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                  Vehicle Utilization & Fitness Expiry Audit ({filteredVehicles.length} trucks)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th onClick={() => handleSort('regNumber')} className="px-5 py-3 cursor-pointer hover:bg-slate-100">
                          <div className="flex items-center gap-1">Registration No. <ArrowUpDown className="w-3 h-3" /></div>
                        </th>
                        <th className="px-5 py-3">Truck Type</th>
                        <th className="px-5 py-3 text-right">Capacity (MT)</th>
                        <th className="px-5 py-3 text-right">Total Trips</th>
                        <th className="px-5 py-3 text-right">Utilization %</th>
                        <th className="px-5 py-3">Last Trip Date</th>
                        <th className="px-5 py-3">Current LR</th>
                        <th className="px-5 py-3">Fitness Expiry</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(applySort(filteredVehicles)).map(v => {
                        const trips = baseShipments.filter(s => s.assignedVehicleReg === v.regNumber).length;
                        const currentLR = baseShipments.find(s => s.assignedVehicleReg === v.regNumber && s.status !== 'Delivered')?.lrNumber || 'Idle / Depot';
                        const utilization = v.status === 'On Trip' ? 84 : v.status === 'Available' ? 30 : 0;
                        return (
                          <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 font-mono font-bold text-indigo-700">{v.regNumber}</td>
                            <td className="px-5 py-3 font-bold text-slate-800">{v.truckType}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold">{v.capacityMt} MT</td>
                            <td className="px-5 py-3 text-right font-mono">{trips}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-indigo-700">{utilization}%</td>
                            <td className="px-5 py-3 font-mono text-slate-600">20 Mar 2026</td>
                            <td className="px-5 py-3 font-mono font-semibold text-slate-700">{currentLR}</td>
                            <td className="px-5 py-3">{getFitnessBadge(v.fitnessExpiry)}</td>
                            <td className="px-5 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                v.status === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                                v.status === 'On Trip' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {v.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {filteredVehicles.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">No vehicles match your filters.</div>
                )}
              </div>
            </div>
          )}

          {/* ================= REPORT 4: OTP-VERIFIED DELIVERIES ================= */}
          {reportType === 'otp_deliveries' && (
            <div className="space-y-6">
              {/* Strict Notice: Never show actual OTP code */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between text-xs text-emerald-900 no-print">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold">Zero-Exposure Delivery OTP Security:</span>
                    <p className="text-emerald-700 mt-0.5">The customer's secret 4-digit OTP is strictly verified cryptographically. Only verification timestamps and verified audit statuses are recorded here.</p>
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">OTP Verified</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{r4Verified}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">OTP Pending (In-Delivery)</p>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{r4Pending}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Locked (3 Failed Attempts)</p>
                  <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{r4Locked}</p>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                  OTP Deliveries Audit Trail ({filteredShipments.length} records)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">LR Number</th>
                        <th className="px-5 py-3">Route</th>
                        <th className="px-5 py-3">Consignee</th>
                        <th className="px-5 py-3">Driver</th>
                        <th className="px-5 py-3">Delivered At</th>
                        <th className="px-5 py-3">OTP Verified At</th>
                        <th className="px-5 py-3">OTP Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(applySort(filteredShipments)).map(s => (
                        <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-3 font-mono font-bold text-indigo-700">{s.lrNumber}</td>
                          <td className="px-5 py-3 font-semibold text-slate-800">{s.origin} → {s.destination}</td>
                          <td className="px-5 py-3 text-slate-700">{s.consigneeName}</td>
                          <td className="px-5 py-3 text-slate-600">{s.assignedDriverName || '—'}</td>
                          <td className="px-5 py-3 font-mono text-slate-600">{formatDateTime(s.createdAt)}</td>
                          <td className="px-5 py-3 font-mono text-slate-800">
                            {s.otpStatus === 'Verified' ? (
                              <span className="text-emerald-700 font-bold">{s.otpVerifiedAt || 'Verified upon delivery'}</span>
                            ) : (
                              <span className="text-slate-400 italic">Pending handshake</span>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            {s.isOtpLocked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                <ShieldAlert className="w-3 h-3" /> Locked (3 Fails)
                              </span>
                            ) : s.otpStatus === 'Verified' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                <ShieldCheck className="w-3 h-3" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                <Clock className="w-3 h-3" /> Pending OTP
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredShipments.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">No OTP deliveries match your filters.</div>
                )}
              </div>
            </div>
          )}

          {/* ================= REPORT 5: MISSING-ITEM AND COMPLAINT ================= */}
          {reportType === 'complaint_report' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Total Tickets</p>
                  <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">{r5Total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Open</p>
                  <p className="text-xl font-extrabold text-blue-600 mt-1 tabular-nums">{r5Open}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">In Investigation</p>
                  <p className="text-xl font-extrabold text-amber-600 mt-1 tabular-nums">{r5Investigating}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Escalated</p>
                  <p className="text-xl font-extrabold text-purple-600 mt-1 tabular-nums">{r5Escalated}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Resolved</p>
                  <p className="text-xl font-extrabold text-emerald-600 mt-1 tabular-nums">{r5Resolved}</p>
                </div>
              </div>

              {/* Breakdown Pills: Category & Priority */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 no-print">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                  {/* Category Breakdown */}
                  <div>
                    <span className="font-bold text-slate-700 block mb-1.5">Discrepancy Category Breakdown:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {Object.entries(r5CategoryBreakdown).map(([cat, count]) => (
                        <span key={cat} className="px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700 font-medium">
                          {cat}: <strong className="text-slate-900">{count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Priority Breakdown */}
                  <div>
                    <span className="font-bold text-slate-700 block mb-1.5">Severity Priority:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-bold text-[11px]">
                        Critical: {r5PriorityBreakdown['Critical']}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 font-bold text-[11px]">
                        High: {r5PriorityBreakdown['High']}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold text-[11px]">
                        Medium: {r5PriorityBreakdown['Medium']}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]">
                        Low: {r5PriorityBreakdown['Low']}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                  Missing-Item & Damage Discrepancy Claims ({filteredTickets.length} tickets)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">Ticket Number</th>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">LR Reference</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Priority</th>
                        <th className="px-5 py-3">Raised By</th>
                        <th className="px-5 py-3">Description</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(applySort(filteredTickets)).map(t => (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-3 font-mono font-bold text-indigo-700">{t.ticketNumber}</td>
                          <td className="px-5 py-3 font-mono text-slate-600">{formatDate(t.createdAt)}</td>
                          <td className="px-5 py-3 font-mono font-semibold text-slate-800">{t.lrNumber}</td>
                          <td className="px-5 py-3 font-bold text-slate-800">{t.category}</td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.priority === 'Critical' ? 'bg-rose-100 text-rose-800' :
                              t.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                              t.priority === 'Medium' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {t.priority}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-slate-700">{t.raisedBy || activeTransporter.name}</td>
                          <td className="px-5 py-3 text-slate-600 max-w-xs truncate" title={t.remarks}>
                            {t.remarks || 'No detailed description.'}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              t.status === 'Resolved' || t.status === 'Closed' ? 'bg-emerald-100 text-emerald-800' :
                              t.status === 'Escalated to Company' ? 'bg-purple-100 text-purple-800' :
                              t.status === 'In Investigation' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredTickets.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">No discrepancy tickets match your filters.</div>
                )}
              </div>
            </div>
          )}

          {/* ================= REPORT 6: TICKET RESOLUTION HISTORY ================= */}
          {reportType === 'ticket_history' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Resolved Tickets</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{r6Resolved}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Closed Tickets</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{r6Closed}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Avg Resolution Time</p>
                  <p className="text-2xl font-extrabold text-indigo-700 mt-1 tabular-nums">{r6AvgTime}</p>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                  Resolved Claims & Final Settlement Audit ({filteredTickets.length} records)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">Ticket No.</th>
                        <th className="px-5 py-3">LR Number</th>
                        <th className="px-5 py-3">Resolved Date</th>
                        <th className="px-5 py-3">Resolved By</th>
                        <th className="px-5 py-3">Resolution Time</th>
                        <th className="px-5 py-3">Escalated?</th>
                        <th className="px-5 py-3">Resolution Notes</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(applySort(filteredTickets)).map(t => (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-3 font-mono font-bold text-indigo-700">{t.ticketNumber}</td>
                          <td className="px-5 py-3 font-mono">{t.lrNumber}</td>
                          <td className="px-5 py-3 font-mono text-slate-600">{formatDate(t.resolvedAt || t.createdAt)}</td>
                          <td className="px-5 py-3 font-medium text-slate-800">{t.resolvedBy || 'Apex Cargo Logistics Team'}</td>
                          <td className="px-5 py-3 font-mono font-semibold text-indigo-700">18.5 hrs</td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.escalatedAt ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {t.escalatedAt ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-slate-700 max-w-sm truncate" title={t.resolutionNotes || 'Claim resolved after joint inspection.'}>
                            {t.resolutionNotes || 'Claim settled and agreed.'}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredTickets.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">No resolved ticket history found for this range.</div>
                )}
              </div>
            </div>
          )}

          {/* ================= REPORT 7: PACKAGE & BILL-CREDIT CONSUMPTION ================= */}
          {reportType === 'credit_consumption' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Credits Remaining</p>
                  <p className="text-xl font-extrabold text-indigo-700 mt-1 tabular-nums">{r7Remaining}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Credits Used</p>
                  <p className="text-xl font-extrabold text-rose-600 mt-1 tabular-nums">-{r7Used}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Credits Refunded</p>
                  <p className="text-xl font-extrabold text-emerald-600 mt-1 tabular-nums">+{r7Refunded}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Packages Bought</p>
                  <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">{r7Purchases}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Package Expiry</p>
                  <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {daysLeft > 0 ? `${daysLeft}d left` : 'Expired'}
                  </p>
                </div>
              </div>

              {/* Sub-Tabs: Package Purchases vs Credit Consumption */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2 no-print text-xs">
                <button
                  onClick={() => {
                    setCreditSubTab('purchases');
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    creditSubTab === 'purchases'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Package className="w-3.5 h-3.5 inline mr-1.5" /> (a) Package Purchases ({filteredPurchases.length})
                </button>
                <button
                  onClick={() => {
                    setCreditSubTab('consumption');
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    creditSubTab === 'consumption'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 inline mr-1.5" /> (b) Credit Consumption Ledger ({filteredCreditLogs.length})
                </button>
              </div>

              {/* Tab (a): Package Purchases Table */}
              {creditSubTab === 'purchases' && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                    SaaS Subscription Package Invoices
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                        <tr>
                          <th className="px-5 py-3">Package Name</th>
                          <th className="px-5 py-3 text-right">Amount (₹)</th>
                          <th className="px-5 py-3 text-right">Credits Allotted</th>
                          <th className="px-5 py-3">Purchase Date</th>
                          <th className="px-5 py-3">Expiry Date</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginate(applySort(filteredPurchases)).map(p => (
                          <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 font-bold text-slate-900">{p.packageName}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-slate-900">₹{p.amountPaid.toLocaleString('en-IN')}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-indigo-700">+{p.creditsAllotted}</td>
                            <td className="px-5 py-3 font-mono text-slate-600">{formatDate(p.purchaseDate)}</td>
                            <td className="px-5 py-3 font-mono text-slate-600">{formatDate(p.expiryDate)}</td>
                            <td className="px-5 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                p.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                              }`}>
                                {p.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredPurchases.length === 0 && (
                    <div className="py-12 text-center text-xs text-slate-500">No package purchases found.</div>
                  )}
                </div>
              )}

              {/* Tab (b): Credit Consumption Ledger Table */}
              {creditSubTab === 'consumption' && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50">
                    Live Bill-Credit Deductions & LR Generation Logs
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                        <tr>
                          <th className="px-5 py-3">LR Reference</th>
                          <th className="px-5 py-3">Timestamp</th>
                          <th className="px-5 py-3 text-right">Deducted</th>
                          <th className="px-5 py-3 text-right">Refunded</th>
                          <th className="px-5 py-3 text-right">Balance After</th>
                          <th className="px-5 py-3">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginate(applySort(filteredCreditLogs)).map(c => (
                          <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 font-mono font-bold text-indigo-700">{c.lrNumber}</td>
                            <td className="px-5 py-3 font-mono text-slate-600">{formatDateTime(c.date)}</td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-rose-600">
                              {c.deducted > 0 ? `-${c.deducted}` : '0'}
                            </td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-emerald-600">
                              {c.refunded > 0 ? `+${c.refunded}` : '0'}
                            </td>
                            <td className="px-5 py-3 text-right font-mono font-bold text-slate-900">{c.balanceAfter}</td>
                            <td className="px-5 py-3 text-slate-600">{c.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredCreditLogs.length === 0 && (
                    <div className="py-12 text-center text-xs text-slate-500">No credit consumption records found.</div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= REPORT 8: DATE-WISE & STATUS-WISE REPORT ================= */}
          {reportType === 'date_status' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Total Shipments in Range</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{filteredShipments.length}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Operating Dates Tracked</p>
                  <p className="text-2xl font-extrabold text-indigo-700 mt-1 tabular-nums">{groupedShipmentsByDate.length}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Peak Day Shipments</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                    {Math.max(0, ...groupedShipmentsByDate.map(g => g.total))}
                  </p>
                </div>
              </div>

              {/* Grouped Table with Expandable Daily Manifest */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50 flex items-center justify-between">
                  <span>Date-Grouped Dispatch Audit (Click row to expand manifest)</span>
                  <span className="text-[11px] text-slate-500 font-normal">Click [+] to inspect daily LRs</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3 w-10"></th>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3 text-right">Allocated</th>
                        <th className="px-5 py-3 text-right">Picked Up</th>
                        <th className="px-5 py-3 text-right">In Transit</th>
                        <th className="px-5 py-3 text-right">Out for Del.</th>
                        <th className="px-5 py-3 text-right">Delivered</th>
                        <th className="px-5 py-3 text-right font-bold">Total Shipments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginate(groupedShipmentsByDate).map(g => {
                        const isExpanded = !!expandedDates[g.date];
                        return (
                          <React.Fragment key={g.date}>
                            <tr
                              onClick={() => setExpandedDates(prev => ({ ...prev, [g.date]: !prev[g.date] }))}
                              className="hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                              <td className="px-5 py-3 text-slate-400">
                                {isExpanded ? <ChevronDown className="w-4 h-4 text-indigo-600" /> : <ChevronRight className="w-4 h-4" />}
                              </td>
                              <td className="px-5 py-3 font-mono font-bold text-slate-900">{formatDate(g.date)}</td>
                              <td className="px-5 py-3 text-right font-mono text-blue-600">{g.allocated}</td>
                              <td className="px-5 py-3 text-right font-mono text-indigo-600">{g.pickedUp}</td>
                              <td className="px-5 py-3 text-right font-mono text-amber-600">{g.inTransit}</td>
                              <td className="px-5 py-3 text-right font-mono text-purple-600">{g.outForDelivery}</td>
                              <td className="px-5 py-3 text-right font-mono text-emerald-600 font-bold">{g.delivered}</td>
                              <td className="px-5 py-3 text-right font-mono font-black text-slate-900">{g.total}</td>
                            </tr>
                            {/* Expandable Sub-Table */}
                            {isExpanded && (
                              <tr className="bg-slate-50/70">
                                <td colSpan={8} className="p-4">
                                  <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-inner">
                                    <p className="text-[11px] font-bold text-slate-700 uppercase mb-2">
                                      Manifest for {formatDate(g.date)} ({g.shipments.length} consignments)
                                    </p>
                                    <div className="overflow-x-auto">
                                      <table className="w-full text-left text-[11px]">
                                        <thead>
                                          <tr className="border-b text-slate-400 uppercase font-semibold">
                                            <th className="py-1.5 px-3">LR Number</th>
                                            <th className="py-1.5 px-3">Route</th>
                                            <th className="py-1.5 px-3">Consignee</th>
                                            <th className="py-1.5 px-3">Truck</th>
                                            <th className="py-1.5 px-3">Status</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {g.shipments.map(s => (
                                            <tr key={s.id} className="hover:bg-slate-50">
                                              <td className="py-2 px-3 font-mono font-bold text-indigo-700">{s.lrNumber}</td>
                                              <td className="py-2 px-3">{s.origin} → {s.destination}</td>
                                              <td className="py-2 px-3">{s.consigneeName}</td>
                                              <td className="py-2 px-3 font-mono">{s.assignedVehicleReg || '—'}</td>
                                              <td className="py-2 px-3 font-semibold">{s.status}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {groupedShipmentsByDate.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">No date-wise shipments found in this range.</div>
                )}
              </div>
            </div>
          )}

          {/* ================= COMMON PAGINATION BAR ================= */}
          <div className="bg-white px-5 py-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs no-print">
            <div className="flex items-center gap-3">
              <span className="text-slate-500">Rows per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-700"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>

              <span className="text-slate-500 font-mono">
                {(() => {
                  let totalCount = 0;
                  if (reportType === 'shipment_status' || reportType === 'otp_deliveries') totalCount = filteredShipments.length;
                  else if (reportType === 'driver_utilization') totalCount = filteredDrivers.length;
                  else if (reportType === 'vehicle_utilization') totalCount = filteredVehicles.length;
                  else if (reportType === 'complaint_report' || reportType === 'ticket_history') totalCount = filteredTickets.length;
                  else if (reportType === 'credit_consumption') totalCount = creditSubTab === 'purchases' ? filteredPurchases.length : filteredCreditLogs.length;
                  else if (reportType === 'date_status') totalCount = groupedShipmentsByDate.length;

                  const start = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
                  const end = Math.min(currentPage * pageSize, totalCount);
                  return `Showing ${start}-${end} of ${totalCount}`;
                })()}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg font-semibold text-slate-700 cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2 font-mono font-bold text-slate-700">Page {currentPage}</span>
              <button
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
