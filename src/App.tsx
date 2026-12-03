/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { LogisticsProvider, useLogistics } from './context/LogisticsContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';

// Super Admin Components
import { SuperAdminDashboard } from './components/superAdmin/SuperAdminDashboard';
import { LogisticsCompaniesTab } from './components/superAdmin/LogisticsCompaniesTab';
import { SuperAdminTransportersTab } from './components/superAdmin/SuperAdminTransportersTab';
import { BillingPackagesTab } from './components/superAdmin/BillingPackagesTab';
import { CreditPurchasesTab } from './components/superAdmin/CreditPurchasesTab';
import { SystemActivityLogsTab } from './components/superAdmin/SystemActivityLogsTab';
import { SuperAdminReportsTab } from './components/superAdmin/SuperAdminReportsTab';

// Logistics Company Manager Components
import { CompanyDashboard } from './components/companyManager/CompanyDashboard';
import { ShipmentsTab } from './components/companyManager/ShipmentsTab';
import { TransporterNetworkTab } from './components/companyManager/TransporterNetworkTab';
import { ErpIntegrationTab } from './components/companyManager/ErpIntegrationTab';

// Transporter Mobile Application View
import { TransporterMobileApp } from './components/transporter/TransporterMobileApp';

import { CompanyLandingPage } from './components/companyManager/CompanyLandingPage';
import { PaymentResultPage } from './components/payment/PaymentStatusPages';

function MainLayout() {
  const {
    activeRole,
    isViewingCompanyLanding,
    setIsViewingCompanyLanding,
    setActiveTenantId,
    isStateLoaded,
    companies,
    transporters,
  } = useLogistics();

  const [currentPathname, setCurrentPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const [activeTab, setActiveTab] = useState<string>(() => {
    try {
      return localStorage.getItem('pt_activeTab') || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });
  const prevRoleRef = useRef(activeRole);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Only reset tab to dashboard when activeRole actually changes, not on initial page refresh
  useEffect(() => {
    if (prevRoleRef.current !== activeRole) {
      prevRoleRef.current = activeRole;
      setActiveTab('dashboard');
    }
  }, [activeRole]);

  useEffect(() => {
    try {
      localStorage.setItem('pt_activeTab', activeTab);
    } catch {
      // ignore
    }
  }, [activeTab]);

  // Handle PhonePe Redirect Callback Routes (/payment-success & /payment-failed)
  if (currentPathname === '/payment-success') {
    return (
      <PaymentResultPage
        mode="success"
        onReturnToApp={(targetTab) => {
          if (targetTab) setActiveTab(targetTab);
          setCurrentPathname('/');
        }}
      />
    );
  }

  if (currentPathname === '/payment-failed') {
    return (
      <PaymentResultPage
        mode="failed"
        onReturnToApp={(targetTab) => {
          if (targetTab) setActiveTab(targetTab);
          setCurrentPathname('/');
        }}
      />
    );
  }

  if (isViewingCompanyLanding) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <CompanyLandingPage
          onEnterDashboard={(companyId) => {
            setActiveTenantId(companyId);
            setIsViewingCompanyLanding(false);
          }}
          onBackToDashboard={() => {
            setIsViewingCompanyLanding(false);
          }}
        />
      </div>
    );
  }

  if (!isStateLoaded && (companies.length === 0 || transporters.length === 0)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl border-4 border-indigo-200 border-t-indigo-600 animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-800">Syncing Live Data from MongoDB Atlas...</p>
        <p className="text-xs text-slate-500 mt-1">Restoring your active portal session</p>
      </div>
    );
  }

  // Render Transporter in dedicated Mobile Application View (instead of Desktop Panel View)
  if (activeRole === 'transporter_partner') {
    return <TransporterMobileApp />;
  }

  const renderContent = () => {
    switch (activeRole) {
      case 'super_admin':
        switch (activeTab) {
          case 'dashboard':
            return <SuperAdminDashboard setActiveTab={setActiveTab} />;
          case 'companies':
            return <LogisticsCompaniesTab />;
          case 'transporters':
            return <SuperAdminTransportersTab />;
          case 'packages':
            return <BillingPackagesTab />;
          case 'ledger':
            return <CreditPurchasesTab />;
          case 'logs':
            return <SystemActivityLogsTab />;
          case 'reports':
            return <SuperAdminReportsTab />;
          default:
            return <SuperAdminDashboard setActiveTab={setActiveTab} />;
        }
      case 'company_manager':
        switch (activeTab) {
          case 'dashboard':
            return <CompanyDashboard />;
          case 'shipments':
            return <ShipmentsTab />;
          case 'transporters':
            return <TransporterNetworkTab />;
          case 'erp':
            return <ErpIntegrationTab />;
          default:
            return <CompanyDashboard />;
        }
      default:
        return <SuperAdminDashboard setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 antialiased selection:bg-indigo-500 selection:text-white">
      <Header />
      <div className="flex flex-1">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">{renderContent()}</main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <LogisticsProvider>
      <MainLayout />
    </LogisticsProvider>
  );
}
