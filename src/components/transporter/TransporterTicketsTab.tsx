import React, { useState, useEffect } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { DiscrepancyTicket, TicketAttachment, TicketTimelineItem } from '../../types';
import { 
  TICKET_CATEGORIES, 
  TICKET_PRIORITIES, 
  TICKET_STATUSES, 
  TICKET_UPLOAD_CONFIG, 
  TICKET_VALIDATION_RULES,
  TicketCategory,
  TicketPriority,
  TicketStatus
} from '../../constants/ticketConstants';
import { 
  AlertTriangle, 
  Plus, 
  Search, 
  RotateCcw, 
  X, 
  CheckCircle2, 
  ShieldCheck, 
  FileText, 
  Upload, 
  MessageSquare, 
  ArrowUpRight,
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Trash2,
  Paperclip,
  Clock,
  Check,
  Calendar,
  AlertCircle,
  FileCheck,
  Eye,
  Layers
} from 'lucide-react';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const TransporterTicketsTab: React.FC = () => {
  const { 
    discrepancyTickets, 
    transporters, 
    activeTransporterId, 
    shipments, 
    raiseTicket, 
    updateTicketStatus, 
    addTicketRemark, 
    uploadTicketEvidence,
    ticketFilterLr,
    setTicketFilterLr
  } = useLogistics();

  // Loading skeleton state simulation
  const [isLoading, setIsLoading] = useState(false);

  // Modals & Drawer state
  const [showRaiseModal, setShowRaiseModal] = useState(false);
  const [selectedTicketForDrawer, setSelectedTicketForDrawer] = useState<DiscrepancyTicket | null>(null);
  const [selectedTicketForResolve, setSelectedTicketForResolve] = useState<DiscrepancyTicket | null>(null);
  const [selectedTicketForEscalate, setSelectedTicketForEscalate] = useState<DiscrepancyTicket | null>(null);
  const [selectedTicketForRemark, setSelectedTicketForRemark] = useState<DiscrepancyTicket | null>(null);

  // ConfirmDialog states
  const [resolveConfirmOpen, setResolveConfirmOpen] = useState(false);
  const [escalateConfirmOpen, setEscalateConfirmOpen] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState(ticketFilterLr || '');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Sorting
  const [sortField, setSortField] = useState<'ticketNumber' | 'createdAt' | 'priority' | 'status'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Raise Ticket Form state & validation
  const [lrNumber, setLrNumber] = useState('');
  const [category, setCategory] = useState<TicketCategory>(TICKET_CATEGORIES[0]);
  const [priority, setPriority] = useState<TicketPriority>('High');
  const [remarks, setRemarks] = useState('');
  const [stagedFiles, setStagedFiles] = useState<TicketAttachment[]>([]);

  // Action forms state & validation
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [newRemarkText, setNewRemarkText] = useState('');
  const [drawerStagedFiles, setDrawerStagedFiles] = useState<TicketAttachment[]>([]);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const isSuspended = activeTransporter.status === 'Suspended';

  const transTickets = (discrepancyTickets || []).filter(t => t.transporterId === activeTransporter.id);
  const transShipments = shipments.filter(s => s.transporterId === activeTransporter.id);

  useEffect(() => {
    if (showRaiseModal) {
      setLrNumber('');
      setRemarks('');
    }
  }, [showRaiseModal]);

  // Sync ticketFilterLr if navigated from shipment badge
  useEffect(() => {
    if (ticketFilterLr) {
      setSearchTerm(ticketFilterLr);
    }
  }, [ticketFilterLr]);

  // Keep selectedTicketForDrawer in sync with live context updates
  useEffect(() => {
    if (selectedTicketForDrawer) {
      const updated = transTickets.find(t => t.id === selectedTicketForDrawer.id);
      if (updated) {
        setSelectedTicketForDrawer(updated);
      }
    }
  }, [discrepancyTickets]);

  // Summary counts
  const totalCount = transTickets.length;
  const openCount = transTickets.filter(t => t.status === 'Open').length;
  const investigationCount = transTickets.filter(t => t.status === 'In Investigation').length;
  const escalatedCount = transTickets.filter(t => t.status === 'Escalated to Company').length;
  const resolvedCount = transTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;

  // Active filter check for Reset button
  const isFilterActive = 
    searchTerm !== '' || 
    statusFilter !== 'All' || 
    categoryFilter !== 'All' || 
    priorityFilter !== 'All' || 
    dateFrom !== '' || 
    dateTo !== '' || 
    ticketFilterLr !== null;

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setCategoryFilter('All');
    setPriorityFilter('All');
    setDateFrom('');
    setDateTo('');
    setTicketFilterLr(null);
    setCurrentPage(1);
  };

  // Filter logic
  const filteredTickets = transTickets.filter(t => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = searchTerm === '' || 
      t.ticketNumber.toLowerCase().includes(term) || 
      t.lrNumber.toLowerCase().includes(term) ||
      t.category.toLowerCase().includes(term);

    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchesCategory = categoryFilter === 'All' || t.category === categoryFilter;
    const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;

    let matchesDate = true;
    if (dateFrom && t.createdAt < dateFrom) matchesDate = false;
    if (dateTo && t.createdAt > dateTo) matchesDate = false;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority && matchesDate;
  });

  // Priority weight for sorting
  const priorityWeight: Record<TicketPriority, number> = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1
  };

  // Sorting logic
  const sortedTickets = [...filteredTickets].sort((a, b) => {
    let comparison = 0;
    if (sortField === 'ticketNumber') {
      comparison = a.ticketNumber.localeCompare(b.ticketNumber);
    } else if (sortField === 'createdAt') {
      comparison = a.createdAt.localeCompare(b.createdAt);
    } else if (sortField === 'priority') {
      comparison = priorityWeight[a.priority] - priorityWeight[b.priority];
    } else if (sortField === 'status') {
      comparison = a.status.localeCompare(b.status);
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const toggleSort = (field: 'ticketNumber' | 'createdAt' | 'priority' | 'status') => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const totalPages = Math.ceil(sortedTickets.length / rowsPerPage) || 1;
  const paginatedTickets = sortedTickets.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  // File Upload Helper: reading File objects to TicketAttachment
  const processUploadedFiles = (files: FileList | null, currentCount: number): Promise<TicketAttachment[]> => {
    if (!files || files.length === 0) return Promise.resolve([]);

    const newAttachments: TicketAttachment[] = [];
    const maxFiles = TICKET_UPLOAD_CONFIG.MAX_FILES;
    const maxBytes = TICKET_UPLOAD_CONFIG.MAX_FILE_SIZE_BYTES;
    const allowed = TICKET_UPLOAD_CONFIG.ALLOWED_EXTENSIONS;

    if (currentCount + files.length > maxFiles) {
      showToast(`Maximum ${maxFiles} attachments allowed per ticket.`);
      return Promise.resolve([]);
    }

    const readers: Promise<TicketAttachment>[] = [];

    Array.from(files).forEach(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!(allowed as readonly string[]).includes(ext)) {
        showToast(`Invalid file type: ${file.name}. Only JPG, PNG, and PDF allowed.`);
        return;
      }

      if (file.size > maxBytes) {
        showToast(`File ${file.name} exceeds maximum 5 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
        return;
      }

      const p = new Promise<TicketAttachment>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            id: 'att-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
            name: file.name,
            type: file.type || (ext === 'pdf' ? 'application/pdf' : 'image/jpeg'),
            size: file.size,
            url: reader.result as string,
          });
        };
        reader.readAsDataURL(file);
      });
      readers.push(p);
    });

    return Promise.all(readers);
  };

  const handleRaiseFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    const processed = await processUploadedFiles(files, stagedFiles.length);
    if (processed.length > 0) {
      setStagedFiles(prev => [...prev, ...processed]);
    }
    e.target.value = '';
  };

  const removeStagedFile = (index: number) => {
    setStagedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDrawerFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedTicketForDrawer) return;
    const files = e.target.files;
    const existingCount = (selectedTicketForDrawer.attachments || []).length;
    const processed = await processUploadedFiles(files, existingCount + drawerStagedFiles.length);
    if (processed.length > 0) {
      setDrawerStagedFiles(prev => [...prev, ...processed]);
    }
    e.target.value = '';
  };

  const removeDrawerStagedFile = (index: number) => {
    setDrawerStagedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Submit Handlers
  const handleRaiseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) return;

    const errors: { [key: string]: string } = {};
    if (!lrNumber) {
      errors.lrNumber = 'Please choose an LR number from your assigned shipments.';
    }
    if (!remarks || remarks.trim().length < TICKET_VALIDATION_RULES.DESCRIPTION_MIN_CHARS) {
      errors.remarks = `Description must be at least ${TICKET_VALIDATION_RULES.DESCRIPTION_MIN_CHARS} characters (currently ${remarks.trim().length}).`;
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const targetShipment = shipments.find(s => s.lrNumber === lrNumber);

    raiseTicket({
      lrNumber,
      category,
      remarks: remarks.trim(),
      photoUrl: stagedFiles[0]?.url || 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=400&q=80',
      attachments: stagedFiles.length > 0 ? stagedFiles : ['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=400&q=80'],
      priority,
      companyId: targetShipment?.companyId || activeTransporter.companyId,
      companyName: targetShipment?.companyName || activeTransporter.companyName,
      transporterId: activeTransporter.id,
      transporterName: activeTransporter.name,
      raisedBy: activeTransporter.name,
    });

    showToast('Discrepancy ticket successfully raised.');
    setShowRaiseModal(false);
    setLrNumber('');
    setRemarks('');
    setStagedFiles([]);
    setFormErrors({});
  };

  // Investigate handler
  const handleStartInvestigation = (ticket: DiscrepancyTicket) => {
    if (isSuspended) return;
    if (ticket.status === 'In Investigation') return;
    updateTicketStatus(ticket.id, 'In Investigation', undefined, undefined, activeTransporter.name, 'transporter_partner');
    showToast(`Ticket #${ticket.ticketNumber} marked In Investigation.`);
  };

  // Open Resolve Modal
  const handleOpenResolve = (ticket: DiscrepancyTicket) => {
    if (isSuspended) return;
    if (ticket.status === 'Escalated to Company') return;
    setSelectedTicketForResolve(ticket);
    setResolutionNotes('');
    setFormErrors({});
  };

  // Pre-confirm check for resolve
  const handleResolveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNotes || resolutionNotes.trim().length < TICKET_VALIDATION_RULES.RESOLUTION_NOTES_MIN_CHARS) {
      setFormErrors({ resolutionNotes: `Resolution notes must be at least ${TICKET_VALIDATION_RULES.RESOLUTION_NOTES_MIN_CHARS} characters.` });
      return;
    }
    setResolveConfirmOpen(true);
  };

  const executeResolve = () => {
    if (!selectedTicketForResolve) return;
    updateTicketStatus(selectedTicketForResolve.id, 'Resolved', resolutionNotes.trim(), undefined, activeTransporter.name, 'transporter_partner');
    showToast(`Ticket #${selectedTicketForResolve.ticketNumber} resolved.`);
    setResolveConfirmOpen(false);
    setSelectedTicketForResolve(null);
    setResolutionNotes('');
  };

  // Open Escalate Modal
  const handleOpenEscalate = (ticket: DiscrepancyTicket) => {
    if (isSuspended) return;
    if (ticket.status === 'Escalated to Company') return;
    setSelectedTicketForEscalate(ticket);
    setEscalationReason('');
    setFormErrors({});
  };

  // Pre-confirm check for escalate
  const handleEscalateClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalationReason || escalationReason.trim().length < TICKET_VALIDATION_RULES.ESCALATION_REASON_MIN_CHARS) {
      setFormErrors({ escalationReason: `Escalation reason must be at least ${TICKET_VALIDATION_RULES.ESCALATION_REASON_MIN_CHARS} characters.` });
      return;
    }
    setEscalateConfirmOpen(true);
  };

  const executeEscalate = () => {
    if (!selectedTicketForEscalate) return;
    updateTicketStatus(selectedTicketForEscalate.id, 'Escalated to Company', undefined, escalationReason.trim(), activeTransporter.name, 'transporter_partner');
    showToast(`Ticket #${selectedTicketForEscalate.ticketNumber} escalated to Company.`);
    setEscalateConfirmOpen(false);
    setSelectedTicketForEscalate(null);
    setEscalationReason('');
  };

  // Remark handler
  const handleAddRemarkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketForRemark) return;
    if (!newRemarkText.trim()) {
      setFormErrors({ remark: 'Remark cannot be empty.' });
      return;
    }
    if (newRemarkText.trim().length > TICKET_VALIDATION_RULES.REMARK_MAX_CHARS) {
      setFormErrors({ remark: `Remark cannot exceed ${TICKET_VALIDATION_RULES.REMARK_MAX_CHARS} characters.` });
      return;
    }

    addTicketRemark(selectedTicketForRemark.id, newRemarkText.trim(), activeTransporter.name, 'transporter_partner');
    showToast('Investigation remark added successfully.');
    setSelectedTicketForRemark(null);
    setNewRemarkText('');
    setFormErrors({});
  };

  // Evidence upload inside Drawer
  const handleSaveDrawerEvidence = () => {
    if (!selectedTicketForDrawer || drawerStagedFiles.length === 0) return;
    uploadTicketEvidence(selectedTicketForDrawer.id, drawerStagedFiles);
    showToast(`${drawerStagedFiles.length} file(s) uploaded successfully.`);
    setDrawerStagedFiles([]);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border border-slate-700 animate-bounce">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Complaint & Discrepancy Tickets</h1>
            {isSuspended && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                Account Suspended
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage damaged cargo, missing items, dispute investigations, and company escalations.
          </p>
        </div>

        <button
          onClick={() => {
            if (isSuspended) return;
            setShowRaiseModal(true);
            setFormErrors({});
          }}
          disabled={isSuspended}
          title={isSuspended ? 'Account suspended' : 'Raise New Discrepancy Ticket'}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Raise New Ticket
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Tickets</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{totalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">Open</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{openCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">In Investigation</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{investigationCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-purple-600 uppercase tracking-wider">Escalated</p>
          <p className="text-2xl font-extrabold text-purple-600 mt-1 tabular-nums">{escalatedCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">Resolved</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{resolvedCount}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search Ticket, LR No, Cargo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Status: All</option>
              {TICKET_STATUSES.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Category: All</option>
              {TICKET_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">Priority: All</option>
              {TICKET_PRIORITIES.map(pr => (
                <option key={pr} value={pr}>{pr}</option>
              ))}
            </select>

            {/* Date Range: From - To */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-transparent text-slate-700 text-xs focus:outline-none"
                title="Date From"
              />
              <span className="text-slate-400">-</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-transparent text-slate-700 text-xs focus:outline-none"
                title="Date To"
              />
            </div>

            {/* Reset Button - Visible ONLY when filter/search active */}
            {isFilterActive && (
              <button
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                title="Reset all search filters"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* LR Active Filter Banner */}
        {ticketFilterLr && (
          <div className="flex items-center justify-between bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl text-xs text-indigo-800">
            <span className="flex items-center gap-1.5 font-medium">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Showing tickets linked to LR: <strong className="font-mono font-bold">{ticketFilterLr}</strong>
            </span>
            <button
              onClick={() => { setTicketFilterLr(null); setSearchTerm(''); }}
              className="text-indigo-600 hover:text-indigo-900 font-bold ml-2 cursor-pointer flex items-center gap-0.5"
            >
              Clear LR Filter ✕
            </button>
          </div>
        )}
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th onClick={() => toggleSort('ticketNumber')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    Ticket No.
                    {sortField === 'ticketNumber' ? (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3 text-indigo-600" /> : <ChevronDown className="w-3 h-3 text-indigo-600" />) : <ArrowUpDown className="w-3 h-3 text-slate-400" />}
                  </div>
                </th>
                <th className="px-6 py-3.5 whitespace-nowrap">LR No.</th>
                <th className="px-6 py-3.5 whitespace-nowrap">Category</th>
                <th onClick={() => toggleSort('priority')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    Priority
                    {sortField === 'priority' ? (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3 text-indigo-600" /> : <ChevronDown className="w-3 h-3 text-indigo-600" />) : <ArrowUpDown className="w-3 h-3 text-slate-400" />}
                  </div>
                </th>
                <th className="px-6 py-3.5 whitespace-nowrap">Raised By</th>
                <th onClick={() => toggleSort('createdAt')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    Date
                    {sortField === 'createdAt' ? (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3 text-indigo-600" /> : <ChevronDown className="w-3 h-3 text-indigo-600" />) : <ArrowUpDown className="w-3 h-3 text-slate-400" />}
                  </div>
                </th>
                <th onClick={() => toggleSort('status')} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    Status
                    {sortField === 'status' ? (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3 text-indigo-600" /> : <ChevronDown className="w-3 h-3 text-indigo-600" />) : <ArrowUpDown className="w-3 h-3 text-slate-400" />}
                  </div>
                </th>
                <th className="px-6 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedTickets.length > 0 ? (
                paginatedTickets.map(ticket => {
                  const isEscalated = ticket.status === 'Escalated to Company';
                  const isResolved = ticket.status === 'Resolved' || ticket.status === 'Closed';
                  const isOpen = ticket.status === 'Open';
                  const isInvestigation = ticket.status === 'In Investigation';

                  // Strict status rules tooltips
                  const investigateTooltip = isSuspended 
                    ? 'Account suspended' 
                    : isEscalated 
                    ? 'Escalated, awaiting Logistics Company' 
                    : isInvestigation 
                    ? 'Already in investigation' 
                    : isResolved 
                    ? 'Ticket is resolved and closed' 
                    : 'Start active investigation';

                  const resolveTooltip = isSuspended 
                    ? 'Account suspended' 
                    : isEscalated 
                    ? 'Escalated, awaiting Logistics Company' 
                    : isResolved 
                    ? 'Ticket is resolved and closed' 
                    : 'Resolve and settle this discrepancy';

                  const escalateTooltip = isSuspended 
                    ? 'Account suspended' 
                    : isEscalated 
                    ? 'Escalated, awaiting Logistics Company' 
                    : isResolved 
                    ? 'Ticket is resolved and closed' 
                    : 'Escalate dispute to Logistics Company';

                  const remarkTooltip = isSuspended 
                    ? 'Account suspended' 
                    : isResolved 
                    ? 'Ticket is closed (read-only)' 
                    : 'Add investigation remark';

                  return (
                    <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-indigo-700 whitespace-nowrap">
                        {ticket.ticketNumber}
                        {ticket.attachments && ticket.attachments.length > 0 && (
                          <span className="ml-1.5 inline-flex items-center text-slate-400" title={`${ticket.attachments.length} attachment(s)`}>
                            <Paperclip className="w-3 h-3" />
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-900 whitespace-nowrap">{ticket.lrNumber}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800 whitespace-nowrap">{ticket.category}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          ticket.priority === 'Critical' ? 'bg-rose-100 text-rose-800' :
                          ticket.priority === 'High' ? 'bg-amber-100 text-amber-800' : 
                          ticket.priority === 'Medium' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-700 whitespace-nowrap">{ticket.raisedBy || activeTransporter.name}</td>
                      <td className="px-6 py-4 font-mono text-slate-500 whitespace-nowrap">{ticket.createdAt}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold text-[11px] whitespace-nowrap ${
                          isResolved ? 'bg-emerald-50 text-emerald-700' :
                          isEscalated ? 'bg-purple-100 text-purple-800 font-bold border border-purple-200' :
                          isInvestigation ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isResolved ? 'bg-emerald-500' :
                            isEscalated ? 'bg-purple-600' :
                            isInvestigation ? 'bg-blue-500' : 'bg-amber-500'
                          }`} />
                          {ticket.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                        {/* 1. View / Details - Always allowed */}
                        <button
                          type="button"
                          onClick={() => setSelectedTicketForDrawer(ticket)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                          title="View Ticket Details, Evidence & Timeline"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>

                        {/* 2. Investigate (Open only) */}
                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => handleStartInvestigation(ticket)}
                            disabled={isSuspended || isEscalated || isInvestigation}
                            className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs text-xs"
                            title={investigateTooltip}
                          >
                            Investigate
                          </button>
                        )}

                        {/* 3. + Remark */}
                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isSuspended) return;
                              setSelectedTicketForRemark(ticket);
                              setNewRemarkText('');
                              setFormErrors({});
                            }}
                            disabled={isSuspended}
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors text-xs"
                            title={remarkTooltip}
                          >
                            + Remark
                          </button>
                        )}

                        {/* 4. Resolve */}
                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => handleOpenResolve(ticket)}
                            disabled={isSuspended || isEscalated}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs text-xs"
                            title={resolveTooltip}
                          >
                            Resolve
                          </button>
                        )}

                        {/* 5. Escalate */}
                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => handleOpenEscalate(ticket)}
                            disabled={isSuspended || isEscalated}
                            className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs text-xs"
                            title={escalateTooltip}
                          >
                            Escalate
                          </button>
                        )}

                        {/* Resolved indicator */}
                        {isResolved && (
                          <span className="text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Closed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    {transTickets.length === 0 ? (
                      <div className="space-y-3 max-w-sm mx-auto">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-800">No Discrepancy Tickets Yet</h3>
                          <p className="text-xs text-slate-400 mt-1">
                            All your dispatches are running without active cargo claims or disputes.
                          </p>
                        </div>
                        <button
                          onClick={() => setShowRaiseModal(true)}
                          disabled={isSuspended}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          Raise First Ticket
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-slate-400 font-medium">No discrepancy tickets match your filter criteria.</p>
                        <button
                          onClick={handleResetFilters}
                          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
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
            <span className="text-slate-500 ml-2">
              Showing {sortedTickets.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}-
              {Math.min(currentPage * rowsPerPage, sortedTickets.length)} of {sortedTickets.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Raise Ticket Modal */}
      {showRaiseModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-fade-in text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Raise Discrepancy Ticket</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Report damaged goods, quantity shortage, or delivery disputes.</p>
              </div>
              <button onClick={() => setShowRaiseModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRaiseSubmit} className="space-y-4">
              {/* Select LR */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select LR Number *</label>
                <select
                  required
                  value={lrNumber}
                  onChange={(e) => { setLrNumber(e.target.value); setFormErrors(prev => ({ ...prev, lrNumber: '' })); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none"
                >
                  <option value="">-- Choose Assigned Shipment LR --</option>
                  {transShipments.map(s => (
                    <option key={s.id} value={s.lrNumber}>
                      {s.lrNumber} ({s.origin} → {s.destination} | {s.cargoType} - {s.weightMt} MT)
                    </option>
                  ))}
                </select>
                {formErrors.lrNumber && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">{formErrors.lrNumber}</p>
                )}
              </div>

              {/* Category & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Discrepancy Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TicketCategory)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none font-semibold"
                  >
                    {TICKET_CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dispute Priority *</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none font-semibold"
                  >
                    {TICKET_PRIORITIES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description & Remarks */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Description & Damage Details (Min {TICKET_VALIDATION_RULES.DESCRIPTION_MIN_CHARS} chars) *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detail exact package damage, box numbers, condition of seal, or water leakage details..."
                  value={remarks}
                  onChange={(e) => { setRemarks(e.target.value); setFormErrors(prev => ({ ...prev, remarks: '' })); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                ></textarea>
                <div className="flex justify-between items-center mt-1">
                  {formErrors.remarks ? (
                    <p className="text-[11px] text-rose-600 font-semibold">{formErrors.remarks}</p>
                  ) : <span />}
                  <span className={`text-[10px] ${remarks.trim().length < TICKET_VALIDATION_RULES.DESCRIPTION_MIN_CHARS ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                    {remarks.trim().length} / {TICKET_VALIDATION_RULES.DESCRIPTION_MIN_CHARS} min
                  </span>
                </div>
              </div>

              {/* Real File Upload (JPG, PNG, PDF max 5 MB each, up to 5 files) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-700">
                    Evidence Documents & Photos ({stagedFiles.length}/{TICKET_UPLOAD_CONFIG.MAX_FILES})
                  </label>
                  <span className="text-[10px] text-slate-400">JPG, PNG, PDF up to 5 MB each</span>
                </div>

                {stagedFiles.length < TICKET_UPLOAD_CONFIG.MAX_FILES && (
                  <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl bg-slate-50/80 cursor-pointer transition-colors group">
                    <Upload className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                    <span className="text-xs font-semibold text-slate-600 group-hover:text-indigo-600">
                      Choose files to attach evidence
                    </span>
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={handleRaiseFilesChange}
                      className="hidden"
                    />
                  </label>
                )}

                {/* Staged Files Preview */}
                {stagedFiles.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {stagedFiles.map((file, idx) => {
                      const isPdf = file.type.includes('pdf') || file.name.endsWith('.pdf');
                      return (
                        <div key={file.id || idx} className="relative p-2 bg-slate-100 rounded-xl border border-slate-200 flex items-center gap-2 group">
                          {isPdf ? (
                            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                          ) : (
                            <img src={file.url} alt={file.name} className="w-10 h-10 object-cover rounded-lg border border-slate-200 shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-slate-800 text-[11px] truncate">{file.name}</p>
                            <p className="text-[10px] text-slate-400">{(file.size / 1024).toFixed(0)} KB</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeStagedFile(idx)}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-white cursor-pointer"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowRaiseModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  Submit Discrepancy Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Details Drawer */}
      {selectedTicketForDrawer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto text-xs animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Discrepancy Details: #{selectedTicketForDrawer.ticketNumber}
                </h3>
                <p className="text-xs text-indigo-700 font-mono font-bold mt-0.5">
                  LR: {selectedTicketForDrawer.lrNumber} • Client: {selectedTicketForDrawer.companyName}
                </p>
              </div>
              <button onClick={() => setSelectedTicketForDrawer(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status & Details Banner */}
            <div className="bg-slate-50 p-4 rounded-2xl space-y-3 border border-slate-100">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block text-[11px]">Category & Priority</span>
                  <strong className="text-slate-900 font-semibold">{selectedTicketForDrawer.category} ({selectedTicketForDrawer.priority})</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Status</span>
                  <strong className={`font-bold ${
                    selectedTicketForDrawer.status === 'Resolved' || selectedTicketForDrawer.status === 'Closed' ? 'text-emerald-700' :
                    selectedTicketForDrawer.status === 'Escalated to Company' ? 'text-purple-700' : 'text-indigo-700'
                  }`}>
                    {selectedTicketForDrawer.status}
                  </strong>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Initial Reported Issue</span>
                <p className="text-slate-800 font-medium mt-0.5 leading-relaxed">{selectedTicketForDrawer.remarks}</p>
              </div>

              {/* Resolution Info */}
              {selectedTicketForDrawer.resolutionNotes && (
                <div className="pt-2 border-t border-emerald-200 bg-emerald-50/70 p-3 rounded-xl space-y-1">
                  <span className="text-emerald-900 font-bold block text-xs">✓ Resolution Summary & Settlement:</span>
                  <p className="text-emerald-800 leading-relaxed">{selectedTicketForDrawer.resolutionNotes}</p>
                  <p className="text-[10px] text-emerald-600 mt-1">
                    Resolved by {selectedTicketForDrawer.resolvedBy || 'Company Manager'} on {selectedTicketForDrawer.resolvedAt || 'N/A'}
                  </p>
                </div>
              )}

              {/* Escalation Info */}
              {selectedTicketForDrawer.escalationReason && (
                <div className="pt-2 border-t border-purple-200 bg-purple-50/70 p-3 rounded-xl space-y-1">
                  <span className="text-purple-900 font-bold block text-xs">⚠️ Company Escalation Reason:</span>
                  <p className="text-purple-800 leading-relaxed">{selectedTicketForDrawer.escalationReason}</p>
                  {selectedTicketForDrawer.escalatedAt && (
                    <p className="text-[10px] text-purple-600 mt-1">Escalated on: {selectedTicketForDrawer.escalatedAt}</p>
                  )}
                </div>
              )}
            </div>

            {/* Evidence Attachments & File Upload */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 block text-xs">Evidence Attachments & Photos</span>
                <span className="text-[10px] text-slate-400">
                  {selectedTicketForDrawer.attachments?.length || 0} of {TICKET_UPLOAD_CONFIG.MAX_FILES} attached
                </span>
              </div>

              {/* Existing Attachments */}
              {selectedTicketForDrawer.attachments && selectedTicketForDrawer.attachments.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {selectedTicketForDrawer.attachments.map((att, i) => {
                    const isObj = typeof att === 'object' && att !== null;
                    const name = isObj ? (att as TicketAttachment).name : `Attachment ${i + 1}`;
                    const url = isObj ? (att as TicketAttachment).url : (att as string);
                    const isPdf = isObj ? (att as TicketAttachment).type?.includes('pdf') || name.endsWith('.pdf') : (att as string).includes('.pdf');

                    return (
                      <div key={i} className="p-2 border border-slate-200 rounded-xl bg-slate-50 flex items-center gap-2">
                        {isPdf ? (
                          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                        ) : (
                          <img src={url} alt={name} className="w-10 h-10 object-cover rounded-lg border border-slate-200 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-800 truncate text-[11px]">{name}</p>
                          <a href={url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-indigo-600 hover:underline">
                            View File
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-slate-400 italic text-xs">No evidence attachments yet.</p>
              )}

              {/* Upload Evidence In Drawer - Allowed for Open, In Investigation, and Escalated */}
              {selectedTicketForDrawer.status !== 'Resolved' && selectedTicketForDrawer.status !== 'Closed' && !isSuspended && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <span className="font-bold text-slate-700 block text-[11px]">Upload Additional Evidence File (JPG, PNG, PDF up to 5 MB)</span>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl bg-slate-50 cursor-pointer transition-colors text-xs text-slate-600 font-semibold group">
                      <Upload className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
                      <span>Select Evidence File</span>
                      <input
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={handleDrawerFilesChange}
                        className="hidden"
                      />
                    </label>
                    {drawerStagedFiles.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSaveDrawerEvidence}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-xs shadow-xs cursor-pointer"
                      >
                        Save ({drawerStagedFiles.length})
                      </button>
                    )}
                  </div>

                  {/* Drawer Staged Files Preview */}
                  {drawerStagedFiles.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {drawerStagedFiles.map((file, idx) => (
                        <div key={idx} className="p-2 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                          <span className="truncate font-semibold text-slate-800 text-[11px]">{file.name}</span>
                          <button onClick={() => removeDrawerStagedFile(idx)} className="text-slate-400 hover:text-rose-600 p-1">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Remarks & Audit Timeline - Newest First */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <span className="font-bold text-slate-900 block text-xs">Investigation & Remarks Timeline (Newest First)</span>
              <div className="space-y-3 pl-4 border-l-2 border-indigo-200">
                {(selectedTicketForDrawer.timeline || []).map((tl, idx) => (
                  <div key={tl.id || idx} className="relative pl-4">
                    <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-indigo-600 border-2 border-white"></span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-[11px]">{tl.action}</span>
                      <span className="text-[10px] text-slate-400">• {tl.timestamp}</span>
                    </div>
                    <p className="text-slate-700 text-xs mt-0.5 leading-relaxed">{tl.text}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">By {tl.updatedBy} ({tl.role.replace('_', ' ')})</p>
                  </div>
                ))}
                {(!selectedTicketForDrawer.timeline || selectedTicketForDrawer.timeline.length === 0) && (
                  <p className="text-slate-400 italic">No timeline entries recorded yet.</p>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedTicketForDrawer(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {selectedTicketForResolve && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Resolve Ticket #{selectedTicketForResolve.ticketNumber}</h3>
              <button onClick={() => setSelectedTicketForResolve(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResolveClick} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Resolution Notes (Min {TICKET_VALIDATION_RULES.RESOLUTION_NOTES_MIN_CHARS} chars) *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Detail settlement decision, compensation, or dispute closure explanation..."
                  value={resolutionNotes}
                  onChange={(e) => { setResolutionNotes(e.target.value); setFormErrors({}); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                ></textarea>
                <div className="flex justify-between items-center mt-1">
                  {formErrors.resolutionNotes ? (
                    <p className="text-[11px] text-rose-600 font-semibold">{formErrors.resolutionNotes}</p>
                  ) : <span />}
                  <span className={`text-[10px] ${resolutionNotes.trim().length < TICKET_VALIDATION_RULES.RESOLUTION_NOTES_MIN_CHARS ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                    {resolutionNotes.trim().length} / {TICKET_VALIDATION_RULES.RESOLUTION_NOTES_MIN_CHARS} min
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicketForResolve(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  Confirm Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Escalate Modal */}
      {selectedTicketForEscalate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Escalate Dispute to Logistics Company</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Ticket #{selectedTicketForEscalate.ticketNumber} • LR #{selectedTicketForEscalate.lrNumber}</p>
              </div>
              <button onClick={() => setSelectedTicketForEscalate(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEscalateClick} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Escalation Reason (Min {TICKET_VALIDATION_RULES.ESCALATION_REASON_MIN_CHARS} chars) *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Explain why this dispute cannot be resolved directly and requires client management intervention..."
                  value={escalationReason}
                  onChange={(e) => { setEscalationReason(e.target.value); setFormErrors({}); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                ></textarea>
                <div className="flex justify-between items-center mt-1">
                  {formErrors.escalationReason ? (
                    <p className="text-[11px] text-rose-600 font-semibold">{formErrors.escalationReason}</p>
                  ) : <span />}
                  <span className={`text-[10px] ${escalationReason.trim().length < TICKET_VALIDATION_RULES.ESCALATION_REASON_MIN_CHARS ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                    {escalationReason.trim().length} / {TICKET_VALIDATION_RULES.ESCALATION_REASON_MIN_CHARS} min
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicketForEscalate(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  Escalate to Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Remark Modal */}
      {selectedTicketForRemark && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Add Remark: #{selectedTicketForRemark.ticketNumber}</h3>
              <button onClick={() => setSelectedTicketForRemark(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddRemarkSubmit} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Investigation Remark (Max {TICKET_VALIDATION_RULES.REMARK_MAX_CHARS} chars) *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter investigation update, driver statement, or findings..."
                  value={newRemarkText}
                  onChange={(e) => { setNewRemarkText(e.target.value); setFormErrors({}); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                ></textarea>
                <div className="flex justify-between items-center mt-1">
                  {formErrors.remark ? (
                    <p className="text-[11px] text-rose-600 font-semibold">{formErrors.remark}</p>
                  ) : <span />}
                  <span className={`text-[10px] ${newRemarkText.length > TICKET_VALIDATION_RULES.REMARK_MAX_CHARS ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                    {newRemarkText.length} / {TICKET_VALIDATION_RULES.REMARK_MAX_CHARS}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicketForRemark(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  Post Remark
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ConfirmDialog for Resolve */}
      <ConfirmDialog
        isOpen={resolveConfirmOpen}
        title="Confirm Ticket Resolution"
        message={`Are you sure you want to resolve ticket #${selectedTicketForResolve?.ticketNumber}? This will mark the discrepancy as closed.`}
        confirmText="Yes, Resolve Ticket"
        cancelText="Review Notes"
        variant="primary"
        onConfirm={executeResolve}
        onCancel={() => setResolveConfirmOpen(false)}
      />

      {/* ConfirmDialog for Escalate */}
      <ConfirmDialog
        isOpen={escalateConfirmOpen}
        title="Confirm Escalation to Company"
        message={`Are you sure you want to escalate ticket #${selectedTicketForEscalate?.ticketNumber} to the Logistics Company? This locks resolution on your end until company review.`}
        confirmText="Yes, Escalate Dispute"
        cancelText="Cancel"
        variant="danger"
        onConfirm={executeEscalate}
        onCancel={() => setEscalateConfirmOpen(false)}
      />
    </div>
  );
};
