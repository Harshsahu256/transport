/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics } from '../context/LogisticsContext';
import { UserRole } from '../types';
import {
  LayoutDashboard,
  Building2,
  Package,
  CreditCard,
  FileText,
  Truck,
  Layers,
  Database,
  TruckIcon,
  Users,
  CheckSquare,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Bell,
  UserCheck,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { activeRole, activeTransporterId, notifications } = useLogistics();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const unreadNotifsCount = (notifications || []).filter(n => 
    activeRole === 'transporter_partner' ? n.transporterId === activeTransporterId && !n.isRead : false
  ).length;

  const navItems: Record<UserRole, { id: string; label: string; icon: React.ReactNode; badge?: number }[]> = {
    super_admin: [
      { id: 'dashboard', label: 'Dashboard Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'companies', label: 'Companies', icon: <Building2 className="w-4 h-4" /> },
      { id: 'transporters', label: 'Transporters Directory', icon: <Truck className="w-4 h-4" /> },
      { id: 'packages', label: 'Billing Packages Manager', icon: <Package className="w-4 h-4" /> },
      { id: 'ledger', label: 'Revenue Ledger & Payment History', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'logs', label: 'System Activity Logs', icon: <FileText className="w-4 h-4" /> },
      { id: 'reports', label: 'Super Admin Reports', icon: <TrendingUp className="w-4 h-4" /> },
    ],
    company_manager: [
      { id: 'dashboard', label: 'Operations Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'shipments', label: 'Shipments & LRs', icon: <Truck className="w-4 h-4" /> },
      { id: 'transporters', label: 'Transporter Network', icon: <Users className="w-4 h-4" /> },
      { id: 'erp', label: 'ERP & Tally / SAP Sync', icon: <Database className="w-4 h-4" /> },
    ],
    transporter_partner: [
      { id: 'dashboard', label: 'Transporter Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'credit_store', label: 'Billing & Credit Store', icon: <DollarSign className="w-4 h-4" /> },
      { id: 'vehicles', label: 'Vehicle Inventory (Fleet)', icon: <TruckIcon className="w-4 h-4" /> },
      { id: 'drivers', label: 'Driver Rosters', icon: <Users className="w-4 h-4" /> },
      { id: 'shipments', label: 'Assigned Shipments & Dispatch', icon: <Layers className="w-4 h-4" /> },
      // Performance Reports hidden as requested by user
      // { id: 'reports', label: 'Performance Reports', icon: <TrendingUp className="w-4 h-4" /> },
      // Notifications hidden as requested by user
      // { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadNotifsCount },
      { id: 'profile', label: 'Transporter Profile', icon: <UserCheck className="w-4 h-4" /> },
    ],
  };

  const currentNav = navItems[activeRole] || navItems.super_admin;

  return (
    <aside className={`${isCollapsed ? 'w-20' : 'w-64'} bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-[calc(100vh-4rem)] transition-all duration-300 relative group`}>
      {/* Collapse / Expand Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs flex items-center justify-center z-20 cursor-pointer transition-transform hover:scale-110"
      >
        {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      <div className="p-4">
        {!isCollapsed && (
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2 truncate">
            {activeRole === 'super_admin' ? 'Super Admin Panel' : activeRole === 'company_manager' ? 'Tenant Operations' : 'Transporter Fleet Panel'}
          </p>
        )}
        <nav className="space-y-1">
          {currentNav.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <div className="flex items-center gap-3 truncate">
                  <span className={isActive ? 'text-white' : 'text-slate-500'}>{item.icon}</span>
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!isCollapsed && item.badge !== undefined && item.badge > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {!isCollapsed && (
        <div className="mt-auto p-4 border-t border-slate-100">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
            <img
              src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png"
              alt="ProofTrack"
              className="h-7 w-auto object-contain mb-2"
            />
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              <span className="text-[11px] font-bold text-slate-800">ProofTrack Cloud Secure</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              All freight transactions are secured with 256-bit GSTIN encryption & E-Way verification.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
};
