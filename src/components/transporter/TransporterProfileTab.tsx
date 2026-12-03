import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { UserCheck, ShieldCheck, Lock, Edit3, CheckCircle2, AlertTriangle, X } from 'lucide-react';

export const TransporterProfileTab: React.FC = () => {
  const { transporters, activeTransporterId, updateTransporterProfile, changePassword } = useLogistics();

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];

  // Editable profile state
  const [contactPerson, setContactPerson] = useState(activeTransporter?.contactPerson || 'Mukesh Patidar');
  const [phone, setPhone] = useState(activeTransporter?.phone || '+91 98260 12345');
  const [alternatePhone, setAlternatePhone] = useState(activeTransporter?.alternatePhone || '+91 98260 99887');
  const [address, setAddress] = useState(activeTransporter?.address || 'Transport Nagar, Indore, MP 452001');

  React.useEffect(() => {
    if (activeTransporter) {
      setContactPerson(activeTransporter.contactPerson || 'Mukesh Patidar');
      setPhone(activeTransporter.phone || '+91 98260 12345');
      setAlternatePhone(activeTransporter.alternatePhone || '+91 98260 99887');
      setAddress(activeTransporter.address || 'Transport Nagar, Indore, MP 452001');
    }
  }, [activeTransporter]);

  // Password state
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showForcedModal, setShowForcedModal] = useState(Boolean(activeTransporter?.mustChangePassword));

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateTransporterProfile(activeTransporter.id, {
      contactPerson,
      phone,
      alternatePhone,
      address,
    });
    showToast('Transporter profile updated successfully.');
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      showToast('New passwords do not match!');
      return;
    }
    const res = changePassword(activeTransporter.id, currentPass, newPass);
    if (res.success) {
      showToast(res.message);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setShowPasswordModal(false);
      setShowForcedModal(false);
    } else {
      showToast(res.message);
    }
  };

  // Password strength calculation
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { label: '', color: 'bg-slate-200' };
    if (pwd.length < 6) return { label: 'Weak (Min 6 chars)', color: 'bg-rose-500' };
    if (pwd.length < 10) return { label: 'Moderate', color: 'bg-amber-500' };
    return { label: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPass);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border border-slate-700 animate-bounce">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Transporter Profile & Security</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage business profile details, GSTIN credentials, and password security.</p>
        </div>
        <button
          onClick={() => setShowPasswordModal(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm"
        >
          <Lock className="w-4 h-4" /> Change Password
        </button>
      </div>

      {/* Profile Details Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Enterprise Business Profile</h2>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
            Status: {activeTransporter.status}
          </span>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Business Name (Read-Only)</label>
              <input
                type="text"
                disabled
                value={activeTransporter.name}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Parent Logistics Company (Tenant)</label>
              <input
                type="text"
                disabled
                value={activeTransporter.companyName}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">GSTIN (Read-Only)</label>
              <input
                type="text"
                disabled
                value={activeTransporter.gstin}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-slate-700 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">PAN (Read-Only)</label>
              <input
                type="text"
                disabled
                value={activeTransporter.pan || 'AABCM9988C'}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-slate-700 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Contact Person *</label>
              <input
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Primary Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Alternate Phone</label>
              <input
                type="text"
                value={alternatePhone}
                onChange={(e) => setAlternatePhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Login ID / Username</label>
              <input
                type="text"
                disabled
                value={activeTransporter.loginId || 'malwa_express'}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-slate-700 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Registered Address *</label>
            <textarea
              rows={2}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none"
            ></textarea>
          </div>

          <div className="flex justify-end pt-3">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm transition-colors"
            >
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Change Account Password</h3>
              <button onClick={() => setShowPasswordModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Current Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">New Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
                {newPass && (
                  <div className="mt-2 space-y-1">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full transition-all ${strength.color}`} style={{ width: newPass.length >= 10 ? '100%' : newPass.length >= 6 ? '60%' : '30%' }}></div>
                    </div>
                    <p className="text-[10px] font-bold text-slate-600">{strength.label}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter new password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-sm"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Forced Password Change Modal on First Login */}
      {showForcedModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-200 space-y-5 text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-950">Mandatory Password Update Required</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                For security compliance, you must change your temporary password before accessing the Transporter Fleet Operations panel.
              </p>
            </div>

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4 text-left text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Temporary / Current Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Enter temporary password"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">New Secure Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
                {newPass && (
                  <div className="mt-2 space-y-1">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full transition-all ${strength.color}`} style={{ width: newPass.length >= 10 ? '100%' : newPass.length >= 6 ? '60%' : '30%' }}></div>
                    </div>
                    <p className="text-[10px] font-bold text-slate-600">{strength.label}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter new password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md transition-colors"
                >
                  Set New Password & Proceed to Panel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
