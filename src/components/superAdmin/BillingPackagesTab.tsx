/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { BillingPackage } from '../../types';
import { Plus, X, Edit3, CheckCircle2 } from 'lucide-react';

export const BillingPackagesTab: React.FC = () => {
  const { billingPackages, createBillingPackage, updatePackage, togglePackageStatus } = useLogistics();

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPackageForEdit, setSelectedPackageForEdit] = useState<BillingPackage | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Form state for create (Mandatory fields pre-filled; Optional fields empty)
  const [name, setName] = useState('Gold Fleet Package');
  const [price, setPrice] = useState<string | number>(4999);
  const [credits, setCredits] = useState<string | number>(150);
  const [validityDays, setValidityDays] = useState<string | number>(45);
  const [dataRecoveryValidity, setDataRecoveryValidity] = useState('');
  const [usageRules, setUsageRules] = useState('');

  // Form state for edit
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState<string | number>('');
  const [editCredits, setEditCredits] = useState<string | number>('');
  const [editValidity, setEditValidity] = useState<string | number>('');
  const [editDataRecovery, setEditDataRecovery] = useState('');
  const [editUsageRules, setEditUsageRules] = useState('');

  const showToast = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !credits || !validityDays) {
      return;
    }

    createBillingPackage({
      name: name.trim(),
      price: Number(price),
      credits: Number(credits),
      validityDays: Number(validityDays),
      dataRecoveryValidity: dataRecoveryValidity.trim() || '3 Years Cloud Data Retention',
      usageRules: usageRules.trim() || '1 Credit per LR generated. Auto-lock upon exhaustion.',
      features: ['SMS OTP Verification Included', 'E-Way Bill Auto-Sync & Barcode', 'Instant Wallet Allocation'],
      status: 'Active',
    });

    setShowCreateModal(false);
    setName('');
    setPrice('');
    setCredits('');
    setValidityDays('');
    setDataRecoveryValidity('');
    setUsageRules('');
    showToast('New package created successfully');
  };

  const handleOpenEdit = (pkg: BillingPackage) => {
    setSelectedPackageForEdit(pkg);
    setEditName(pkg.name);
    setEditPrice(pkg.price);
    setEditCredits(pkg.credits);
    setEditValidity(pkg.validityDays);
    setEditDataRecovery(pkg.dataRecoveryValidity || '');
    setEditUsageRules(pkg.usageRules || '');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPackageForEdit) return;

    updatePackage(selectedPackageForEdit.id, {
      name: editName.trim(),
      price: Number(editPrice),
      credits: Number(editCredits),
      validityDays: Number(editValidity),
      dataRecoveryValidity: editDataRecovery.trim(),
      usageRules: editUsageRules.trim(),
    });

    setSelectedPackageForEdit(null);
    showToast(`Package "${editName}" updated`);
  };

  return (
    <div className="space-y-5">
      {/* Simple Header + Create New Package Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-300">
        <div>
          <h1 className="text-lg font-bold text-black">Billing Packages</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Create and manage billing packages, credit limits, and validity rules.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-black bg-slate-100 border border-slate-300 px-3 py-1.5 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5" /> {savedNotice}
            </span>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-black hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create New Package
          </button>
        </div>
      </div>

      {/* Simple List of Created Packages */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {billingPackages.length > 0 ? (
          billingPackages.map((pkg) => {
            const isActive = pkg.status === 'Active';

            return (
              <div
                key={pkg.id}
                className={`bg-white rounded-xl border p-4 flex flex-col justify-between ${
                  isActive ? 'border-slate-300' : 'border-slate-200 bg-slate-50 opacity-75'
                }`}
              >
                <div>
                  {/* Package Name & Status */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <h3 className="text-sm font-bold text-black">{pkg.name}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                        isActive
                          ? 'bg-white text-black border-black'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      {isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </div>

                  {/* Simple Key-Value Details */}
                  <div className="py-3 space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600">Price:</span>
                      <span className="font-bold text-black">₹{pkg.price.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600">Bill / LR Credits Limit:</span>
                      <span className="font-bold text-black">{pkg.credits} Credits</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600">Validity Period:</span>
                      <span className="font-bold text-black">{pkg.validityDays} Days</span>
                    </div>
                    <div className="py-1 border-b border-slate-100">
                      <span className="text-slate-600 block mb-0.5">Data Recovery Validity:</span>
                      <span className="font-semibold text-black">
                        {pkg.dataRecoveryValidity || '3 Years Cloud Data Retention'}
                      </span>
                    </div>
                    <div className="py-1">
                      <span className="text-slate-600 block mb-0.5">Usage Rules & Expiry Policy:</span>
                      <span className="font-medium text-slate-800">
                        {pkg.usageRules || '1 Credit per LR generated.'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Simple Edit & Deactivate/Activate Buttons */}
                <div className="pt-3 border-t border-slate-200 flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEdit(pkg)}
                    className="flex-1 py-2 px-3 rounded-lg border border-black bg-white hover:bg-slate-100 text-black text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => togglePackageStatus(pkg.id)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-300'
                        : 'bg-black hover:bg-slate-800 text-white border border-black'
                    }`}
                  >
                    {isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full bg-white rounded-xl border border-slate-300 p-8 text-center text-xs text-slate-500">
            No packages created yet. Click "Create New Package" to add one.
          </div>
        )}
      </div>

      {/* Simple Black & White Create Package Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-black max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300 mb-4">
              <h3 className="text-sm font-bold text-black">Create New Package</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg border border-slate-300 text-black hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-black mb-1">
                  Package Name (e.g. Starter, Standard, Premium) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter package name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-black mb-1">Price (₹ INR) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 6999"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block font-bold text-black mb-1">Bill / LR Credits Limit *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 200"
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-black mb-1">
                  Validity Period (Days / Months) *
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 60"
                  value={validityDays}
                  onChange={(e) => setValidityDays(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block font-bold text-black mb-1">
                  Data Recovery Validity (Cloud Archiving Retention) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 3 Years Cloud Data Retention"
                  value={dataRecoveryValidity}
                  onChange={(e) => setDataRecoveryValidity(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block font-bold text-black mb-1">
                  Usage Rules & Expiry Policy *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. 1 Credit per LR. Auto-lock upon exhaustion."
                  value={usageRules}
                  onChange={(e) => setUsageRules(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black resize-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-300">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-white border border-slate-400 hover:bg-slate-100 text-black rounded-lg font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-black hover:bg-slate-800 text-white rounded-lg font-bold cursor-pointer"
                >
                  Create Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Simple Black & White Edit Package Modal */}
      {selectedPackageForEdit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-black max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-300 mb-4">
              <h3 className="text-sm font-bold text-black">Edit Package</h3>
              <button
                onClick={() => setSelectedPackageForEdit(null)}
                className="p-1 rounded-lg border border-slate-300 text-black hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-black mb-1">Package Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-black mb-1">Price (₹ INR) *</label>
                  <input
                    type="number"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block font-bold text-black mb-1">Bill / LR Credits Limit *</label>
                  <input
                    type="number"
                    required
                    value={editCredits}
                    onChange={(e) => setEditCredits(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-black mb-1">
                  Validity Period (Days / Months) *
                </label>
                <input
                  type="number"
                  required
                  value={editValidity}
                  onChange={(e) => setEditValidity(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block font-bold text-black mb-1">
                  Data Recovery Validity (Cloud Archiving Retention) *
                </label>
                <input
                  type="text"
                  required
                  value={editDataRecovery}
                  onChange={(e) => setEditDataRecovery(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block font-bold text-black mb-1">
                  Usage Rules & Expiry Policy *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editUsageRules}
                  onChange={(e) => setEditUsageRules(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-black focus:outline-none focus:border-black resize-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-300">
                <button
                  type="button"
                  onClick={() => setSelectedPackageForEdit(null)}
                  className="px-4 py-2 bg-white border border-slate-400 hover:bg-slate-100 text-black rounded-lg font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-black hover:bg-slate-800 text-white rounded-lg font-bold cursor-pointer"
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
