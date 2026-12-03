/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import {
   Shipment,
  ShipmentStatus,
  Vehicle,
  BillingPackage,
  LogisticsCompany,
} from '../../types';
import {
  Home,
  Building2,
  Package,
  Truck,
  Wallet,
  Copy,
  Share2,
  CheckCircle2,
  XCircle,
  Plus,
  KeyRound,
  FileText,
  Phone,
  Lock,
  LogOut,
  Bell,
  Check,
  ArrowRight,
  Smartphone,
  Download,
  X,
} from 'lucide-react';
import { TransportTaxInvoiceModal } from '../ui/TransportTaxInvoiceModal';
import { openPhonePePayment } from '../../utils/phonepe';
import { apiService } from '../../services/api';
import { CompanyConnectionItem } from '../../context/LogisticsContext';

export type CompanyConnectionRequest = CompanyConnectionItem;

export const TransporterMobileApp: React.FC = () => {
  const {
    transporters,
    activeTransporterId,
    setActiveTransporterId,
    companies,
    connectionRequests,
    shipments,
    vehicles,
    drivers,
    billingPackages,
    creditLogs,
    allocateShipment,
    updateTransporterShipmentStatus,
    registerVehicle,
    registerDriver,
    updateTransporterProfile,
    changePassword,
    setActiveRole,
    refreshState,
    respondConnectionRequest,
  } = useLogistics();

  const activeTransporter =
    transporters.find((t) => t.id === activeTransporterId) || transporters[0];

  const getUniqueId = (trans = activeTransporter) => {
    if (!trans) return 'TRN-2026-1001';
    if (trans.code && trans.code.trim()) return trans.code.trim().toUpperCase();
    const idx = transporters.findIndex((t) => t.id === trans.id);
    return `TRN-2026-${1001 + (idx >= 0 ? idx : 0)}`;
  };

  const uniqueId = getUniqueId(activeTransporter);

  // Screen Mode: 'auth' (1. Auth Screens) or 'app' (5 Bottom Tabs)
  const [screenMode, setScreenMode] = useState<'auth' | 'app'>('app');
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');

  // 5 Main Bottom Tabs inside App
  const [bottomTab, setBottomTab] = useState<
    'home' | 'companies' | 'shipments' | 'fleet' | 'wallet'
  >('home');

  // Sub-tabs for Tab 2 (Companies), Tab 4 (Fleet), Tab 5 (Wallet & Profile)
  const [companySubTab, setCompanySubTab] = useState<'pending' | 'connected'>('pending');
  const [fleetSubTab, setFleetSubTab] = useState<'trucks' | 'drivers'>('trucks');
  const [walletSubTab, setWalletSubTab] = useState<'packages' | 'history' | 'profile'>('packages');

  // Toast Notification inside Phone
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Verified PhonePe Receipt Modal State
  const [paymentReceipt, setPaymentReceipt] = useState<{
    packageName: string;
    credits: number;
    amount: number;
    paymentId: string;
    orderId?: string;
    balanceAfter?: number;
  } | null>(null);

  // Auth Screen Form States (Mandatory fields pre-filled; Optional fields empty)
  const [loginMobile, setLoginMobile] = useState(activeTransporter?.phone || '7869121013');
  const [loginPassword, setLoginPassword] = useState(
    activeTransporter?.password || 'Password123'
  );

  const [signupTransportName, setSignupTransportName] = useState('Shree Mahakal Transport');
  const [signupGst, setSignupGst] = useState(''); // Optional field kept empty
  const [signupOwnerName, setSignupOwnerName] = useState('Dinesh Parmar');
  const [signupMobile, setSignupMobile] = useState('9826055443');
  const [signupAddress, setSignupAddress] = useState('Transport Nagar, Indore');
  const [signupPincode, setSignupPincode] = useState('452001');
  const [signupPassword, setSignupPassword] = useState('Password123');
  const [generatedSignupCode, setGeneratedSignupCode] = useState<string | null>(null);

  // Tab 3: Shipments Modals / Actions
  const [allocatingShipment, setAllocatingShipment] = useState<Shipment | null>(null);
  const [selectedTruckId, setSelectedTruckId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');

  const [otpModalShipment, setOtpModalShipment] = useState<Shipment | null>(null);
  const [otpInput, setOtpInput] = useState('4829');

  // Tax Invoice Modal state (for automatic delivered shipments billing)
  const [taxInvoiceCompany, setTaxInvoiceCompany] = useState<LogisticsCompany | null>(null);

  // Confirm Package Popup state (Tab 5 Wallet)
  const [confirmingPackage, setConfirmingPackage] = useState<BillingPackage | null>(null);

  // Tab 4: Fleet Add Modals (Mandatory fields pre-filled)
  const [showAddTruckModal, setShowAddTruckModal] = useState(false);
  const [newTruckNo, setNewTruckNo] = useState('MP-09-HH-4521');
  const [newTruckType, setNewTruckType] = useState<Vehicle['truckType']>('32ft Multi-Axle');
  const [newTruckCap, setNewTruckCap] = useState('18');

  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [newDriverName, setNewDriverName] = useState('Mahesh Yadav');
  const [newDriverPhone, setNewDriverPhone] = useState('9826543210');
  const [newDriverDl, setNewDriverDl] = useState('MP09-2018004512');

  // Tab 5: Profile Edit
  const [profileOwner, setProfileOwner] = useState(
    activeTransporter?.contactPerson || 'Rameshwar Patel'
  );
  const [profilePhone, setProfilePhone] = useState(activeTransporter?.phone || '7869121013');
  const [profileAddress, setProfileAddress] = useState(
    activeTransporter?.address || 'E-21, Bakhatawar Ram Nagar, Indore (M.P.)'
  );
  const [currentPass, setCurrentPass] = useState('Password123');
  const [newPass, setNewPass] = useState('Welcome@123');
  const [buyingPkgId, setBuyingPkgId] = useState<string | null>(null);

  useEffect(() => {
    if (activeTransporter) {
      setProfileOwner(activeTransporter.contactPerson || 'Rameshwar Patel');
      setProfilePhone(activeTransporter.phone || '9826012345');
      setProfileAddress(activeTransporter.address || 'Transport Nagar, Indore (M.P.)');
      setLoginMobile(activeTransporter.phone || '9826012345');
    }
  }, [activeTransporter]);

  // Filtered Data for Active Transporter
  const myShipments = shipments.filter((s) => s.transporterId === activeTransporter?.id);
  const activeShipmentsCount = myShipments.filter(
    (s) => s.status !== 'Delivered' && s.status !== 'Cancelled'
  ).length;

  const myVehicles = vehicles.filter(
    (v) => v.transporterId === activeTransporter?.id && v.status !== 'Deactivated'
  );
  const myDrivers = drivers.filter(
    (d) => d.transporterId === activeTransporter?.id && d.status !== 'Deactivated'
  );
  const myCreditLogs = creditLogs.filter((c) => c.transporterId === activeTransporter?.id);

  // Pending & Connected Companies for this Transporter
  const pendingRequests = connectionRequests.filter(
    (r) =>
      r.status === 'Pending' &&
      (r.transporterId === activeTransporter?.id ||
        r.transporterUniqueId.toUpperCase() === uniqueId.toUpperCase() ||
        r.transporterUniqueId === 'TRN-232')
  );

  const approvedRequests = connectionRequests.filter(
    (r) =>
      r.status === 'Connected' &&
      (r.transporterId === activeTransporter?.id ||
        r.transporterUniqueId.toUpperCase() === uniqueId.toUpperCase())
  );

  // Connected companies list (includes primary company + any approved requests)
  const connectedCompaniesList = React.useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; phone: string; address: string; connectedSince: string }
    >();
    const primaryComp = companies.find((c) => c.id === activeTransporter?.companyId) || companies[0];
    if (primaryComp) {
      map.set(primaryComp.id, {
        id: primaryComp.id,
        name: primaryComp.name,
        phone: primaryComp.phone,
        address: primaryComp.address,
        connectedSince: 'Connected Partner',
      });
    }
    approvedRequests.forEach((req) => {
      map.set(req.companyId || req.id, {
        id: req.companyId || req.id,
        name: req.companyName,
        phone: req.companyPhone,
        address: req.companyAddress,
        connectedSince: `Approved (${req.requestedAt})`,
      });
    });
    return Array.from(map.values());
  }, [companies, activeTransporter, approvedRequests]);

  // Handlers
  const handleCopyUniqueId = () => {
    try {
      navigator.clipboard.writeText(uniqueId);
    } catch {
      // ignore
    }
    showToast(`Unique ID ${uniqueId} copied!`);
  };

  const handleShareUniqueId = () => {
    const text = `My Transporter Unique ID is ${uniqueId} (${activeTransporter?.name}). Enter this ID in your Company Panel -> Transporter Network to connect with us.`;
    try {
      navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    showToast('Share message copied for WhatsApp / Call!');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const loginId = loginMobile.trim();
    const res = await apiService.login(loginId, loginPassword);
    if (res.success && res.data?.user) {
      const targetId = res.data.user.transporterId || res.data.user.tenantId;
      if (targetId) {
        setActiveTransporterId(targetId);
      }
      await refreshState();
      setScreenMode('app');
      setBottomTab('home');
      showToast(`Logged in as ${res.data.user.name || 'Transporter'}`);
      return;
    }

    const cleaned = loginMobile.replace(/\D/g, '');
    const matched = transporters.find(
      (t) =>
        t.phone.replace(/\D/g, '').includes(cleaned) ||
        t.loginId?.toLowerCase() === loginId.toLowerCase()
    );
    if (!matched) {
      showToast(res.message || 'Invalid mobile number or password');
      return;
    }
    setActiveTransporterId(matched.id);
    setScreenMode('app');
    setBottomTab('home');
    showToast(`Logged in as ${matched.name}`);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupTransportName || !signupOwnerName || !signupMobile || !signupPassword) {
      showToast('Please fill all required fields');
      return;
    }

    const apiRes = await apiService.registerTransporterMobile({
      transportName: signupTransportName.trim(),
      ownerName: signupOwnerName.trim(),
      phone: signupMobile.trim(),
      gstin: signupGst.trim().toUpperCase(),
      address: signupAddress.trim() || 'Indore, MP',
      pincode: signupPincode.trim() || '452001',
      password: signupPassword,
    });

    if (!apiRes.success) {
      showToast(apiRes.message || 'Registration failed. Please check details.');
      return;
    }

    const createdCode =
      apiRes.data?.uniqueId || apiRes.data?.transporter?.code || `TRN-2026-${1001 + transporters.length}`;
    const createdId = apiRes.data?.transporter?.id;
    if (createdId) {
      setActiveTransporterId(createdId);
    }
    await refreshState();
    setGeneratedSignupCode(createdCode);
    showToast(`Sign Up Successful! Unique ID: ${createdCode}`);
  };

  const handleApproveCompanyRequest = async (reqId: string) => {
    await respondConnectionRequest(reqId, 'Connected');
    showToast('Company Request Approved! Connected successfully.');
  };

  const handleRejectCompanyRequest = async (reqId: string) => {
    await respondConnectionRequest(reqId, 'Rejected');
    showToast('Company Request Rejected.');
  };

  const handleAllocateTruckDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocatingShipment || !selectedTruckId || !selectedDriverId) {
      showToast('Please select both Truck and Driver');
      return;
    }
    const res = allocateShipment(allocatingShipment.id, selectedTruckId, selectedDriverId);
    showToast(res.message);
    if (res.success) {
      setAllocatingShipment(null);
      setSelectedTruckId('');
      setSelectedDriverId('');
    }
  };

  const handleStepStatusUpdate = (shipmentId: string, nextStatus: ShipmentStatus) => {
    const res = updateTransporterShipmentStatus(shipmentId, nextStatus);
    showToast(res.message);
  };

  const handleVerifyOtpAndComplete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpModalShipment) return;
    const code = otpInput.trim() || otpModalShipment.deliveryOtp || '4829';
    if (code.length < 4) {
      showToast('Please enter 4-digit Customer OTP');
      return;
    }
    const res = updateTransporterShipmentStatus(
      otpModalShipment.id,
      'Delivered',
      code,
      otpModalShipment.freightAmount || 0
    );
    showToast(res.message);
    if (res.success) {
      setOtpModalShipment(null);
      setOtpInput('');
    }
  };

  const handleAddTruckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTruckNo.trim() || !activeTransporter) return;
    const res = registerVehicle({
      regNumber: newTruckNo.trim().toUpperCase(),
      truckType: newTruckType,
      capacityMt: Number(newTruckCap) || 18,
      fitnessExpiry: '2027-12-31',
      transporterId: activeTransporter.id,
      transporterName: activeTransporter.name,
    });
    showToast(res.message);
    if (res.success) {
      setNewTruckNo('');
      setShowAddTruckModal(false);
    }
  };

  const handleAddDriverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverName.trim() || !newDriverPhone.trim() || !newDriverDl.trim() || !activeTransporter)
      return;
    const res = registerDriver({
      name: newDriverName.trim(),
      phone: newDriverPhone.trim(),
      dlNumber: newDriverDl.trim().toUpperCase(),
      dlExpiry: '2028-06-30',
      experienceYears: 5,
      transporterId: activeTransporter.id,
      transporterName: activeTransporter.name,
    });
    showToast(res.message);
    if (res.success) {
      setNewDriverName('');
      setNewDriverPhone('');
      setNewDriverDl('');
      setShowAddDriverModal(false);
    }
  };

  const handleBuyPackage = async (
    pkg: BillingPackage,
    mode: 'iframe' | 'redirect' = 'iframe'
  ) => {
    if (!activeTransporter) return;
    setBuyingPkgId(pkg.id);

    try {
      await openPhonePePayment({
        amount: pkg.price,
        type: 'package_purchase',
        packageId: pkg.id,
        transporterId: activeTransporter.id,
        description: `${pkg.name} (${pkg.credits} LR Bill Credits)`,
        mode,
        notes: {
          type: 'package_purchase',
          packageId: pkg.id,
          packageName: pkg.name,
          credits: String(pkg.credits),
          transporterId: activeTransporter.id,
        },
        onSuccess: async (res) => {
          await refreshState();
          setBuyingPkgId(null);
          setPaymentReceipt({
            packageName: pkg.name,
            credits: pkg.credits,
            amount: pkg.price,
            paymentId: res.transactionId,
            orderId: res.phonepeOrderId || res.merchantOrderId,
            balanceAfter: res.balanceAfter,
          });
          showToast(`${pkg.name} Activated via PhonePe! +${pkg.credits} Credits added.`);
        },
        onError: (errMsg: string) => {
          setBuyingPkgId(null);
          showToast(errMsg || 'PhonePe payment failed. Please try again.');
        },
        onDismiss: () => {
          setBuyingPkgId(null);
        },
      });
    } catch (err: any) {
      setBuyingPkgId(null);
      showToast(err?.message || 'Unable to process PhonePe payment.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-start py-4 px-3 sm:px-6 select-none">
      {/* Top Simulator Bar (Switch Transporter / View Auth Screen / Switch to Company or SaaS Panel) */}
      <div className="w-full max-w-4xl bg-slate-800/90 border border-slate-700 rounded-2xl px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-white shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="bg-white rounded-lg px-2 py-1 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
              alt="ProofTrack"
              className="h-6 w-auto object-contain"
            />
          </div>
          <div>
            <span className="font-bold text-white block leading-none">
              Transporter Mobile Application View
            </span>
            <span className="text-[10px] text-slate-400">
              {activeTransporter?.name} • ID: <strong className="text-emerald-400 font-mono">{uniqueId}</strong>
            </span>
          </div>
        </div>

        {/* Quick Screen Mode Toggle (1. Auth Screens vs 2. 5-Tab App) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-900 p-1 rounded-xl border border-slate-700 flex items-center">
            <button
              onClick={() => {
                setGeneratedSignupCode(null);
                setScreenMode('auth');
              }}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                screenMode === 'auth'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              📱 1. Auth (Sign Up / Login)
            </button>
            <button
              onClick={() => setScreenMode('app')}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                screenMode === 'app'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🗂️ 2. App (5 Bottom Tabs)
            </button>
          </div>

          <select
            value={activeTransporter?.id || ''}
            onChange={(e) => setActiveTransporterId(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-white text-[11px] font-semibold rounded-xl px-2.5 py-1.5 focus:outline-none"
            title="Switch Active Transporter"
          >
            {transporters.map((t, i) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code || `TRN-2026-${1001 + i}`})
              </option>
            ))}
          </select>

          <button
            onClick={() => setActiveRole('company_manager')}
            className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-[11px] font-semibold cursor-pointer"
          >
            Company Panel →
          </button>
          <button
            onClick={() => setActiveRole('super_admin')}
            className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-[11px] font-semibold cursor-pointer"
          >
            SaaS Panel →
          </button>
        </div>
      </div>

      {/* MOBILE PHONE FRAME */}
      <div className="w-full max-w-[430px] bg-slate-50 rounded-[40px] border-[8px] border-slate-800 shadow-2xl overflow-hidden flex flex-col h-[810px] relative">
        {/* Phone Top Status Bar */}
        <div className="bg-slate-900 text-white px-6 pt-2 pb-2 flex items-center justify-between text-[11px] font-semibold shrink-0">
          <span>9:41</span>
          <div className="w-24 h-4 bg-black rounded-full mx-auto" />
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <span className="bg-emerald-500 text-slate-950 px-1 rounded text-[9px] font-black">
              100%
            </span>
          </div>
        </div>

        {/* Toast Inside Phone */}
        {toastMsg && (
          <div className="absolute top-14 left-4 right-4 z-50 bg-emerald-600 text-white px-3.5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{toastMsg}</span>
          </div>
        )}

        {/* =========================================================
            SCREEN 1: AUTH SCREENS (LOGIN & SIGN UP)
           ========================================================= */}
        {screenMode === 'auth' ? (
          <div className="flex-1 overflow-y-auto bg-white flex flex-col justify-between p-5">
            <div className="space-y-5">
              {/* App Brand Header */}
              <div className="text-center pt-2">
                <div className="inline-flex items-center justify-center bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-2 mx-auto shadow-xs mb-2.5">
                  <img
                    src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                    alt="ProofTrack"
                    className="h-12 w-auto object-contain"
                  />
                </div>
                <h1 className="text-lg font-black text-slate-900">ProofTrack Transporter App</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sign up to get your Unique ID & connect with Logistics Companies
                </p>
              </div>

              {/* Login / Sign Up Switch Tabs */}
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setGeneratedSignupCode(null);
                  }}
                  className={`py-2.5 rounded-lg transition-all cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('signup');
                    setGeneratedSignupCode(null);
                  }}
                  className={`py-2.5 rounded-lg transition-all cursor-pointer ${
                    authTab === 'signup'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Sign Up (New)
                </button>
              </div>

              {/* LOGIN FORM */}
              {authTab === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs pt-1">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Contact Number (Mobile) *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        placeholder="Enter 10-digit Mobile Number"
                        value={loginMobile}
                        onChange={(e) => setLoginMobile(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Password *</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="password"
                        required
                        placeholder="Enter Password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Login to Transporter App</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1">
                    <p className="text-[11px] text-slate-500">
                      Don't have a Transporter account yet?
                    </p>
                    <button
                      type="button"
                      onClick={() => setAuthTab('signup')}
                      className="text-emerald-700 font-bold underline cursor-pointer text-xs"
                    >
                      Create Account & Get Unique ID
                    </button>
                  </div>
                </form>
              )}

              {/* SIGN UP FORM */}
              {authTab === 'signup' && !generatedSignupCode && (
                <form onSubmit={handleSignupSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Transport Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Shree Mahakal Transport"
                      value={signupTransportName}
                      onChange={(e) => setSignupTransportName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Owner Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rajesh Patel"
                        value={signupOwnerName}
                        onChange={(e) => setSignupOwnerName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Contact Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="10-digit Mobile"
                        value={signupMobile}
                        onChange={(e) => setSignupMobile(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">GST Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 23AABCU9603R1ZP"
                      value={signupGst}
                      onChange={(e) => setSignupGst(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Address *</label>
                      <input
                        type="text"
                        required
                        placeholder="Transport Nagar, Indore"
                        value={signupAddress}
                        onChange={(e) => setSignupAddress(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pincode *</label>
                      <input
                        type="text"
                        required
                        placeholder="452001"
                        value={signupPincode}
                        onChange={(e) => setSignupPincode(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Create Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Minimum 6 characters"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-colors cursor-pointer"
                  >
                    Sign Up & Generate Unique ID
                  </button>
                </form>
              )}

              {/* SIGN UP SUCCESS: UNIQUE ID GENERATED CARD */}
              {authTab === 'signup' && generatedSignupCode && (
                <div className="p-5 bg-emerald-50 border-2 border-emerald-500 rounded-2xl text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Account Registered Successfully!
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">
                      Your Transporter Unique ID
                    </h3>
                  </div>

                  <div className="bg-white border border-emerald-300 rounded-xl py-3 px-4 font-mono text-xl font-black text-emerald-800 tracking-wider">
                    {generatedSignupCode}
                  </div>

                  <p className="text-[11px] text-slate-600">
                    Share this Unique ID with any Logistics Company so they can send you a connection request.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setScreenMode('app');
                      setBottomTab('home');
                    }}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md cursor-pointer"
                  >
                    Continue to App Dashboard →
                  </button>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-2">
              <img
                src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                alt="ProofTrack"
                className="h-5 w-auto object-contain opacity-80"
              />
              <span className="text-[11px] text-slate-400 font-medium">
                Transporter Mobile App v2.4
              </span>
            </div>
          </div>
        ) : (
          /* =========================================================
              LOGGED-IN MOBILE APP (TOP APP HEADER + 5 BOTTOM TABS)
             ========================================================= */
          <>
            {/* Mobile App Header */}
            <div className="bg-white border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-2 py-1 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                    alt="ProofTrack"
                    className="h-7 w-auto object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs font-black text-slate-900 truncate">
                    {activeTransporter?.name || 'Transporter'}
                  </h2>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <button
                      type="button"
                      onClick={handleCopyUniqueId}
                      className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                      title="Tap to copy Unique ID"
                    >
                      {uniqueId}
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      • {activeTransporter?.creditsRemaining ?? 0} Credits
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => {
                    setBottomTab('companies');
                    setCompanySubTab('pending');
                  }}
                  className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="Company Requests"
                >
                  <Bell className="w-4 h-4" />
                  {pendingRequests.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                      {pendingRequests.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setScreenMode('auth')}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                  title="Logout to Auth Screen"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Tab Content Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* ---------------------------------------------------------
                  TAB 1: HOME / DASHBOARD (SIMPLE: ASSIGNED & DELIVERED SHIPMENTS)
                 --------------------------------------------------------- */}
              {bottomTab === 'home' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <div>
                      <h2 className="text-sm font-black text-slate-900 tracking-tight">
                        Consignments
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Assigned LR consignments & fleet dispatch
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-200/80 text-slate-800 font-mono text-[11px] font-bold">
                      Total: {myShipments.length}
                    </span>
                  </div>

                  {myShipments.length > 0 ? (
                    myShipments.map((shp) => {
                      const isDelivered = shp.status === 'Delivered';
                      const needsTruck = !shp.assignedVehicleReg && !isDelivered;
                      const shipAmt =
                        shp.freightAmount && shp.freightAmount > 0 ? shp.freightAmount : 0;

                      return (
                        <div
                          key={shp.id}
                          className={`bg-white rounded-2xl border border-slate-200 border-l-4 ${
                            isDelivered ? 'border-l-emerald-500' : 'border-l-indigo-600'
                          } p-3.5 shadow-xs space-y-2.5 text-xs transition-all hover:shadow-md`}
                        >
                          {/* Row 1: LR Number, Company Name & Status Pill */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-black text-slate-900 text-xs">
                                  {shp.lrNumber}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  • {shp.lrDate || shp.createdAt}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 mt-0.5 text-[11px] font-bold text-emerald-800 truncate">
                                <Building2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span className="truncate">
                                  {shp.companyName || 'Apex Cargo & Freight Corp'}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                                isDelivered
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}
                            >
                              {shp.status}
                            </span>
                          </div>

                          {/* Row 2: Visual Route & Billing Strip */}
                          <div className="bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-extrabold text-slate-900 text-xs">
                              <span>{shp.origin}</span>
                              <span className="text-emerald-600 font-mono text-[10px]">
                                ──🚛──►
                              </span>
                              <span>{shp.destination}</span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-semibold text-slate-500">
                                {shp.packagesText || `${shp.packageCount} Pkgs`}
                              </span>
                              {shp.tbbText === 'Paid' ? (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-100/80 text-emerald-800 font-mono font-bold text-[10px]">
                                  Paid • ₹{shipAmt.toLocaleString('en-IN')}
                                </span>
                              ) : shp.tbbText === 'To Pay' ? (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100/80 text-amber-900 font-mono font-bold text-[10px]">
                                  To Pay • ₹{shipAmt.toLocaleString('en-IN')}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-100/70 text-indigo-800 font-bold text-[10px]">
                                  To Be Billed
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Row 3: Truck Info & Centered Popup Trigger */}
                          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="text-slate-600 truncate">
                                {shp.assignedVehicleReg ? (
                                  <strong className="font-mono text-slate-900">
                                    {shp.assignedVehicleReg} ({shp.assignedDriverName})
                                  </strong>
                                ) : (
                                  <span className="text-amber-700 font-semibold">
                                    Truck Not Assigned
                                  </span>
                                )}
                              </span>
                            </div>

                            {!isDelivered && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAllocatingShipment(shp);
                                  setSelectedTruckId(
                                    shp.assignedVehicleId || myVehicles[0]?.id || ''
                                  );
                                  setSelectedDriverId(
                                    shp.assignedDriverId || myDrivers[0]?.id || ''
                                  );
                                }}
                                className={`px-3 py-1.5 rounded-xl font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs transition-colors ${
                                  needsTruck
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                                }`}
                              >
                                <Truck className="w-3 h-3" />
                                {needsTruck ? 'Assign Truck & Driver' : 'Change Fleet'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 py-8 text-center text-xs text-slate-400">
                      No shipments assigned yet.
                    </div>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------------
                  TAB 2: COMPANIES & REQUESTS (MULTI-COMPANY CONNECTION)
                 --------------------------------------------------------- */}
              {bottomTab === 'companies' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-sm font-black text-slate-900">
                      Companies & Requests
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Approve company connection requests & view connected companies
                    </p>
                  </div>

                  {/* 2 Simple Sections Toggle */}
                  <div className="grid grid-cols-2 bg-slate-200/70 p-1 rounded-xl text-xs font-bold">
                    <button
                      onClick={() => setCompanySubTab('pending')}
                      className={`py-2 rounded-lg transition-all cursor-pointer ${
                        companySubTab === 'pending'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Pending Requests ({pendingRequests.length})
                    </button>
                    <button
                      onClick={() => setCompanySubTab('connected')}
                      className={`py-2 rounded-lg transition-all cursor-pointer ${
                        companySubTab === 'connected'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      My Connected ({connectedCompaniesList.length})
                    </button>
                  </div>

                  {/* Section 1: Pending Requests */}
                  {companySubTab === 'pending' && (
                    <div className="space-y-3">
                      {pendingRequests.length > 0 ? (
                        pendingRequests.map((req) => (
                          <div
                            key={req.id}
                            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                  New Connection Request
                                </span>
                                <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                                  {req.companyName}
                                </h3>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {req.companyAddress}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono font-bold text-xs shadow-2xs">
                                <Phone className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600/20" />
                                {req.companyPhone}
                              </span>
                              <span className="font-mono font-bold text-slate-800">
                                ID Used: {req.transporterUniqueId}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                              <button
                                onClick={() => handleRejectCompanyRequest(req.id)}
                                className="py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                              <button
                                onClick={() => handleApproveCompanyRequest(req.id)}
                                className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-xs font-bold text-slate-700">
                            No Pending Company Requests
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Share your Unique ID ({uniqueId}) with companies so they can send a connection request.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Section 2: My Connected Companies */}
                  {companySubTab === 'connected' && (
                    <div className="space-y-3">
                      {connectedCompaniesList.map((comp, idx) => {
                        const matchedCompObj =
                          companies.find((c) => c.id === comp.id || c.name === comp.name) ||
                          companies[0];
                        const compShipments = myShipments.filter(
                          (s) =>
                            !s.companyId ||
                            s.companyId === comp.id ||
                            s.companyName === comp.name
                        );
                        const compDelivered = compShipments.filter((s) => s.status === 'Delivered');
                        const compDeliveredTotal = compDelivered.reduce(
                          (sum, s) =>
                            sum + (s.freightAmount && s.freightAmount > 0 ? s.freightAmount : 0),
                          0
                        );

                        return (
                          <div
                            key={comp.id || idx}
                            className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-slate-900 block truncate">
                                  {comp.name}
                                </span>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {comp.address}
                                </p>
                                <div className="mt-2">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono font-bold text-xs shadow-2xs">
                                    <Phone className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600/20" />
                                    {comp.phone}
                                  </span>
                                </div>
                              </div>
                              <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                                Connected
                              </span>
                            </div>

                            {/* Automatic Delivered Shipments & Tax Invoice Strip */}
                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/80 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-2xl">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                  Delivered Shipments ({compDelivered.length})
                                </span>
                                <span className="text-xs font-mono font-black text-slate-900">
                                  Total: ₹{compDeliveredTotal.toLocaleString('en-IN')}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setTaxInvoiceCompany(
                                    matchedCompObj || {
                                      id: comp.id,
                                      name: comp.name,
                                      ownerName: 'Company Manager',
                                      gstin: '',
                                      regFee: 25000,
                                      paymentStatus: 'Paid',
                                      transportersCount: 1,
                                      erpStatus: 'Connected',
                                      status: 'Active',
                                      email: '',
                                      phone: comp.phone,
                                      address: comp.address,
                                      createdAt: '2026-04-01',
                                    }
                                  )
                                }
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" /> View / Download ({compDelivered.length})
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------------
                  TAB 3: SHIPMENTS (MAIN WORKING TAB)
                 --------------------------------------------------------- */}
              {bottomTab === 'shipments' && (
                <div className="space-y-3.5">
                  <div>
                    <h2 className="text-sm font-black text-slate-900">
                      Assigned Shipments
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Assign Truck & Driver, update status & verify OTP delivery
                    </p>
                  </div>

                  {/* Consolidated Delivered Shipments Tax Invoice Summary Card */}
                  {(() => {
                    const deliveredList = myShipments.filter((s) => s.status === 'Delivered');
                    const totalAmount = deliveredList.reduce(
                      (sum, s) =>
                        sum + (s.freightAmount && s.freightAmount > 0 ? s.freightAmount : 0),
                      0
                    );
                    const primaryComp =
                      companies.find((c) => c.id === activeTransporter?.companyId) || companies[0];

                    return (
                      <div className="bg-slate-900 text-white rounded-2xl p-3.5 flex items-center justify-between gap-2 shadow-sm">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                            Delivered Shipments Statement ({deliveredList.length})
                          </span>
                          <span className="text-sm font-mono font-black text-white">
                            Total Amount: ₹{totalAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => primaryComp && setTaxInvoiceCompany(primaryComp)}
                          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                        >
                          <FileText className="w-3.5 h-3.5" /> View / Download ({deliveredList.length})
                        </button>
                      </div>
                    );
                  })()}

                  {myShipments.length > 0 ? (
                    myShipments.map((shp) => {
                      const isAllocated =
                        shp.status === 'Allocated' || shp.status === 'Allocated to Transporter';
                      const isPickedUp = shp.status === 'Picked Up';
                      const isInTransit = shp.status === 'In Transit';
                      const isOutForDelivery = shp.status === 'Out for Delivery';
                      const isDelivered = shp.status === 'Delivered';

                      const needsTruck = !shp.assignedVehicleReg && !isDelivered;
                      const shipAmt =
                        shp.freightAmount && shp.freightAmount > 0 ? shp.freightAmount : 0;

                      return (
                        <div
                          key={shp.id}
                          className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-3 text-xs"
                        >
                          {/* Top Row: LR Number + Company + Status */}
                          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                            <div>
                              <span className="font-mono font-black text-slate-900 text-xs block">
                                {shp.lrNumber}
                              </span>
                              <span className="text-[11px] font-semibold text-emerald-800">
                                Company: {shp.companyName || 'Apex Cargo & Freight Corp'}
                              </span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                                isDelivered
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {shp.status}
                            </span>
                          </div>

                          {/* Route & Cargo Details */}
                          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[11px]">
                            <div>
                              <span className="text-slate-400 block text-[10px]">Route</span>
                              <span className="font-bold text-slate-900">
                                {shp.origin} → {shp.destination}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">
                                Freight Status
                              </span>
                              {shp.tbbText === 'Paid' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[11px]">
                                  Paid • ₹{shipAmt.toLocaleString('en-IN')}
                                </span>
                              ) : shp.tbbText === 'To Pay' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-mono font-bold text-[11px]">
                                  To Pay • ₹{shipAmt.toLocaleString('en-IN')}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px]">
                                  To Be Billed
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">Truck & Driver</span>
                              <span className="font-mono font-semibold text-slate-800">
                                {shp.assignedVehicleReg
                                  ? `${shp.assignedVehicleReg} (${shp.assignedDriverName})`
                                  : 'Not Assigned'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">
                                Customer OTP (Demo)
                              </span>
                              <span className="font-mono font-bold text-emerald-700">
                                {shp.deliveryOtp || '4829'}
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons According to Step (Delivered = Completed & End) */}
                          <div className="pt-0.5 space-y-2">
                            {needsTruck ? (
                              <button
                                onClick={() => {
                                  setAllocatingShipment(shp);
                                  setSelectedTruckId(myVehicles[0]?.id || '');
                                  setSelectedDriverId(myDrivers[0]?.id || '');
                                }}
                                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <Truck className="w-3.5 h-3.5" /> Assign Truck & Driver
                              </button>
                            ) : (
                              <>
                                {!isDelivered && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAllocatingShipment(shp);
                                      setSelectedTruckId(
                                        shp.assignedVehicleId || myVehicles[0]?.id || ''
                                      );
                                      setSelectedDriverId(
                                        shp.assignedDriverId || myDrivers[0]?.id || ''
                                      );
                                    }}
                                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl font-bold text-[11px] cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <Truck className="w-3.5 h-3.5 text-emerald-600" /> Change Assigned
                                    Truck / Driver
                                  </button>
                                )}

                                {isAllocated ? (
                                  <button
                                    onClick={() => handleStepStatusUpdate(shp.id, 'Picked Up')}
                                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer"
                                  >
                                    📦 Mark as Picked Up
                                  </button>
                                ) : isPickedUp ? (
                                  <button
                                    onClick={() => handleStepStatusUpdate(shp.id, 'In Transit')}
                                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer"
                                  >
                                    🚛 Mark as In Transit
                                  </button>
                                ) : isInTransit ? (
                                  <button
                                    onClick={() =>
                                      handleStepStatusUpdate(shp.id, 'Out for Delivery')
                                    }
                                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer"
                                  >
                                    🛵 Mark Out for Delivery
                                  </button>
                                ) : isOutForDelivery ? (
                                  <button
                                    onClick={() => {
                                      setOtpModalShipment(shp);
                                      setOtpInput(shp.deliveryOtp || '4829');
                                    }}
                                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                  >
                                    <KeyRound className="w-3.5 h-3.5" /> Enter OTP & Complete
                                    Delivery
                                  </button>
                                ) : isDelivered ? (
                                  <div className="w-full py-2.5 px-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>Delivered & Completed</span>
                                  </div>
                                ) : null}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                      No shipments assigned yet.
                    </div>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------------
                  TAB 4: MY FLEET (VEHICLES & DRIVERS)
                 --------------------------------------------------------- */}
              {bottomTab === 'fleet' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-black text-slate-900">
                        My Fleet (Vehicles & Drivers)
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Add and manage your trucks & drivers
                      </p>
                    </div>
                    {fleetSubTab === 'trucks' ? (
                      <button
                        onClick={() => setShowAddTruckModal(true)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Truck
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAddDriverModal(true)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Driver
                      </button>
                    )}
                  </div>

                  {/* Fleet Sub-tabs */}
                  <div className="grid grid-cols-2 bg-slate-200/70 p-1 rounded-xl text-xs font-bold">
                    <button
                      onClick={() => setFleetSubTab('trucks')}
                      className={`py-2 rounded-lg transition-all cursor-pointer ${
                        fleetSubTab === 'trucks'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      My Trucks ({myVehicles.length})
                    </button>
                    <button
                      onClick={() => setFleetSubTab('drivers')}
                      className={`py-2 rounded-lg transition-all cursor-pointer ${
                        fleetSubTab === 'drivers'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      My Drivers ({myDrivers.length})
                    </button>
                  </div>

                  {/* My Trucks List */}
                  {fleetSubTab === 'trucks' && (
                    <div className="space-y-2.5">
                      {myVehicles.map((veh) => (
                        <div
                          key={veh.id}
                          className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between text-xs shadow-2xs"
                        >
                          <div>
                            <span className="font-mono font-black text-slate-900 text-sm block">
                              {veh.regNumber}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {veh.truckType} • {veh.capacityMt} MT
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${
                              veh.status === 'On Trip'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {veh.status === 'On Trip' ? 'On Trip' : 'Available'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* My Drivers List */}
                  {fleetSubTab === 'drivers' && (
                    <div className="space-y-2.5">
                      {myDrivers.map((drv) => (
                        <div
                          key={drv.id}
                          className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between text-xs shadow-2xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900 text-sm block">
                              {drv.name}
                            </span>
                            <span className="text-[11px] font-mono text-slate-600 block mt-0.5">
                              📞 {drv.phone} • DL: {drv.dlNumber}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${
                              drv.status === 'On Trip'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {drv.status === 'On Trip' ? 'On Trip' : 'Available'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------------
                  TAB 5: PACKAGES, WALLET & PROFILE
                 --------------------------------------------------------- */}
              {bottomTab === 'wallet' && (
                <div className="space-y-4">
                  {/* Top Wallet Balance Strip */}
                  <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-bold">
                        Available LR Bill Credits
                      </span>
                      <span className="text-2xl font-black font-mono text-emerald-400">
                        {activeTransporter?.creditsRemaining ?? 0} Credits
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Unique ID</span>
                      <span className="font-mono font-bold text-xs text-white">{uniqueId}</span>
                    </div>
                  </div>

                  {/* 3 Sub-sections Pills */}
                  <div className="grid grid-cols-3 bg-slate-200/70 p-1 rounded-xl text-[11px] font-bold text-center">
                    <button
                      onClick={() => setWalletSubTab('packages')}
                      className={`py-1.5 rounded-lg cursor-pointer ${
                        walletSubTab === 'packages'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Packages
                    </button>
                    <button
                      onClick={() => setWalletSubTab('history')}
                      className={`py-1.5 rounded-lg cursor-pointer ${
                        walletSubTab === 'history'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      History
                    </button>
                    <button
                      onClick={() => setWalletSubTab('profile')}
                      className={`py-1.5 rounded-lg cursor-pointer ${
                        walletSubTab === 'profile'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Profile
                    </button>
                  </div>

                  {/* 1. Buy Package / Recharge Credits */}
                  {walletSubTab === 'packages' && (
                    <div className="space-y-3">
                      {billingPackages
                        .filter((p) => p.status === 'Active')
                        .map((pkg) => (
                          <div
                            key={pkg.id}
                            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex items-center justify-between gap-3"
                          >
                            <div>
                              <span className="text-xs font-black text-slate-900 block">
                                {pkg.name}
                              </span>
                              <span className="text-sm font-mono font-bold text-emerald-700">
                                {pkg.credits} LR Credits
                              </span>
                              <span className="text-[11px] text-slate-500 block">
                                Validity: {pkg.validityDays} Days
                              </span>
                            </div>
                            <button
                              onClick={() => setConfirmingPackage(pkg)}
                              disabled={buyingPkgId === pkg.id}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer shrink-0"
                            >
                              {buyingPkgId === pkg.id
                                ? 'Processing...'
                                : `Buy ₹${pkg.price.toLocaleString('en-IN')}`}
                            </button>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* 2. Credit History */}
                  {walletSubTab === 'history' && (
                    <div className="space-y-2.5">
                      {myCreditLogs.length > 0 ? (
                        myCreditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="bg-white rounded-2xl border border-slate-200 p-3 text-xs flex items-center justify-between"
                          >
                            <div>
                              <span className="font-mono font-bold text-slate-900 block">
                                {log.lrNumber}
                              </span>
                              <span className="text-[11px] text-slate-500 block">
                                {log.description}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {log.date}
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              {log.deducted > 0 ? (
                                <span className="font-mono font-bold text-rose-600 block">
                                  -{log.deducted} Cr
                                </span>
                              ) : (
                                <span className="font-mono font-bold text-emerald-600 block">
                                  +{log.refunded} Cr
                                </span>
                              )}
                              <span className="text-[10px] text-slate-500 font-mono">
                                Bal: {log.balanceAfter}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-400">
                          No credit history found.
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. My Profile & Password Change */}
                  {walletSubTab === 'profile' && (
                    <div className="space-y-3 text-xs">
                      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <img
                              src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                              alt="ProofTrack"
                              className="h-6 w-auto object-contain"
                            />
                            <span className="font-bold text-slate-900">My Profile Details</span>
                          </div>
                          <span className="font-mono font-bold text-emerald-700">{uniqueId}</span>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Transport Name
                          </label>
                          <input
                            type="text"
                            disabled
                            value={activeTransporter?.name || ''}
                            className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-semibold text-slate-700"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Owner Name
                            </label>
                            <input
                              type="text"
                              value={profileOwner}
                              onChange={(e) => setProfileOwner(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Mobile Number
                            </label>
                            <input
                              type="text"
                              value={profilePhone}
                              onChange={(e) => setProfilePhone(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Address
                          </label>
                          <input
                            type="text"
                            value={profileAddress}
                            onChange={(e) => setProfileAddress(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <button
                          onClick={() => {
                            if (!activeTransporter) return;
                            updateTransporterProfile(activeTransporter.id, {
                              contactPerson: profileOwner,
                              phone: profilePhone,
                              address: profileAddress,
                            });
                            showToast('Profile updated successfully!');
                          }}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                        >
                          Save Profile
                        </button>
                      </div>

                      {/* Password Change Box */}
                      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                        <span className="font-bold text-slate-900 block">Change Password</span>
                        <input
                          type="password"
                          placeholder="Current Password"
                          value={currentPass}
                          onChange={(e) => setCurrentPass(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                        />
                        <input
                          type="password"
                          placeholder="New Password"
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                        />
                        <button
                          onClick={() => {
                            if (!activeTransporter || !newPass) return;
                            changePassword(
                              activeTransporter.id,
                              currentPass || activeTransporter.password || 'Password123',
                              newPass
                            );
                            setCurrentPass('');
                            setNewPass('');
                            showToast('Password updated successfully!');
                          }}
                          className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer"
                        >
                          Update Password
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* =========================================================
                5 BOTTOM NAVIGATION TABS
               ========================================================= */}
            <div className="bg-white border-t border-slate-200 px-2 py-2 grid grid-cols-5 gap-1 shrink-0">
              <button
                onClick={() => setBottomTab('home')}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  bottomTab === 'home' ? 'text-emerald-600 font-bold' : 'text-slate-400'
                }`}
              >
                <Home className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">Home</span>
              </button>

              <button
                onClick={() => setBottomTab('companies')}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  bottomTab === 'companies' ? 'text-emerald-600 font-bold' : 'text-slate-400'
                }`}
              >
                <Building2 className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">Companies</span>
                {pendingRequests.length > 0 && (
                  <span className="absolute top-1 right-4 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>

              <button
                onClick={() => setBottomTab('shipments')}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  bottomTab === 'shipments' ? 'text-emerald-600 font-bold' : 'text-slate-400'
                }`}
              >
                <Package className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">Shipments</span>
              </button>

              <button
                onClick={() => setBottomTab('fleet')}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  bottomTab === 'fleet' ? 'text-emerald-600 font-bold' : 'text-slate-400'
                }`}
              >
                <Truck className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">My Fleet</span>
              </button>

              <button
                onClick={() => setBottomTab('wallet')}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  bottomTab === 'wallet' ? 'text-emerald-600 font-bold' : 'text-slate-400'
                }`}
              >
                <Wallet className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">Wallet</span>
              </button>
            </div>
          </>
        )}

        {/* =========================================================
            IN-APP MODALS (ASSIGN TRUCK/DRIVER, OTP VERIFY, ADD FLEET)
           ========================================================= */}

        {/* 1. Assign Truck & Driver Modal (Centered Compact Form) */}
        {allocatingShipment && (
          <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center z-40 p-5">
            <div className="bg-white w-full rounded-3xl p-4 space-y-3 text-xs shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Assign Truck & Driver</h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {allocatingShipment.lrNumber} ({allocatingShipment.origin} →{' '}
                    {allocatingShipment.destination})
                  </p>
                </div>
                <button
                  onClick={() => setAllocatingShipment(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAllocateTruckDriver} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Vehicle *</label>
                  <select
                    value={selectedTruckId}
                    onChange={(e) => setSelectedTruckId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900"
                  >
                    {myVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.regNumber} ({v.truckType} - {v.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Driver *</label>
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900"
                  >
                    {myDrivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.phone} - {d.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAllocatingShipment(null)}
                    className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Assign Fleet
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 2. Customer OTP Delivery Modal (Centered) */}
        {otpModalShipment && (
          <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center z-40 p-5">
            <div className="bg-white w-full rounded-3xl p-4 space-y-3 text-xs shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Customer OTP Verification
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {otpModalShipment.lrNumber} • Consignee: {otpModalShipment.consigneeName}
                  </p>
                </div>
                <button
                  onClick={() => setOtpModalShipment(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleVerifyOtpAndComplete} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Enter 4-Digit Customer Delivery OTP *
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    required
                    placeholder="e.g. 4829"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-center text-xl font-black tracking-widest text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Verify OTP & Complete Delivery
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 3. Add Truck Modal (Centered) */}
        {showAddTruckModal && (
          <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center z-40 p-5">
            <div className="bg-white w-full rounded-3xl p-4 space-y-3 text-xs shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-black text-slate-900">Add New Truck</h3>
                <button
                  onClick={() => setShowAddTruckModal(false)}
                  className="p-1 rounded-lg text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddTruckSubmit} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Vehicle Number (Reg. No.) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MP-09-HH-4521"
                    value={newTruckNo}
                    onChange={(e) => setNewTruckNo(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Truck Type *</label>
                    <select
                      value={newTruckType}
                      onChange={(e) => setNewTruckType(e.target.value as Vehicle['truckType'])}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    >
                      <option value="32ft Multi-Axle">32ft Multi-Axle</option>
                      <option value="20ft Container">20ft Container</option>
                      <option value="24ft Taurus">24ft Taurus</option>
                      <option value="Open Trailer">Open Trailer</option>
                      <option value="Light Commercial">Light Commercial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Capacity (MT) *</label>
                    <input
                      type="number"
                      required
                      value={newTruckCap}
                      onChange={(e) => setNewTruckCap(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Save Truck
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 4. Add Driver Modal (Centered) */}
        {showAddDriverModal && (
          <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center z-40 p-5">
            <div className="bg-white w-full rounded-3xl p-4 space-y-3 text-xs shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-black text-slate-900">Add New Driver</h3>
                <button
                  onClick={() => setShowAddDriverModal(false)}
                  className="p-1 rounded-lg text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddDriverSubmit} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Driver Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mahesh Yadav"
                    value={newDriverName}
                    onChange={(e) => setNewDriverName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit Mobile"
                    value={newDriverPhone}
                    onChange={(e) => setNewDriverPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Driving License (DL) Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MP09-2018004512"
                    value={newDriverDl}
                    onChange={(e) => setNewDriverDl(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Save Driver
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 5. Confirm Your Package Popup Modal (Tab 5 Wallet) */}
        {confirmingPackage && (
          <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center z-40 p-5">
            <div className="bg-white w-full rounded-3xl p-5 space-y-4 text-xs shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Confirm Your Package</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Review package details before adding LR credits
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmingPackage(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Package Name</span>
                  <span className="font-bold text-slate-900">{confirmingPackage.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">LR Bill Credits</span>
                  <span className="font-mono font-bold text-emerald-700">
                    +{confirmingPackage.credits} Credits
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Validity</span>
                  <span className="font-semibold text-slate-800">
                    {confirmingPackage.validityDays} Days
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-700">Total Amount</span>
                  <span className="text-base font-mono font-black text-slate-900">
                    ₹{confirmingPackage.price.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={Boolean(buyingPkgId)}
                  onClick={() => {
                    const pkg = confirmingPackage;
                    setConfirmingPackage(null);
                    handleBuyPackage(pkg, 'iframe');
                  }}
                  className="w-full py-2.5 bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Pay ₹{confirmingPackage.price.toLocaleString('en-IN')} via PhonePe
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={Boolean(buyingPkgId)}
                    onClick={() => {
                      const pkg = confirmingPackage;
                      setConfirmingPackage(null);
                      handleBuyPackage(pkg, 'redirect');
                    }}
                    className="py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl font-bold text-[11px] cursor-pointer"
                  >
                    PhonePe Full Page
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingPackage(null)}
                    className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. Verified PhonePe Payment Receipt Modal */}
        {paymentReceipt && (
          <div className="absolute inset-0 bg-slate-900/65 flex items-center justify-center z-50 p-5">
            <div className="bg-white w-full rounded-3xl p-5 space-y-4 text-xs shadow-2xl border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full">
                  PhonePe Verified & Synced
                </span>
                <h3 className="text-sm font-black text-slate-900 mt-1.5">
                  Package Activated!
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {paymentReceipt.packageName} (+{paymentReceipt.credits} LR Credits)
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-left space-y-2 font-mono text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-sans">PhonePe Txn ID:</span>
                  <span className="font-bold text-purple-700 break-all">
                    {paymentReceipt.paymentId}
                  </span>
                </div>
                {paymentReceipt.orderId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 font-sans">Order ID:</span>
                    <span className="font-bold text-slate-800 break-all">
                      {paymentReceipt.orderId}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-sans">Amount Paid:</span>
                  <span className="font-bold text-emerald-700">
                    ₹{paymentReceipt.amount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200">
                  <span className="text-slate-500 font-sans">New Balance:</span>
                  <span className="font-black text-slate-900">
                    {paymentReceipt.balanceAfter ?? activeTransporter?.creditsRemaining ?? 0} Credits
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPaymentReceipt(null)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Automatic Delivered Shipments Consolidated Tax Invoice Modal */}
      {taxInvoiceCompany && activeTransporter && (
        <TransportTaxInvoiceModal
          transporter={activeTransporter}
          company={taxInvoiceCompany}
          shipments={myShipments.filter(
            (s) =>
              !s.companyId ||
              s.companyId === taxInvoiceCompany.id ||
              s.companyName === taxInvoiceCompany.name
          )}
          onClose={() => setTaxInvoiceCompany(null)}
        />
      )}
    </div>
  );
};
