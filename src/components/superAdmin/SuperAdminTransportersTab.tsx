import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { TransporterPartner } from '../../types';
import { Eye, Edit3, X, Search } from 'lucide-react';

export const SuperAdminTransportersTab: React.FC = () => {
  const {
    transporters,
    companies,
    packagePurchases,
    updateTransporter,
    suspendTransporterWithReason,
    reactivateTransporter,
  } = useLogistics();

  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [selectedForView, setSelectedForView] = useState<TransporterPartner | null>(null);
  const [selectedForEdit, setSelectedForEdit] = useState<TransporterPartner | null>(null);
  const [selectedForDeactivate, setSelectedForDeactivate] = useState<TransporterPartner | null>(null);
  const [selectedForActivate, setSelectedForActivate] = useState<TransporterPartner | null>(null);
  const [selectedForCompaniesPopup, setSelectedForCompaniesPopup] = useState<{
    transporterName: string;
    companiesList: string[];
  } | null>(null);

  const [deactivationReason, setDeactivationReason] = useState('');

  // Edit Form State (No GSTIN)
  const [editName, setEditName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPincode, setEditPincode] = useState('');
  const [editPassword, setEditPassword] = useState('');

  // Helper to get deterministic fields for each transporter
  const getTransporterDetails = (trans: TransporterPartner, index: number) => {
    const uniqueId = trans.code || `TRN-2026-${1001 + index}`;
    const ownerName =
      trans.contactPerson ||
      (index === 0
        ? 'Rameshwar Patel'
        : index === 1
        ? 'Suresh Choudhary'
        : index === 2
        ? 'Mahendra Singh'
        : 'Vikram Sharma');
    const pincode = trans.pincode || (index === 0 ? '452001' : index === 1 ? '462001' : '400001');
    const loginPassword = trans.password || 'Trans@123';

    // Connected companies list
    const connectedCompanies =
      companies.length >= 2
        ? index % 2 === 0
          ? [companies[0]?.name, companies[1]?.name].filter(Boolean)
          : [companies[0]?.name].filter(Boolean)
        : [trans.companyName || 'Apex Logistics Pvt Ltd'];

    // Active package purchased by transporter
    const latestPurchase = packagePurchases.find((p) => p.transporterId === trans.id);
    const packageName = latestPurchase ? latestPurchase.packageName : 'Standard Plan';

    return {
      uniqueId,
      ownerName,
      pincode,
      loginPassword,
      connectedCompanies,
      packageName,
    };
  };

  const filteredTransporters = transporters.filter((t, idx) => {
    const details = getTransporterDetails(t, idx);
    const q = searchTerm.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.phone.toLowerCase().includes(q) ||
      details.uniqueId.toLowerCase().includes(q) ||
      details.ownerName.toLowerCase().includes(q)
    );
  });

  const handleOpenEdit = (trans: TransporterPartner, idx: number) => {
    const details = getTransporterDetails(trans, idx);
    setSelectedForEdit(trans);
    setEditName(trans.name);
    setEditOwnerName(details.ownerName);
    setEditPhone(trans.phone);
    setEditAddress(trans.address || '');
    setEditPincode(details.pincode);
    setEditPassword(details.loginPassword);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForEdit) return;
    updateTransporter(selectedForEdit.id, {
      name: editName.trim(),
      contactPerson: editOwnerName.trim(),
      phone: editPhone.trim(),
      address: editAddress.trim(),
      pincode: editPincode.trim(),
      password: editPassword.trim(),
    });
    setSelectedForEdit(null);
  };

  const handleConfirmDeactivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForDeactivate || !deactivationReason.trim()) return;
    suspendTransporterWithReason(selectedForDeactivate.id, deactivationReason.trim());
    setSelectedForDeactivate(null);
    setDeactivationReason('');
  };

  const handleConfirmActivate = () => {
    if (!selectedForActivate) return;
    reactivateTransporter(selectedForActivate.id);
    setSelectedForActivate(null);
  };

  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <h1 className="text-lg font-bold text-slate-900">Transporters Directory</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage registered transporters, connected companies, and package credits.
        </p>
      </div>

      {/* Simple Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Unique ID, Transport Name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900"
          />
        </div>
        <span className="text-xs text-slate-500 font-medium">
          Total Transporters: <strong className="text-slate-900">{filteredTransporters.length}</strong>
        </span>
      </div>

      {/* Clean Transporters Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">Unique ID</th>
                <th className="px-4 py-3">Transport Name</th>
                <th className="px-4 py-3">Address & Pincode</th>
                <th className="px-4 py-3">Connected Companies</th>
                <th className="px-4 py-3">Package / Credits</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTransporters.length > 0 ? (
                filteredTransporters.map((trans, idx) => {
                  const details = getTransporterDetails(trans, idx);
                  const isActive = trans.status === 'Active';
                  const compCount = details.connectedCompanies.length;

                  return (
                    <tr key={trans.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* 1. Unique ID */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-900 font-mono text-[11px] font-bold">
                          {details.uniqueId}
                        </span>
                      </td>

                      {/* 2. Transport Name */}
                      <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                        {trans.name}
                      </td>

                      {/* 3. Address & Pincode */}
                      <td className="px-4 py-3.5 text-slate-600 max-w-[200px] truncate">
                        {trans.address} - <strong className="text-slate-800">{details.pincode}</strong>
                      </td>

                      {/* 4. Connected Companies (If 1: show name; If >1: clickable count to view names) */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {compCount === 1 ? (
                          <span className="font-medium text-slate-800">
                            1 ({details.connectedCompanies[0]})
                          </span>
                        ) : (
                          <button
                            onClick={() =>
                              setSelectedForCompaniesPopup({
                                transporterName: trans.name,
                                companiesList: details.connectedCompanies,
                              })
                            }
                            className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 font-bold text-[11px] transition-colors cursor-pointer"
                          >
                            {compCount} Companies
                          </button>
                        )}
                      </td>

                      {/* 5. Package / Credits */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-bold text-slate-900">{details.packageName}</span>
                        <span className="text-slate-400 mx-1.5">•</span>
                        <span className="text-slate-600 font-medium">
                          {trans.creditsRemaining} Credits
                        </span>
                      </td>

                      {/* 6. Status (Clickable) */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isActive ? (
                          <button
                            onClick={() => {
                              setSelectedForDeactivate(trans);
                              setDeactivationReason('');
                            }}
                            className="px-3 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] transition-colors cursor-pointer"
                          >
                            Active
                          </button>
                        ) : (
                          <button
                            onClick={() => setSelectedForActivate(trans)}
                            className="px-3 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition-colors cursor-pointer"
                          >
                            Deactivated
                          </button>
                        )}
                      </td>

                      {/* 7. Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedForView(trans)}
                            title="View Details"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(trans, idx)}
                            title="Edit Details"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No transporters found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Connected Companies List Popup (when > 1 company) */}
      {selectedForCompaniesPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl border border-slate-300">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Connected Companies</h3>
                <p className="text-[11px] text-slate-500">
                  {selectedForCompaniesPopup.transporterName}
                </p>
              </div>
              <button
                onClick={() => setSelectedForCompaniesPopup(null)}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {selectedForCompaniesPopup.companiesList.map((compName, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-800 flex items-center gap-2"
                >
                  <span className="font-mono text-slate-400 font-bold">
                    {(idx + 1).toString().padStart(2, '0')}.
                  </span>
                  <span>{compName}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedForCompaniesPopup(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Simple View Transporter Modal (No GSTIN) */}
      {selectedForView && (() => {
        const idx = transporters.findIndex((t) => t.id === selectedForView.id);
        const details = getTransporterDetails(selectedForView, idx >= 0 ? idx : 0);

        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-300 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
                <h3 className="text-sm font-bold text-slate-900">Transporter Details</h3>
                <button
                  onClick={() => setSelectedForView(null)}
                  className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Deactivation Reason Box if Deactivated */}
              {selectedForView.status === 'Suspended' && (
                <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs">
                  <p className="font-bold text-rose-800">Deactivation Reason:</p>
                  <p className="text-rose-700 mt-0.5">
                    {selectedForView.suspensionReason || 'No reason provided'}
                  </p>
                  {selectedForView.suspendedAt && (
                    <p className="text-[11px] text-rose-500 mt-1">
                      Date: {selectedForView.suspendedAt}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Unique ID:</span>
                  <span className="font-mono font-bold text-slate-900">{details.uniqueId}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Transport Name:</span>
                  <span className="font-bold text-slate-900">{selectedForView.name}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Owner Name:</span>
                  <span className="font-semibold text-slate-900">{details.ownerName}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Contact Number:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedForView.phone}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Login Password:</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {details.loginPassword}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Address & Pincode:</span>
                  <span className="font-medium text-slate-800 text-right max-w-[220px]">
                    {selectedForView.address} - {details.pincode}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Package & Credits:</span>
                  <span className="font-bold text-slate-900">
                    {details.packageName} ({selectedForView.creditsRemaining} Credits)
                  </span>
                </div>
                <div className="py-1.5">
                  <span className="text-slate-500 block mb-1.5">Connected Companies:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {details.connectedCompanies.map((compName, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-semibold text-[11px]"
                      >
                        {compName}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 flex justify-end">
                <button
                  onClick={() => setSelectedForView(null)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Simple Edit Transporter Modal (No GSTIN) */}
      {selectedForEdit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-300 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Edit Transporter</h3>
              <button
                onClick={() => setSelectedForEdit(null)}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Transport Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={editOwnerName}
                    onChange={(e) => setEditOwnerName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Number *</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pincode *</label>
                  <input
                    type="text"
                    required
                    value={editPincode}
                    onChange={(e) => setEditPincode(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Login Password *</label>
                  <input
                    type="text"
                    required
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedForEdit(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Deactivate with Reason Modal */}
      {selectedForDeactivate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-300">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Deactivate Transporter</h3>
              <button
                onClick={() => setSelectedForDeactivate(null)}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeactivate} className="space-y-3 text-xs">
              <p className="text-slate-700">
                Deactivating <strong className="text-slate-900">{selectedForDeactivate.name}</strong>
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reason for Deactivation *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Enter reason for deactivation..."
                  value={deactivationReason}
                  onChange={(e) => setDeactivationReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-rose-600 resize-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedForDeactivate(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  Deactivate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Activate Modal */}
      {selectedForActivate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl border border-slate-300 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Activate Transporter</h3>
            <p className="text-xs text-slate-600">
              Do you want to reactivate{' '}
              <strong className="text-slate-900">{selectedForActivate.name}</strong>?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setSelectedForActivate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmActivate}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Activate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
