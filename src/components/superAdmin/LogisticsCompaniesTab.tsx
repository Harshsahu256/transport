import React, { useState, useEffect } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { LogisticsCompany } from '../../types';
import {
  Search,
  CheckCircle2,
  X,
  Eye,
  Pencil,
  ShieldAlert,
  RotateCcw,
  IndianRupee,
  Phone,
} from 'lucide-react';

export const LogisticsCompaniesTab: React.FC = () => {
  const {
    companies,
    updateCompany,
    suspendCompanyWithReason,
    reactivateCompany,
    registrationFee,
    updateRegistrationFee,
  } = useLogistics();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Simple 1-step Registration Fee input
  const [feeInput, setFeeInput] = useState<string | number>(registrationFee);
  useEffect(() => {
    setFeeInput(registrationFee);
  }, [registrationFee]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleSaveFee = (e: React.FormEvent) => {
    e.preventDefault();
    const numericFee = Number(feeInput);
    if (!numericFee || numericFee < 0) return;
    updateRegistrationFee(numericFee);
    showToast(`One-Time Registration Fee updated to ₹${numericFee.toLocaleString('en-IN')}!`);
  };

  // Modals state
  const [selectedCompanyForView, setSelectedCompanyForView] = useState<LogisticsCompany | null>(null);
  const [selectedCompanyForEdit, setSelectedCompanyForEdit] = useState<LogisticsCompany | null>(null);
  const [companyToDeactivate, setCompanyToDeactivate] = useState<LogisticsCompany | null>(null);
  const [companyToActivate, setCompanyToActivate] = useState<LogisticsCompany | null>(null);
  const [deactivationReason, setDeactivationReason] = useState('Pending annual compliance audit');

  // Simple Edit form state
  const [editName, setEditName] = useState('');
  const [editGstin, setEditGstin] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editRegFee, setEditRegFee] = useState<number>(25000);

  const filteredCompanies = companies.filter(c => {
    const contactName = c.ownerName || c.email.split('@')[0].replace('.', ' ');
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.gstin.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && c.status === 'Active') ||
      (statusFilter === 'deactivated' && c.status === 'Suspended');

    return matchesSearch && matchesStatus;
  });

  const handleOpenEdit = (company: LogisticsCompany) => {
    setSelectedCompanyForEdit(company);
    setEditName(company.name);
    setEditGstin(company.gstin);
    setEditOwnerName(company.ownerName || company.email.split('@')[0].replace('.', ' ').toUpperCase());
    setEditEmail(company.email);
    setEditPhone(company.phone);
    setEditAddress(company.address);
    setEditRegFee(company.regFee);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompanyForEdit) return;

    updateCompany(selectedCompanyForEdit.id, {
      name: editName,
      gstin: editGstin.toUpperCase(),
      ownerName: editOwnerName,
      email: editEmail,
      phone: editPhone,
      address: editAddress,
      regFee: Number(editRegFee),
    });

    showToast(`Company details updated for ${editName}!`);
    setSelectedCompanyForEdit(null);
  };

  const handleConfirmDeactivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyToDeactivate || !deactivationReason.trim()) return;

    suspendCompanyWithReason(companyToDeactivate.id, deactivationReason.trim());
    showToast(`${companyToDeactivate.name} has been deactivated.`);
    setCompanyToDeactivate(null);
    setDeactivationReason('');
  };

  const handleConfirmActivate = () => {
    if (!companyToActivate) return;
    reactivateCompany(companyToActivate.id);
    showToast(`${companyToActivate.name} is now Active!`);
    setCompanyToActivate(null);
  };

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600 hover:text-emerald-800 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Page Title */}
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-950">Companies</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage registered companies, one-time registration fee, and active/deactivated status.
        </p>
      </div>

      {/* Super Simple One-Time Registration Fee Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
              One-Time Registration Fee
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Current Fee:{' '}
              <strong className="text-emerald-700 font-mono text-sm">
                ₹{registrationFee.toLocaleString('en-IN')}
              </strong>
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveFee} className="flex items-center gap-2">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
            <input
              type="number"
              required
              min={0}
              value={feeInput}
              onChange={e => setFeeInput(e.target.value)}
              placeholder="Enter Fee"
              className="pl-7 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 w-36 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            Save Fee
          </button>
        </form>
      </div>

      {/* Simple Search & Status Filter */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search company name, GSTIN, or phone..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
          </select>

          {(searchTerm || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
              }}
              className="flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Companies Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Company Name</th>
                <th className="px-6 py-3.5">GSTIN</th>
                <th className="px-6 py-3.5">Contact</th>
                <th className="px-6 py-3.5">Fee Paid</th>
                <th className="px-6 py-3.5">Status (Click to Change)</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCompanies.length > 0 ? (
                filteredCompanies.map(company => {
                  const contactPerson =
                    company.ownerName || company.email.split('@')[0].replace('.', ' ').toUpperCase();

                  return (
                    <tr key={company.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* 1. Company Name */}
                      <td className="px-6 py-4 font-bold text-slate-950">{company.name}</td>

                      {/* 2. GSTIN */}
                      <td className="px-6 py-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                        {company.gstin}
                      </td>

                      {/* 3. Contact */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-bold text-slate-900">{contactPerson}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" /> {company.phone}
                        </p>
                      </td>

                      {/* 4. Fee Paid */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-mono">
                          ₹{company.regFee.toLocaleString('en-IN')}
                        </span>
                      </td>

                      {/* 5. Clickable Status Badge */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {company.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setCompanyToDeactivate(company);
                              setDeactivationReason('');
                            }}
                            title="Click to Deactivate this company"
                            className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-full font-bold text-[11px] cursor-pointer transition-colors shadow-2xs"
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Active
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCompanyToActivate(company)}
                            title="Click to Activate this company"
                            className="inline-flex items-center gap-1.5 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-full font-bold text-[11px] cursor-pointer transition-colors shadow-2xs"
                          >
                            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                            Deactivated
                          </button>
                        )}
                      </td>

                      {/* 6. Simple View & Edit Icons */}
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCompanyForView(company)}
                            title="View Company Information"
                            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(company)}
                            title="Edit Company"
                            className="w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    No companies found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. Simple Deactivate Modal (Opens when clicking "Active" status badge) */}
      {companyToDeactivate && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-700">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm font-extrabold text-slate-950">Deactivate Company</h3>
              </div>
              <button
                onClick={() => setCompanyToDeactivate(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeactivate} className="space-y-4 text-xs">
              <p className="text-slate-600">
                Do you want to deactivate <strong className="text-slate-900">{companyToDeactivate.name}</strong>? Please enter the reason below:
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason for Deactivation *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Enter reason for deactivating this company..."
                  value={deactivationReason}
                  onChange={e => setDeactivationReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCompanyToDeactivate(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Deactivate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Simple Activate Modal (Opens when clicking "Deactivated" status badge) */}
      {companyToActivate && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 text-center space-y-4">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-950">Activate Company</h3>
              <p className="text-xs text-slate-500 mt-1">
                Do you want to make <strong className="text-slate-900">{companyToActivate.name}</strong> Active again?
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setCompanyToActivate(null)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmActivate}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                Activate Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Simple View Company Modal (Shows Deactivation Reason clearly when deactivated) */}
      {selectedCompanyForView && (() => {
        const currentComp =
          companies.find(c => c.id === selectedCompanyForView.id) || selectedCompanyForView;
        const contactPerson =
          currentComp.ownerName || currentComp.email.split('@')[0].replace('.', ' ').toUpperCase();

        return (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-950">Company Details</h3>
                <button
                  onClick={() => setSelectedCompanyForView(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Deactivation Reason Box (Shown whenever company is Deactivated / has reason) */}
              {currentComp.status === 'Suspended' && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
                  <p className="text-xs font-extrabold text-rose-800">
                    Deactivation Reason:
                  </p>
                  <p className="text-xs text-rose-700 font-medium">
                    {currentComp.suspensionReason || 'No reason provided.'}
                  </p>
                  {currentComp.suspendedAt && (
                    <p className="text-[10px] text-rose-500">Deactivated on: {currentComp.suspendedAt}</p>
                  )}
                </div>
              )}

              {/* Simple Clean Information List */}
              <div className="bg-slate-50 rounded-xl border border-slate-200/80 divide-y divide-slate-200/60 text-xs">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Company Name</span>
                  <span className="font-bold text-slate-950">{currentComp.name}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">GSTIN</span>
                  <span className="font-mono font-bold text-slate-900">{currentComp.gstin}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Contact Person</span>
                  <span className="font-bold text-slate-900">{contactPerson}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Phone</span>
                  <span className="font-semibold text-slate-900">{currentComp.phone}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Email</span>
                  <span className="font-semibold text-slate-900">{currentComp.email}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Address</span>
                  <span className="font-medium text-slate-800 text-right max-w-[60%]">{currentComp.address}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Registration Fee</span>
                  <span className="font-mono font-bold text-emerald-700">
                    ₹{currentComp.regFee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-slate-500 font-medium">Status</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                      currentComp.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {currentComp.status === 'Active' ? 'Active' : 'Deactivated'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={() => setSelectedCompanyForView(null)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 4. Simple Edit Company Modal */}
      {selectedCompanyForEdit && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-950">Edit Company</h3>
              <button
                onClick={() => setSelectedCompanyForEdit(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Company Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">GSTIN *</label>
                <input
                  type="text"
                  required
                  value={editGstin}
                  onChange={e => setEditGstin(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={editOwnerName}
                    onChange={e => setEditOwnerName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone *</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={e => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={e => setEditEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fee Paid (₹) *</label>
                  <input
                    type="number"
                    required
                    value={editRegFee}
                    onChange={e => setEditRegFee(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={editAddress}
                  onChange={e => setEditAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedCompanyForEdit(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
