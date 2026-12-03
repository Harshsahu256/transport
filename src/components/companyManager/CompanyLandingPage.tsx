/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { LogisticsCompany, TransporterPartner, UserRole } from '../../types';
import { 
  Building2, Shield, Truck, ArrowRight, CheckCircle2, Lock, 
  CreditCard, Check, X as CloseIcon, ChevronDown, Phone, Mail, 
  MapPin, Headphones, Wallet, FileText, Smartphone, ShieldCheck, 
  Key, ArrowUp, ArrowDown, Sparkles, RefreshCw, AlertCircle, 
  Layers, BarChart3, HelpCircle, Database, ShieldAlert, ExternalLink, Zap
} from 'lucide-react';
import { openPhonePePayment } from '../../utils/phonepe';
import { apiService } from '../../services/api';

interface CompanyLandingPageProps {
  onEnterDashboard?: (companyId: string) => void;
  onBackToDashboard?: () => void;
}

export const CompanyLandingPage: React.FC<CompanyLandingPageProps> = ({ 
  onEnterDashboard, 
  onBackToDashboard 
}) => {
  const { 
    companies, transporters, registerCompanySelf, registrationFee, refreshState,
    setActiveRole, setActiveTenantId, setActiveTransporterId, setIsViewingCompanyLanding
  } = useLogistics();

  // Navigation & Modals
  const [showUniversalLoginModal, setShowUniversalLoginModal] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [loginRoleTab, setLoginRoleTab] = useState<UserRole>('super_admin');

  // Hero Quick Booking State
  const [originHub, setOriginHub] = useState('Indore Logistics Hub, MP');
  const [destHub, setDestHub] = useState('Bhiwandi Freight Depot, MH');

  // Pre-filled Testing Credentials State
  const [loginSuperAdminEmail, setLoginSuperAdminEmail] = useState('admin@prooftrack.in');
  const [loginSuperAdminPassword, setLoginSuperAdminPassword] = useState('SuperAdmin@123');

  const [selectedCompanyIdForLogin, setSelectedCompanyIdForLogin] = useState<string>(companies[0]?.id || 'comp-1');
  const [loginCompanyIdentifier, setLoginCompanyIdentifier] = useState(companies[0]?.email || 'operations@apexcargo.in');
  const [loginCompanyPassword, setLoginCompanyPassword] = useState('Welcome@123');

  const [selectedTransporterIdForLogin, setSelectedTransporterIdForLogin] = useState<string>(transporters[0]?.id || 'trans-1');
  const [loginTransporterIdentifier, setLoginTransporterIdentifier] = useState(transporters[0]?.loginId || 'malwa_express');
  const [loginTransporterPassword, setLoginTransporterPassword] = useState('Password123');

  React.useEffect(() => {
    if (companies.length > 0) {
      const matched = companies.find(c => c.id === selectedCompanyIdForLogin) || companies[0];
      if (matched) {
        setSelectedCompanyIdForLogin(matched.id);
        setLoginCompanyIdentifier(matched.loginId || matched.email);
        setLoginCompanyPassword(matched.password || 'Welcome@123');
      }
    }
  }, [companies]);

  React.useEffect(() => {
    if (transporters.length > 0) {
      const matched = transporters.find(t => t.id === selectedTransporterIdForLogin) || transporters[0];
      if (matched) {
        setSelectedTransporterIdForLogin(matched.id);
        setLoginTransporterIdentifier(matched.loginId || matched.email);
        setLoginTransporterPassword(matched.password || 'Password123');
      }
    }
  }, [transporters]);

  const [loginErrorMessage, setLoginErrorMessage] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Self-Registration Form State (Mandatory fields pre-filled with dummy data for easy testing)
  const [regName, setRegName] = useState('Narmada Valley Logistics Pvt. Ltd.');
  const [regGstin, setRegGstin] = useState('23AAACN9988B1Z4');
  const [regOwner, setRegOwner] = useState('Vikas Agrawal');
  const [regEmail, setRegEmail] = useState('admin@narmadalogistics.in');
  const [regPhone, setRegPhone] = useState('9826044556');
  const [regAddress, setRegAddress] = useState('Sector C, Sanwer Road Industrial Area');
  const [regCity, setRegCity] = useState('Indore');
  const [regState, setRegState] = useState('Madhya Pradesh');
  const [regPincode, setRegPincode] = useState('452015');
  const [regPassword, setRegPassword] = useState('Welcome@123');
  const [regConfirmPassword, setRegConfirmPassword] = useState('Welcome@123');
  const [regStep, setRegStep] = useState<'form' | 'payment' | 'success' | 'failed'>('form');
  const [regError, setRegError] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [phonepePaymentId, setPhonepePaymentId] = useState<string | null>(null);

  // FAQ Accordion State
  const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([0]);
  const [showFullAbout, setShowFullAbout] = useState(false);

  const toggleFaq = (idx: number) => {
    if (openFaqIndices.includes(idx)) {
      setOpenFaqIndices(openFaqIndices.filter(i => i !== idx));
    } else {
      setOpenFaqIndices([...openFaqIndices, idx]);
    }
  };

  // Direct Role Login Handlers (called after MongoDB API verification)
  const handleLoginAsSuperAdmin = () => {
    setActiveRole('super_admin');
    setIsViewingCompanyLanding(false);
    setShowUniversalLoginModal(false);
  };

  const handleLoginAsCompany = (companyId?: string) => {
    const targetId = companyId || selectedCompanyIdForLogin;
    const target = companies.find(c => c.id === targetId) || companies[0];
    setActiveRole('company_manager');
    if (target) {
      setActiveTenantId(target.id);
    }
    setIsViewingCompanyLanding(false);
    setShowUniversalLoginModal(false);
    if (onEnterDashboard && target) {
      onEnterDashboard(target.id);
    }
  };

  const handleLoginAsTransporter = (transporterId?: string) => {
    const targetId = transporterId || selectedTransporterIdForLogin;
    const target = transporters.find(t => t.id === targetId) || transporters[0];
    setActiveRole('transporter_partner');
    if (target) {
      setActiveTransporterId(target.id);
    }
    setIsViewingCompanyLanding(false);
    setShowUniversalLoginModal(false);
  };

  const handleUniversalLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErrorMessage(null);
    setIsLoggingIn(true);

    try {
      let identifier = '';
      let password = '';

      if (loginRoleTab === 'super_admin') {
        identifier = loginSuperAdminEmail.trim();
        password = loginSuperAdminPassword;
      } else if (loginRoleTab === 'company_manager') {
        identifier = loginCompanyIdentifier.trim();
        password = loginCompanyPassword;
      } else if (loginRoleTab === 'transporter_partner') {
        identifier = loginTransporterIdentifier.trim();
        password = loginTransporterPassword;
      }

      const res = await apiService.login(identifier, password);

      if (!res.success || !res.data?.user) {
        setLoginErrorMessage(res.message || 'Invalid Login ID / Email or Password.');
        setIsLoggingIn(false);
        return;
      }

      const loggedUser = res.data.user;

      if (loginRoleTab === 'super_admin') {
        if (loggedUser.role !== 'super_admin') {
          setLoginErrorMessage('This account does not have SaaS Super Admin privileges.');
          setIsLoggingIn(false);
          return;
        }
        handleLoginAsSuperAdmin();
      } else if (loginRoleTab === 'company_manager') {
        if (loggedUser.role !== 'company_manager') {
          setLoginErrorMessage('Please use a valid Logistics Company account.');
          setIsLoggingIn(false);
          return;
        }
        const matchedCompanyId = loggedUser.companyId || loggedUser.tenantId || selectedCompanyIdForLogin;
        handleLoginAsCompany(matchedCompanyId);
      } else if (loginRoleTab === 'transporter_partner') {
        if (loggedUser.role !== 'transporter_partner') {
          setLoginErrorMessage('Please use a valid Transporter Partner account.');
          setIsLoggingIn(false);
          return;
        }
        const matchedTransporterId = loggedUser.transporterId || loggedUser.tenantId || selectedTransporterIdForLogin;
        handleLoginAsTransporter(matchedTransporterId);
      }
    } catch (err: any) {
      setLoginErrorMessage(err?.message || 'Unable to connect to authentication server.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regName || !regGstin || !regOwner || !regEmail || !regPhone || !regAddress || !regCity || !regState || !regPincode) {
      setRegError('Please fill out all required fields.');
      return;
    }
    const phoneClean = regPhone.replace(/\D/g, '');
    if (phoneClean.length !== 10) {
      setRegError('Primary contact phone number must be exactly 10 digits.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }
    setRegStep('payment');
  };

  const handleExecutePayment = async (isFailureTest = false, mode: 'iframe' | 'redirect' = 'iframe') => {
    if (isFailureTest) {
      setRegStep('failed');
      return;
    }

    setRegError(null);
    setIsProcessingPayment(true);
    const fullAddress = `${regAddress}, ${regCity}, ${regState} - ${regPincode.replace(/\D/g, '')}`;
    await openPhonePePayment({
      amount: registrationFee,
      type: 'company_registration',
      description: `Tenant Registration Fee (GSTIN: ${regGstin.toUpperCase()})`,
      mode,
      notes: {
        companyName: regName,
        gstin: regGstin.toUpperCase(),
        ownerName: regOwner,
        email: regEmail,
        phone: regPhone.replace(/\D/g, ''),
        address: fullAddress,
        loginId: regEmail,
        password: regPassword,
        type: 'company_registration',
      },
      onSuccess: async (res) => {
        setIsProcessingPayment(false);
        setPhonepePaymentId(res.transactionId);
        await refreshState();
        setRegStep('success');
      },
      onError: (msg) => {
        setIsProcessingPayment(false);
        setRegError(msg);
      },
      onDismiss: () => {
        setIsProcessingPayment(false);
      },
    });
  };

  // Project-Specific Comparison Data (ProofTrack vs Traditional Dispatch)
  const comparisonRows = [
    { title: 'Electronic LR (Bilty) in 30 Seconds with QR', us: true, others: false },
    { title: '4-Digit Consignee OTP Anti-Theft Protocol', us: true, others: false },
    { title: 'Automated NIC GST E-Way Bill Synchronization', us: true, others: false },
    { title: '3-Tier Role Isolation (SaaS, Company, Transporter)', us: true, others: false },
    { title: 'Prepaid LR Bill-Credit Wallets & PhonePe Auto-Recharge', us: true, others: false },
    { title: 'Automated Driver DL & Vehicle Fitness Expiry Guards', us: true, others: false },
  ];

  // Project-Specific FAQs
  const projectFaqs = [
    {
      q: 'How does the 4-digit Consignee Delivery OTP eliminate freight theft?',
      a: 'When cargo reaches its destination, a cryptographic 4-digit OTP is dispatched exclusively to the verified consignee’s registered mobile. The driver cannot mark the consignment as "Delivered" without this exact code. After 3 incorrect attempts, the LR locks automatically for security investigation.'
    },
    {
      q: 'How does the LR Bill-Credit system work for Transporters?',
      a: 'Transporters purchase prepaid LR bill credits via PhonePe (e.g., Starter Tier ₹1,999 for 50 LRs). Creating a shipment deducts 1 credit in a verified database transaction. If a shipment is re-assigned or cancelled before vehicle pickup, the credit is refunded instantly to the ledger balance.'
    },
    {
      q: 'How do I log into SaaS Super Admin, Company, or Transporter panel?',
      a: 'This landing page acts as the unified gateway for the entire platform. Use the 1-Click Role Login selector on the hero card or click "Portal Login" on the navbar. In testing mode, credentials for all 3 roles are pre-filled so you can enter any console with a single click.'
    },
    {
      q: 'Can our logistics enterprise sync with SAP S/4HANA or Tally Prime?',
      a: 'Yes. ProofTrack provides bidirectional webhooks and REST endpoints. Inward and outward dispatch orders flow automatically from your ERP into ProofTrack, and completed proof-of-delivery (POD) timestamps and freight vouchers sync back in real time.'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-blue-600 selection:text-white">

      {/* 1. TOP NAVBAR (WheelsEye clean layout with ProofTrack Branding) */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between">
          
          {/* Logo on Left */}
          <div className="flex items-center gap-3 py-1">
            <img 
              src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png" 
              alt="ProofTrack Logistics Cloud" 
              className="h-[52px] sm:h-[56px] w-auto object-contain cursor-pointer transition-transform duration-200 hover:scale-105"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            />
          </div>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-700">
            <button 
              onClick={() => {
                setRegStep('form');
                setShowRegistrationModal(true);
              }}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Register Company
            </button>
            <button 
              onClick={() => document.getElementById('why-us-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Why ProofTrack
            </button>
            <button 
              onClick={() => document.getElementById('compliance-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Compliance & Escrow
            </button>
            <button 
              onClick={() => document.getElementById('faq-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              FAQs
            </button>
          </nav>

          {/* Right Action CTA Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setLoginErrorMessage(null);
                setShowUniversalLoginModal(true);
              }}
              className="px-5 py-2.5 rounded-lg border-2 border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-black transition-all cursor-pointer shadow-xs"
            >
              Portal Login
            </button>
          </div>

        </div>
      </header>

      {/* 2. HERO SECTION (WheelsEye Blue Layout with ProofTrack Logistics Content) */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#1772ea] via-[#1a77ee] to-[#0d5ecc] text-white pt-10 sm:pt-14 pb-20 sm:pb-28">
        
        {/* Subtle Radial Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.12),transparent_60%)] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* LEFT FLOATING WHITE CARD (ProofTrack Enterprise Onboarding) */}
            <div className="lg:col-span-5 order-2 lg:order-1">
              <div className="bg-white rounded-3xl p-6 sm:p-7 text-slate-900 shadow-2xl border border-white/40 space-y-4">
                
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                      alt="ProofTrack"
                      className="h-9 w-auto object-contain"
                    />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">Unified Enterprise Cloud</span>
                      <h3 className="text-lg font-black text-slate-950 tracking-tight">Enterprise Onboarding</h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Cloud
                  </span>
                </div>

                {/* 1-Line Register Company Banner with Action Button */}
                <div className="bg-gradient-to-br from-indigo-50/90 via-blue-50/50 to-white border border-indigo-200/80 rounded-2xl p-5 space-y-4 shadow-xs">
                  <div className="flex items-start gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900">Register Your Logistics Company</h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed mt-1">
                        Get your isolated multi-tenant portal with instant GSTIN verification & PhonePe activation.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRegStep('form');
                      setRegError(null);
                      setShowRegistrationModal(true);
                    }}
                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01]"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Register Your Company ➔</span>
                  </button>
                </div>

                {/* Promotional Value Strip (WheelsEye Style Free Credits Highlight) */}
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-700 flex items-center justify-center shrink-0 font-bold">
                      🎁
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block leading-tight">Get 100 Free LR Credits</span>
                      <span className="text-[11px] text-slate-500 font-medium">Instant Tenant Onboarding & PhonePe Sync</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-amber-900 bg-amber-200/60 px-2.5 py-1 rounded-lg font-mono">
                    100 LRs
                  </span>
                </div>

                {/* Note indicating login is in header */}
                <div className="text-center pt-1 border-t border-slate-100">
                  <p className="text-xs text-slate-500">
                    Already registered?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setLoginErrorMessage(null);
                        setShowUniversalLoginModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-700 font-bold underline cursor-pointer"
                    >
                      Login via Portal Login in Header
                    </button>
                  </p>
                </div>

              </div>
            </div>

            {/* RIGHT HERO AREA (Headline with Vertical Dots & ProofTrack Project Metrics) */}
            <div className="lg:col-span-7 order-1 lg:order-2 space-y-6 text-center">
              
              {/* Main Headline with 5 capsule dots on left and right */}
              <div className="flex items-center justify-center gap-4 sm:gap-6">
                
                {/* Left Dots Decoration */}
                <div className="hidden sm:flex flex-col gap-1.5 opacity-80">
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                </div>

                {/* ProofTrack Project Headline */}
                <div className="space-y-2">
                  <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white drop-shadow-sm leading-[1.08]">
                    India ka #1 <br />
                    <span className="text-sky-100">LR & Dispatch App</span>
                  </h1>
                  <p className="text-base sm:text-xl font-bold text-blue-100 mt-2">
                    Trusted by 500+ Shippers & Transporters Across India
                  </p>
                </div>

                {/* Right Dots Decoration */}
                <div className="hidden sm:flex flex-col gap-1.5 opacity-80">
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                  <span className="w-2.5 h-6 rounded-full bg-white/80" />
                </div>

              </div>

              {/* Fleet Network Status Box */}
              <div className="pt-6 relative max-w-xl mx-auto">
                <div className="relative rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5 shadow-xl flex items-center justify-between text-left">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-sky-200 font-bold block">
                      MULTI-TENANT SAAS GOVERNANCE
                    </span>
                    <h4 className="text-lg font-black text-white">100,000+ Consignments Dispatched</h4>
                    <p className="text-xs text-blue-100">4-Digit Delivery OTP, E-Way Bill Sync & Real-time Bill Credit Wallets</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-white shrink-0">
                    <Truck className="w-8 h-8" />
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* 3. SMARTER LOGISTICS MANAGEMENT & MOBILE OTP APP SECTION */}
      <section className="py-16 sm:py-24 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            {/* Left Showcase Image: ProofTrack Smarter Logistics Management */}
            <div className="lg:col-span-6 flex justify-center">
              <div className="relative w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-slate-900 group">
                <img
                  src="/assets/aistudio/image_049cbcf4.png"
                  alt="ProofTrack Smarter Logistics Management - Track, Manage, Deliver"
                  className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </div>
            </div>

            {/* Right Content & Feature Highlights */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-extrabold uppercase tracking-wider">
                <span>🚛 Track • Manage • Deliver</span>
              </div>

              <div>
                <h2 className="text-3xl sm:text-5xl font-black text-slate-950 tracking-tight leading-tight">
                  Smarter Logistics Management & Instant OTP Delivery!
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-3 font-medium leading-relaxed">
                  Track your shipments, manage multi-tenant fleet operations, and deliver with 100% confidence. Built with tamper-proof 256-bit encrypted dispatch security, WhatsApp & SMS OTP login, and instant electronic Proof of Delivery (e-POD) on mobile.
                </p>
              </div>

              {/* Feature Highlights List */}
              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-700 font-semibold">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>
                    <strong className="text-slate-950">Dedicated Customer & Driver Partner Access:</strong> Seamless 1-click sign-in via Mobile SMS OTP, WhatsApp, or secure password credentials.
                  </span>
                </div>
                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-700 font-semibold">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>
                    <strong className="text-slate-950">Real-Time Shipment & Fleet Tracking:</strong> Live GPS route visibility with auto-generated GST-compliant electronic bilty (LR).
                  </span>
                </div>
                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-700 font-semibold">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>
                    <strong className="text-slate-950">4-Digit Consignee OTP & Instant e-POD:</strong> Verify recipient handover at destination with photographic Proof of Delivery and timestamp audit.
                  </span>
                </div>
              </div>

              {/* Official Store Download Buttons */}
              <div className="pt-3 space-y-3">
                <span className="text-xs font-bold text-slate-800 block">Download the ProofTrack Mobile App:</span>
                
                <div className="flex flex-wrap items-center gap-3">
                  {/* Official Google Play Button */}
                  <div className="bg-slate-950 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl flex items-center gap-3 shadow-md border border-slate-800 cursor-pointer transition-all hover:scale-[1.02]">
                    <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M3.609 1.814L13.792 12 3.61 22.186c-.25-.328-.396-.757-.396-1.258V3.072c0-.501.146-.93.396-1.258z"/>
                      <path fill="#34A853" d="M17.156 8.636l-3.364 3.364-10.183-10.186c.198-.103.43-.162.684-.162.457 0 .888.163 1.251.378l11.612 6.606z"/>
                      <path fill="#FBBC05" d="M20.52 10.551c.64.364 1.037.986 1.037 1.449s-.397 1.085-1.037 1.449l-3.364 1.916-3.364-3.365 3.364-3.364 3.364 1.915z"/>
                      <path fill="#EA4335" d="M17.156 15.364l-11.612 6.606c-.363.215-.794.378-1.251.378-.254 0-.486-.059-.684-.162l10.183-10.186 3.364 3.364z"/>
                    </svg>
                    <div className="text-left">
                      <span className="text-[8px] uppercase tracking-wider block text-slate-400 font-bold leading-none">GET IT ON</span>
                      <span className="text-sm font-black text-white leading-tight">Google Play</span>
                    </div>
                  </div>

                  {/* Official Apple App Store Button */}
                  <div className="bg-slate-950 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl flex items-center gap-3 shadow-md border border-slate-800 cursor-pointer transition-all hover:scale-[1.02]">
                    <svg className="w-6 h-6 shrink-0 fill-current text-white" viewBox="0 0 24 24">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.42c.67-.82 1.12-1.96.99-3.1-.96.04-2.13.65-2.82 1.46-.61.71-1.14 1.87-1 2.99 1.08.08 2.16-.54 2.83-1.35z"/>
                    </svg>
                    <div className="text-left">
                      <span className="text-[8px] uppercase tracking-wider block text-slate-400 font-bold leading-none">Download on the</span>
                      <span className="text-sm font-black text-white leading-tight">App Store</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* 4. "WHY CHOOSE PROOFTRACK?" COMPARISON TABLE (ProofTrack vs Traditional) */}
      <section id="why-us-section" className="py-16 sm:py-24 bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 text-center">
          
          <div className="space-y-2">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">Why Choose ProofTrack?</h2>
            <p className="text-sm sm:text-base font-bold text-slate-800">
              Purpose-built for Indian freight compliance, GST e-Way bills & multi-tenant fleet networks.
            </p>
          </div>

          {/* Clean Comparison Table */}
          <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs bg-white text-left">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60">
                  <th className="py-4 px-6 text-sm font-bold text-slate-700 w-1/2">Features</th>
                  <th className="py-4 px-6 text-center border-l border-slate-200 w-1/4">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
                      <span className="text-xs font-black text-blue-700 uppercase tracking-wider">ProofTrack</span>
                    </div>
                  </th>
                  <th className="py-4 px-6 text-center border-l border-slate-200 text-xs font-bold text-slate-700 w-1/4">
                    Traditional Dispatch
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {comparisonRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">{row.title}</td>
                    <td className="py-4 px-6 border-l border-slate-100 text-center">
                      <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </td>
                    <td className="py-4 px-6 border-l border-slate-100 text-center">
                      <div className="w-6 h-6 rounded-full bg-slate-950 text-white flex items-center justify-center mx-auto shadow-xs">
                        <CloseIcon className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      </section>

      {/* 5. GOODS TRANSIT SAFETY & NIC GSTN COMPLIANCE BANNER */}
      <section id="compliance-section" className="py-12 sm:py-16 bg-[#0e1f3d] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            
            {/* Left Coverage Text & White Pills */}
            <div className="space-y-4 text-left max-w-2xl">
              <div>
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Enterprise Freight Escrow & NIC GSTN Compliance Built-In
                </h3>
                <p className="text-base sm:text-lg font-bold text-sky-300 mt-1">
                  Zero-Discrepancy Freight Governance Starting at Just ₹39/LR Credit
                </p>
              </div>

              {/* 3 White Pills */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="bg-white text-slate-900 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>GSTN & NIC Ready</span>
                </div>
                <div className="bg-white text-slate-900 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>256-Bit Escrow Security</span>
                </div>
                <div className="bg-white text-slate-900 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span>Instant PhonePe Webhooks</span>
                </div>
              </div>
            </div>

            {/* Right Shield & Parcel Graphic */}
            <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 relative">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-blue-500/20 flex items-center justify-center">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-xl">
                    <ShieldCheck className="w-10 h-10 text-white" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-amber-400 text-slate-900 p-1.5 rounded-lg shadow-md font-bold text-[10px]">
                    📦 Escrow Safe
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 6. "BUT WAIT, THERE'S MORE" 3 ICONS SECTION (ProofTrack Project Pillars) */}
      <section className="py-16 sm:py-24 bg-white border-b border-slate-100 text-center">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
            But wait, there's more
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Feature 1: Prepaid Bill Credits & PhonePe Auto-Recharge */}
            <div className="space-y-4 flex flex-col items-center">
              <div className="w-24 h-24 rounded-3xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-xs">
                <div className="relative">
                  <Smartphone className="w-12 h-12 text-slate-700" />
                  <div className="absolute top-3 -right-2 bg-emerald-500 text-white p-1 rounded-md">
                    <CreditCard className="w-4 h-4" />
                  </div>
                </div>
              </div>
              <h4 className="text-base font-black text-slate-900 max-w-[200px]">
                Prepaid Bill Credits & PhonePe Auto-Recharge
              </h4>
            </div>

            {/* Feature 2: Digital Bilty, POD, Invoices in app */}
            <div className="space-y-4 flex flex-col items-center">
              <div className="w-24 h-24 rounded-3xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 shadow-xs">
                <div className="relative">
                  <FileText className="w-12 h-12 text-teal-400" />
                  <div className="absolute top-3 -right-2 bg-emerald-500 text-white px-1.5 py-0.5 rounded text-[10px] font-mono font-bold">
                    ₹ =
                  </div>
                </div>
              </div>
              <h4 className="text-base font-black text-slate-900 max-w-[200px]">
                Digital Bilty (LR), e-Way Bill & Invoices in app
              </h4>
            </div>

            {/* Feature 3: Discrepancy Tickets & 24x7 Resolution */}
            <div className="space-y-4 flex flex-col items-center">
              <div className="w-24 h-24 rounded-3xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shadow-xs">
                <div className="w-12 h-12 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Headphones className="w-7 h-7" />
                </div>
              </div>
              <h4 className="text-base font-black text-slate-900 max-w-[200px]">
                Discrepancy Tickets & 24x7 Escalation Support
              </h4>
            </div>

          </div>

        </div>
      </section>

      {/* 7. ABOUT SUMMARY & RELEVANT PROJECT FAQS */}
      <section id="faq-section" className="py-16 sm:py-24 bg-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          
          {/* About Summary Box */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h3 className="text-xl sm:text-2xl font-black text-slate-950">
              The Operating System for Modern Freight Logistics
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              ProofTrack powers end-to-end freight execution for manufacturing enterprises and third-party transporters across India. From single-click e-Way bill sync and electronic consignment notes (LR) to 4-digit OTP chain-of-custody handovers, our cloud eliminates billing disputes and ensures total operational transparency across every interstate corridor.
            </p>
            {showFullAbout && (
              <p className="text-xs text-slate-500 leading-relaxed pt-2">
                With real-time GPS fleet tracking, driver license and vehicle fitness verification guards, and seamless SAP S/4HANA / Tally Prime bidirectional webhooks, ProofTrack is engineered for scale and regulatory compliance.
              </p>
            )}
            <button
              onClick={() => setShowFullAbout(!showFullAbout)}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{showFullAbout ? 'Read Less ∧' : 'Read More ∨'}</span>
            </button>
          </div>

          {/* 2-Column FAQs */}
          <div className="space-y-8">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-950 text-center">
              Frequently Asked Questions
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 text-left">
              {projectFaqs.map((faq, idx) => (
                <div key={idx} className="border-b border-slate-200 pb-4">
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full flex items-center justify-between text-xs sm:text-sm font-bold text-slate-900 hover:text-blue-600 text-left transition-colors cursor-pointer py-1"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-blue-600 shrink-0 transition-transform ${openFaqIndices.includes(idx) ? 'rotate-180' : ''}`} />
                  </button>
                  {openFaqIndices.includes(idx) && (
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* 8. DARK MODERN ENTERPRISE FOOTER */}
      <footer className="bg-black text-white pt-16 pb-12 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
            
            {/* Column 1: Brand Logo on White Badge & Yellow Tagline */}
            <div className="md:col-span-4 space-y-5 text-left">
              <div className="inline-flex items-center bg-white rounded-xl px-4 py-2 shadow-lg border border-slate-800 overflow-hidden">
                <img 
                  src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png" 
                  alt="ProofTrack" 
                  className="h-12 sm:h-[52px] w-auto object-contain cursor-pointer"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                />
              </div>

              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Enterprise operating system for multimodal freight, real-time NIC GST e-Way bills, and 4-digit OTP chain-of-custody across 19,000+ PIN Codes in India.
              </p>

              <div className="pt-2 space-y-1.5 text-xs text-slate-400 border-t border-slate-900">
                <p className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">●</span> 24x7 Support: <strong className="text-slate-200">support@prooftrack.in</strong>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-400 font-bold">●</span> Enterprise Desk: <strong className="text-slate-200">+91 11 4155 9022</strong>
                </p>
              </div>
            </div>

            {/* Column 2: PORTAL ACCESS */}
            <div className="md:col-span-2 space-y-3.5 text-left">
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-200 border-b border-slate-900 pb-2">
                PORTAL ACCESS
              </h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>
                  <button 
                    onClick={() => {
                      setLoginRoleTab('super_admin');
                      setLoginErrorMessage(null);
                      setShowUniversalLoginModal(true);
                    }}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    SaaS Super Admin
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setLoginRoleTab('company_manager');
                      setLoginErrorMessage(null);
                      setShowUniversalLoginModal(true);
                    }}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    Company Operations
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setLoginRoleTab('transporter_partner');
                      setLoginErrorMessage(null);
                      setShowUniversalLoginModal(true);
                    }}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    Transporter Fleet
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setRegStep('form');
                      setShowRegistrationModal(true);
                    }}
                    className="hover:text-blue-400 text-blue-500 font-bold transition-colors cursor-pointer text-left"
                  >
                    Register Company ➔
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setLoginErrorMessage(null);
                      setShowUniversalLoginModal(true);
                    }}
                    className="hover:text-white text-slate-300 font-semibold transition-colors cursor-pointer text-left"
                  >
                    Portal Login
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: PLATFORM MODULES */}
            <div className="md:col-span-3 space-y-3.5 text-left">
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-200 border-b border-slate-900 pb-2">
                CORE MODULES
              </h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>Automated LR (Bilty) Generator</li>
                <li>4-Digit Delivery OTP Anti-Theft</li>
                <li>NIC GST E-Way Bill Auto-Sync</li>
                <li>Transporter Bill-Credit Wallets</li>
                <li>Driver DL & Fitness Expiry Guards</li>
                <li>Discrepancy Tickets & POD Claims</li>
                <li>8 Multimodal Analytical Reports</li>
              </ul>
            </div>

            {/* Column 4: COMPLIANCE & SOCIALS */}
            <div className="md:col-span-3 space-y-3.5 text-left">
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-200 border-b border-slate-900 pb-2">
                COMPLIANCE & SOCIAL
              </h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>GSTN & NIC Approved</span>
                </li>
                <li className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  <span>256-Bit Escrow Security</span>
                </li>
                <li className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  <span>PhonePe Official Gateway</span>
                </li>
              </ul>

              <div className="pt-3 border-t border-slate-900">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Connect With Us:</span>
                <div className="flex items-center gap-3 text-xs text-slate-400 font-semibold">
                  <span className="hover:text-blue-400 cursor-pointer">LinkedIn</span>
                  <span>•</span>
                  <span className="hover:text-blue-400 cursor-pointer">Facebook</span>
                  <span>•</span>
                  <span className="hover:text-rose-400 cursor-pointer">YouTube</span>
                  <span>•</span>
                  <span className="hover:text-white cursor-pointer">InstaHyre</span>
                </div>
              </div>
            </div>

          </div>

          <div className="border-t border-slate-900 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>© 2026 ProofTrack Enterprise Logistics Technologies Pvt Ltd. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
              <span>•</span>
              <span className="hover:text-slate-300 cursor-pointer">Terms & Conditions</span>
              <span>•</span>
              <span className="hover:text-slate-300 cursor-pointer">GSTN E-Way Bill Terms</span>
              <span>•</span>
              <span className="hover:text-slate-300 cursor-pointer">Dispute Protocol</span>
            </div>
          </div>

        </div>
      </footer>

      {/* 9. UNIVERSAL MULTI-ROLE LOGIN MODAL */}
      {showUniversalLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            
            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 flex items-start justify-between">
              <div className="flex items-center gap-3.5">
                <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-md shrink-0">
                  <img
                    src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                    alt="ProofTrack"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-300 bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-400/30">
                    ⚡ 1-Click Role Access
                  </span>
                  <h3 className="text-xl font-black mt-1.5">Log in to Your Portal</h3>
                  <p className="text-xs text-slate-300 mt-0.5">Select your role. Credentials are pre-filled for testing.</p>
                </div>
              </div>
              <button
                onClick={() => setShowUniversalLoginModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              
              {/* Role Switcher Tabs */}
              <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl">
                <button
                  type="button"
                  onClick={() => { setLoginRoleTab('super_admin'); setLoginErrorMessage(null); }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    loginRoleTab === 'super_admin' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginRoleTab('company_manager'); setLoginErrorMessage(null); }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    loginRoleTab === 'company_manager' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Company
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginRoleTab('transporter_partner'); setLoginErrorMessage(null); }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    loginRoleTab === 'transporter_partner' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Transporter
                </button>
              </div>

              {loginErrorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {loginErrorMessage}
                </div>
              )}

              <form onSubmit={handleUniversalLoginSubmit} className="space-y-4">
                
                {/* ROLE 1: SUPER ADMIN */}
                {loginRoleTab === 'super_admin' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Admin Email</label>
                      <input
                        type="email"
                        value={loginSuperAdminEmail}
                        onChange={e => setLoginSuperAdminEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Password</label>
                      <input
                        type="text"
                        value={loginSuperAdminPassword}
                        onChange={e => setLoginSuperAdminPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-indigo-700 font-mono"
                      />
                    </div>
                  </div>
                )}

                {/* ROLE 2: COMPANY MANAGER */}
                {loginRoleTab === 'company_manager' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Choose Company to Auto-Fill:</label>
                      <select
                        value={selectedCompanyIdForLogin}
                        onChange={(e) => {
                          const comp = companies.find(c => c.id === e.target.value);
                          setSelectedCompanyIdForLogin(e.target.value);
                          if (comp) {
                            setLoginCompanyIdentifier(comp.email);
                            setLoginCompanyPassword(comp.password || 'Welcome@123');
                          }
                        }}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 cursor-pointer"
                      >
                        {companies.map(c => (
                          <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Company Email</label>
                      <input
                        type="text"
                        value={loginCompanyIdentifier}
                        onChange={e => setLoginCompanyIdentifier(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Password</label>
                      <input
                        type="text"
                        value={loginCompanyPassword}
                        onChange={e => setLoginCompanyPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-blue-700 font-mono"
                      />
                    </div>
                  </div>
                )}

                {/* ROLE 3: TRANSPORTER PARTNER */}
                {loginRoleTab === 'transporter_partner' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Choose Transporter Account:</label>
                      <select
                        value={selectedTransporterIdForLogin}
                        onChange={(e) => {
                          const trans = transporters.find(t => t.id === e.target.value);
                          setSelectedTransporterIdForLogin(e.target.value);
                          if (trans) {
                            setLoginTransporterIdentifier(trans.loginId || trans.email);
                            setLoginTransporterPassword(trans.password || 'Password123');
                          }
                        }}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 cursor-pointer"
                      >
                        {transporters.map(t => (
                          <option key={t.id} value={t.id}>{t.name} ({t.loginId || t.email})</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Login ID</label>
                      <input
                        type="text"
                        value={loginTransporterIdentifier}
                        onChange={e => setLoginTransporterIdentifier(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Password</label>
                      <input
                        type="text"
                        value={loginTransporterPassword}
                        onChange={e => setLoginTransporterPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-emerald-700 font-mono"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-3 flex items-center justify-between gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowUniversalLoginModal(false)}
                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-xs font-black shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <span>
                      {isLoggingIn
                        ? 'Authenticating via MongoDB...'
                        : `Enter ${loginRoleTab === 'super_admin' ? 'Super Admin' : loginRoleTab === 'company_manager' ? 'Company' : 'Transporter'} Portal`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

            </div>
          </div>
        </div>
      )}

      {/* 10. COMPANY REGISTRATION MODAL WITH PHONEPE */}
      {showRegistrationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            
            <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 text-white p-6 flex items-start justify-between">
              <div className="flex items-center gap-3.5">
                <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-md shrink-0">
                  <img
                    src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
                    alt="ProofTrack"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded border border-purple-400/30">
                    Instant Tenant Provisioning
                  </span>
                  <h3 className="text-xl font-black mt-1.5">Register Enterprise Company</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Complete registration and ₹{registrationFee.toLocaleString('en-IN')} fee payment via PhonePe.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRegistrationModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto">
              {regStep === 'success' ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-3xl font-black">
                    ✓
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Registration & Payment Verified!</h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    Your enterprise tenant portal is now active. Payment of ₹{registrationFee.toLocaleString('en-IN')} has been verified via PhonePe.
                  </p>
                  
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 max-w-sm mx-auto text-left text-xs space-y-1.5 font-mono">
                    {phonepePaymentId && (
                      <p><span className="text-slate-500 font-sans">PhonePe Txn Ref:</span> <span className="font-bold text-purple-700">{phonepePaymentId}</span></p>
                    )}
                    <p><span className="text-slate-500 font-sans">Login User:</span> <span className="font-bold text-slate-900">{regEmail} / {regPhone}</span></p>
                    <p><span className="text-slate-500 font-sans">Tenant Status:</span> <span className="font-bold text-emerald-700 font-sans">Active & Verified ✓</span></p>
                  </div>

                  <button
                    onClick={() => {
                      setShowRegistrationModal(false);
                      setLoginRoleTab('company_manager');
                      setLoginCompanyIdentifier(regEmail);
                      setLoginCompanyPassword(regPassword);
                      setShowUniversalLoginModal(true);
                    }}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md flex items-center gap-2 mx-auto"
                  >
                    <Key className="w-4 h-4" />
                    <span>Open Portal Login 🚀</span>
                  </button>
                </div>
              ) : regStep === 'failed' ? (
                <div className="py-6 space-y-5 text-center max-w-md mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto text-2xl font-bold">
                    ✕
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Payment Declined / Incomplete</h3>
                    <p className="text-xs text-rose-600 font-semibold mt-1">Transaction was cancelled or declined by gateway.</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Company:</span>
                      <span className="font-bold text-slate-800">{regName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Fee Amount:</span>
                      <span className="font-bold text-slate-800">₹{registrationFee.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Form State:</span>
                      <span className="font-bold text-emerald-600">Preserved safely ✓</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setRegStep('form')}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Edit Form
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingPayment}
                      onClick={() => handleExecutePayment(false, 'iframe')}
                      className="px-6 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md flex items-center gap-2"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry PhonePe
                    </button>
                  </div>
                </div>
              ) : regStep === 'payment' ? (
                <div className="py-6 space-y-5 text-center max-w-md mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center mx-auto text-xl font-bold">
                    ₹
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">One-Time Registration Payment</h4>
                    <p className="text-xs text-slate-500 mt-1">Instant tenant portal activation with PhonePe Checkout (V2)</p>
                  </div>

                  {regError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center gap-2 text-left">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {regError}
                    </div>
                  )}

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Company Name:</span>
                      <span className="font-bold text-slate-900">{regName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">GSTIN Number:</span>
                      <span className="font-bold text-slate-900 font-mono">{regGstin}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Login ID:</span>
                      <span className="font-bold text-purple-700 font-mono">{regEmail}</span>
                    </div>
                    <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
                      <span>Total Amount:</span>
                      <span className="text-purple-700">₹{registrationFee.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 flex items-center justify-between text-xs text-left">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">PhonePe Payment Gateway (V2)</span>
                        <span className="text-[10px] text-slate-500">UPI / Cards / NetBanking • 256-Bit SSL</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-purple-700 bg-white px-2 py-0.5 rounded border border-purple-200">
                      Sandbox Active
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-2">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setRegStep('form')}
                        className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Back to Form
                      </button>
                      <button
                        type="button"
                        disabled={isProcessingPayment}
                        onClick={() => handleExecutePayment(false, 'iframe')}
                        className="px-6 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-black shadow-md cursor-pointer flex items-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" />
                        {isProcessingPayment ? 'Opening PhonePe...' : `Pay ₹${registrationFee.toLocaleString('en-IN')} via PhonePe`}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isProcessingPayment}
                      onClick={() => handleExecutePayment(false, 'redirect')}
                      className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-purple-600" />
                      <span>Open Full PhonePe Payment Page (Redirect Mode)</span>
                    </button>

                    <button
                      type="button"
                      disabled={isProcessingPayment}
                      onClick={() => handleExecutePayment(true)}
                      className="text-[11px] text-rose-600 hover:underline pt-1 cursor-pointer font-medium"
                    >
                      [Testing Helper] Simulate Payment Failure
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleProceedToPayment} className="space-y-4">
                  {regError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {regError}
                    </div>
                  )}

                  {/* Corporate & Identity Details */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                      <Building2 className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Corporate & Contact Details</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Company Legal Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Apex Translogistics Pvt Ltd"
                          value={regName}
                          onChange={e => setRegName(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Corporate GSTIN Number *</label>
                        <input
                          type="text"
                          required
                          maxLength={15}
                          placeholder="23AAACA1234A1Z5"
                          value={regGstin}
                          onChange={e => setRegGstin(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Director / Authorized Signatory *</label>
                        <input
                          type="text"
                          required
                          placeholder="Full name of corporate director"
                          value={regOwner}
                          onChange={e => setRegOwner(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Official Business Email *</label>
                        <input
                          type="email"
                          required
                          placeholder="corporate@company.com"
                          value={regEmail}
                          onChange={e => setRegEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-700 block mb-1">Primary Phone Number (10 digits) *</label>
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          placeholder="9826012345"
                          value={regPhone}
                          onChange={e => setRegPhone(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Registered Office / Depot Address Details */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Registered Office & Depot Address</span>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Street Address *</label>
                        <input
                          type="text"
                          required
                          placeholder="Plot No 44, Logistics Park, Super Corridor"
                          value={regAddress}
                          onChange={e => setRegAddress(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">City *</label>
                          <input
                            type="text"
                            required
                            placeholder="Indore"
                            value={regCity}
                            onChange={e => setRegCity(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">State *</label>
                          <input
                            type="text"
                            required
                            placeholder="Madhya Pradesh"
                            value={regState}
                            onChange={e => setRegState(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">Pincode (6 digits) *</label>
                          <input
                            type="text"
                            required
                            maxLength={6}
                            placeholder="452010"
                            value={regPincode}
                            onChange={e => setRegPincode(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Create Custom Security Credentials */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                      <Lock className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Set Portal Login Password</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Create Password (Min 6 chars) *</label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={regPassword}
                          onChange={e => setRegPassword(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-indigo-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Confirm Password *</label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={regConfirmPassword}
                          onChange={e => setRegConfirmPassword(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-indigo-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 flex items-center justify-between border-t border-slate-200">
                    <div className="text-xs">
                      <span className="text-slate-500">Onboarding Fee: </span>
                      <strong className="text-blue-700 font-mono text-sm">₹{registrationFee.toLocaleString('en-IN')}</strong>
                      <span className="text-[10px] text-slate-400 block">Includes 50 Transporter Seats & PhonePe Escrow</span>
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md cursor-pointer flex items-center gap-2"
                    >
                      Proceed to Pay <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
