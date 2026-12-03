import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { DiscrepancyTicket, TicketAttachment } from '../../types';
import { 
  AlertTriangle, 
  Search, 
  RotateCcw, 
  X, 
  CheckCircle2, 
  ShieldCheck, 
  FileText, 
  MessageSquare, 
  ArrowUpRight,
  Clock,
  Check,
  Building2,
  Calendar,
  Layers,
  FileCheck
} from 'lucide-react';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const DiscrepancyTicketsTab: React.FC = () => {
  const { 
    discrepancyTickets, 
    companies, 
    activeTenantId, 
    updateTicketStatus, 
    addTicketRemark 
  } = useLogistics();

  const activeCompany = companies.find(c => c.id === activeTenantId) || companies[0];

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Drawer & Modals state
  const [selectedTicketForDrawer, setSelectedTicketForDrawer] = useState<DiscrepancyTicket | null>(null);
  const [selectedTicketForResolve, setSelectedTicketForResolve] = useState<DiscrepancyTicket | null>(null);
  const [selectedTicketForRemark, setSelectedTicketForRemark] = useState<DiscrepancyTicket | null>(null);

  // Form states & Validation
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [newRemarkText, setNewRemarkText] = useState('');
  const [resolveConfirmOpen, setResolveConfirmOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filter tickets belonging to this company
  const companyTickets = (discrepancyTickets || []).filter(
    t => t.companyId === activeCompany.id || t.companyName === activeCompany.name
  );

  const escalatedCount = companyTickets.filter(t => t.status === 'Escalated to Company').length;
  const investigationCount = companyTickets.filter(t => t.status === 'In Investigation').length;
  const openCount = companyTickets.filter(t => t.status === 'Open').length;
  const resolvedCount = companyTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;

  const isFilterActive = searchTerm !== '' || statusFilter !== 'All';

  const filteredTickets = companyTickets.filter(t => {
    const matchesSearch = searchTerm === '' || 
      t.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase()) || 
      t.lrNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.transporterName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredTickets.length / rowsPerPage) || 1;
  const paginatedTickets = filteredTickets.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  // Validation handlers
  const handleOpenResolve = (ticket: DiscrepancyTicket) => {
    setSelectedTicketForResolve(ticket);
    setResolutionNotes('Verified with warehouse supervisor and settled claim with consignee.');
    setFormErrors({});
  };

  const handleConfirmResolveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNotes || resolutionNotes.trim().length < 10) {
      setFormErrors({ resolutionNotes: 'Resolution notes must be at least 10 characters.' });
      return;
    }
    setResolveConfirmOpen(true);
  };

  const executeResolve = () => {
    if (!selectedTicketForResolve) return;
    updateTicketStatus(
      selectedTicketForResolve.id, 
      'Resolved', 
      resolutionNotes.trim(), 
      undefined, 
      `${activeCompany.name} (Company Manager)`, 
      'company_manager'
    );
    showToast(`Ticket ${selectedTicketForResolve.ticketNumber} marked as Resolved.`);
    setResolveConfirmOpen(false);
    setSelectedTicketForResolve(null);
    setResolutionNotes('');
  };

  const handleAddRemarkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketForRemark) return;
    if (!newRemarkText.trim()) {
      setFormErrors({ remark: 'Remark cannot be empty.' });
      return;
    }
    if (newRemarkText.trim().length > 500) {
      setFormErrors({ remark: 'Remark cannot exceed 500 characters.' });
      return;
    }

    addTicketRemark(
      selectedTicketForRemark.id, 
      newRemarkText.trim(), 
      `${activeCompany.name} (Company Manager)`, 
      'company_manager'
    );
    showToast('Investigation remark added successfully.');
    setSelectedTicketForRemark(null);
    setNewRemarkText('');
    setFormErrors({});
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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Discrepancy Tickets & Disputes</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review escalated cargo disputes, inspect evidence attachments, add company remarks, and settle claims.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200/80 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-indigo-700">
          <Building2 className="w-4 h-4" />
          <span>{activeCompany.name}</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <button
          onClick={() => {
            setStatusFilter(statusFilter === 'Escalated to Company' ? 'All' : 'Escalated to Company');
            setCurrentPage(1);
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'Escalated to Company'
              ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-500/20 shadow-sm'
              : 'bg-white border-slate-200 hover:border-purple-200 hover:bg-purple-50/40 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-purple-600 uppercase tracking-wider">Escalated to Company</p>
            {escalatedCount > 0 && (
              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 animate-pulse">
                Action Required
              </span>
            )}
          </div>
          <p className="text-2xl font-extrabold text-purple-700 mt-1 tabular-nums">{escalatedCount}</p>
        </button>

        <button
          onClick={() => {
            setStatusFilter(statusFilter === 'In Investigation' ? 'All' : 'In Investigation');
            setCurrentPage(1);
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'In Investigation'
              ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-500/20 shadow-sm'
              : 'bg-white border-slate-200 hover:border-blue-200 hover:bg-blue-50/40 shadow-xs'
          }`}
        >
          <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">In Investigation</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1 tabular-nums">{investigationCount}</p>
        </button>

        <button
          onClick={() => {
            setStatusFilter(statusFilter === 'Open' ? 'All' : 'Open');
            setCurrentPage(1);
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'Open'
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-500/20 shadow-sm'
              : 'bg-white border-slate-200 hover:border-amber-200 hover:bg-amber-50/40 shadow-xs'
          }`}
        >
          <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">Open / Pending</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">{openCount}</p>
        </button>

        <button
          onClick={() => {
            setStatusFilter(statusFilter === 'Resolved' ? 'All' : 'Resolved');
            setCurrentPage(1);
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'Resolved'
              ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/20 shadow-sm'
              : 'bg-white border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/40 shadow-xs'
          }`}
        >
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">Resolved</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{resolvedCount}</p>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search Ticket, LR No, Transporter..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="All">Status: All</option>
            <option value="Escalated to Company">Escalated to Company</option>
            <option value="In Investigation">In Investigation</option>
            <option value="Open">Open</option>
            <option value="Resolved">Resolved</option>
          </select>

          {isFilterActive && (
            <button
              onClick={() => { setSearchTerm(''); setStatusFilter('All'); }}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Ticket No.</th>
                <th className="px-6 py-3.5">LR No.</th>
                <th className="px-6 py-3.5">Transporter</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Priority</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Company Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedTickets.length > 0 ? (
                paginatedTickets.map(ticket => {
                  const isEscalated = ticket.status === 'Escalated to Company';
                  const isResolved = ticket.status === 'Resolved' || ticket.status === 'Closed';

                  return (
                    <tr key={ticket.id} className={`hover:bg-slate-50/80 transition-colors ${isEscalated ? 'bg-purple-50/20' : ''}`}>
                      <td className="px-6 py-4 font-mono font-bold text-indigo-700">
                        {ticket.ticketNumber}
                        {isEscalated && (
                          <span className="block text-[10px] text-purple-600 font-sans font-bold">⚠️ Escalated</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-900">{ticket.lrNumber}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800">{ticket.transporterName}</td>
                      <td className="px-6 py-4 text-slate-700">{ticket.category}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          ticket.priority === 'Critical' ? 'bg-rose-100 text-rose-800' :
                          ticket.priority === 'High' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold text-[11px] whitespace-nowrap ${
                          isResolved ? 'bg-emerald-50 text-emerald-700' :
                          isEscalated ? 'bg-purple-100 text-purple-800 font-bold border border-purple-200' :
                          ticket.status === 'In Investigation' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isResolved ? 'bg-emerald-500' :
                            isEscalated ? 'bg-purple-600' :
                            ticket.status === 'In Investigation' ? 'bg-blue-500' : 'bg-amber-500'
                          }`} />
                          {ticket.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedTicketForDrawer(ticket)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                        >
                          Details
                        </button>

                        {!isResolved && (
                          <>
                            <button
                              onClick={() => { setSelectedTicketForRemark(ticket); setNewRemarkText(''); setFormErrors({}); }}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold cursor-pointer"
                            >
                              + Remark
                            </button>
                            <button
                              onClick={() => handleOpenResolve(ticket)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold cursor-pointer shadow-xs"
                            >
                              Resolve / Close
                            </button>
                          </>
                        )}
                        {isResolved && (
                          <span className="text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    No discrepancy tickets match your filter.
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

      {/* Ticket Details Drawer */}
      {selectedTicketForDrawer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto text-xs animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Ticket Review: {selectedTicketForDrawer.ticketNumber}</h3>
                <p className="text-xs text-indigo-700 font-mono font-bold mt-0.5">LR #{selectedTicketForDrawer.lrNumber} • Transporter: {selectedTicketForDrawer.transporterName}</p>
              </div>
              <button onClick={() => setSelectedTicketForDrawer(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block text-[11px]">Category & Priority</span>
                  <strong className="text-slate-900 font-semibold">{selectedTicketForDrawer.category} ({selectedTicketForDrawer.priority})</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Status</span>
                  <strong className="text-indigo-700 font-bold">{selectedTicketForDrawer.status}</strong>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Reported Issue / Remarks</span>
                <p className="text-slate-800 font-medium mt-0.5">{selectedTicketForDrawer.remarks}</p>
              </div>

              {selectedTicketForDrawer.escalationReason && (
                <div className="pt-2 border-t border-purple-200/80 bg-purple-50/60 p-2.5 rounded-xl">
                  <span className="text-purple-900 font-bold block text-[11px]">⚠️ Transporter Escalation Reason:</span>
                  <p className="text-purple-800 mt-0.5 font-medium">{selectedTicketForDrawer.escalationReason}</p>
                </div>
              )}

              {selectedTicketForDrawer.resolutionNotes && (
                <div className="pt-2 border-t border-emerald-200 bg-emerald-50/60 p-2.5 rounded-xl">
                  <span className="text-emerald-900 font-bold block text-[11px]">✓ Resolution Notes:</span>
                  <p className="text-emerald-800 mt-0.5 font-medium">{selectedTicketForDrawer.resolutionNotes}</p>
                  {selectedTicketForDrawer.resolvedBy && (
                    <p className="text-[10px] text-emerald-600 mt-1">Resolved by: {selectedTicketForDrawer.resolvedBy} on {selectedTicketForDrawer.resolvedAt || 'N/A'}</p>
                  )}
                </div>
              )}
            </div>

            {/* Evidence Attachments */}
            {selectedTicketForDrawer.attachments && selectedTicketForDrawer.attachments.length > 0 && (
              <div className="space-y-2">
                <span className="font-bold text-slate-800 block text-xs">Attached Evidence Files ({selectedTicketForDrawer.attachments.length})</span>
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
                            View Document
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Timeline - Newest first */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <span className="font-bold text-slate-900 block text-xs">Audit & Remarks Timeline (Newest First)</span>
              <div className="space-y-3 pl-4 border-l-2 border-indigo-200">
                {(selectedTicketForDrawer.timeline || []).map((tl, idx) => (
                  <div key={tl.id || idx} className="relative pl-4">
                    <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-indigo-600 border-2 border-white"></span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-[11px]">{tl.action}</span>
                      <span className="text-[10px] text-slate-400">• {tl.timestamp}</span>
                    </div>
                    <p className="text-slate-700 text-xs mt-0.5">{tl.text}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">By {tl.updatedBy}</p>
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

      {/* Resolve / Close Modal */}
      {selectedTicketForResolve && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Resolve & Close Ticket #{selectedTicketForResolve.ticketNumber}</h3>
              <button onClick={() => setSelectedTicketForResolve(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmResolveClick} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Company Resolution Notes (Min 10 characters) *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Detail settlement decision, compensation, or dispute closure explanation..."
                  value={resolutionNotes}
                  onChange={(e) => { setResolutionNotes(e.target.value); setFormErrors({}); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                ></textarea>
                {formErrors.resolutionNotes && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">{formErrors.resolutionNotes}</p>
                )}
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

      {/* Add Company Remark Modal */}
      {selectedTicketForRemark && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Add Company Remark: #{selectedTicketForRemark.ticketNumber}</h3>
              <button onClick={() => setSelectedTicketForRemark(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddRemarkSubmit} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Investigation Remark (Max 500 characters) *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide feedback, instructions, or resolution notes to transporter..."
                  value={newRemarkText}
                  onChange={(e) => { setNewRemarkText(e.target.value); setFormErrors({}); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
                ></textarea>
                <div className="flex justify-between items-center mt-1">
                  {formErrors.remark ? (
                    <p className="text-[11px] text-rose-600 font-semibold">{formErrors.remark}</p>
                  ) : <span />}
                  <span className={`text-[10px] ${newRemarkText.length > 500 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                    {newRemarkText.length} / 500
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
        title="Resolve & Close Ticket"
        message={`Are you sure you want to mark ticket #${selectedTicketForResolve?.ticketNumber} as Resolved? This will close the dispute and notify the transporter partner.`}
        confirmText="Yes, Resolve Ticket"
        cancelText="Review Again"
        variant="primary"
        onConfirm={executeResolve}
        onCancel={() => setResolveConfirmOpen(false)}
      />
    </div>
  );
};
