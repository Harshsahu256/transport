/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics } from '../context/LogisticsContext';
import { Shield, Building2, Truck, Bell, ChevronDown, LogOut } from 'lucide-react';

export const Header: React.FC = () => {
  const { 
    activeRole, setActiveRole, companies, activeTenantId, setActiveTenantId, 
    transporters, activeTransporterId, setActiveTransporterId, notifications, markNotificationRead, 
    setIsViewingCompanyLanding 
  } = useLogistics();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const activeCompany = companies.find(c => c.id === activeTenantId) || companies[0];
  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const currentCompanyTransporters = transporters.filter(t => t.companyId === activeCompany?.id);

  const transNotifications = (notifications || []).filter(n =>
    activeRole === 'transporter_partner' ? n.transporterId === activeTransporter?.id : true
  );
  const unreadCount = transNotifications.filter(n => !n.isRead).length;
  const latestNotifications = transNotifications.slice(0, 5);

  return (
    <header className="h-[68px] bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      {/* Brand Zone */}
      <div className="flex items-center justify-center shrink-0 w-64 h-full border-r border-slate-200 -ml-6 px-2 bg-white overflow-hidden">
        <img 
          src="/assets/aistudio/prooftrack-logo-removebg-preview_da9ed7f6.png" 
          alt="ProofTrack" 
          className="h-[52px] sm:h-[56px] w-auto max-w-full object-contain"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      </div>

      {/* Middle Zone / Active Tenant & Role Status */}
      <div className="hidden lg:flex items-center gap-3 bg-slate-50 border border-slate-200/80 px-4 py-1.5 rounded-full text-xs text-slate-600">
        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
        {activeRole === 'super_admin' ? (
          <>
            <span className="font-semibold text-slate-900">SaaS Super Admin:</span>
            <span className="font-medium text-slate-700">Platform Owner & Multi-Tenant Control</span>
          </>
        ) : activeRole === 'company_manager' ? (
          <>
            <span className="font-semibold text-slate-900">Active Tenant:</span>
            <span className="font-medium text-slate-700">{activeCompany?.name || 'Logistics Company'}</span>
            <span className="text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded ml-1 font-mono">
              GSTIN: {activeCompany?.gstin || 'N/A'}
            </span>
          </>
        ) : (
          <>
            <span className="font-semibold text-slate-900">Fleet Partner:</span>
            <span className="font-medium text-slate-700">{activeTransporter?.name || 'Transporter'}</span>
            <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded ml-1">
              Company: {activeTransporter?.companyName || activeCompany?.name}
            </span>
          </>
        )}
      </div>

      {/* Right Zone: Notification, Role Action & Logout */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors relative cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-3 px-4 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Notifications</span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold">{unreadCount} Unread</span>
              </div>
              <div className="space-y-2.5 max-h-72 overflow-y-auto text-xs">
                {latestNotifications.length > 0 ? (
                  latestNotifications.map(n => (
                    <div key={n.id} onClick={() => markNotificationRead(n.id)} className={`p-2 rounded-lg border cursor-pointer transition-colors ${n.isRead ? 'bg-white border-slate-100' : 'bg-indigo-50/60 border-indigo-100'}`}>
                      <p className="font-semibold text-slate-800">{n.title}</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block font-mono">{n.timestamp}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-4 text-slate-400">No notifications.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 1. SAAS SUPER ADMIN HEADER ACTION: Switch to Any Registered Company */}
        {activeRole === 'super_admin' && (
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-3 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
              title="Switch to Registered Company Panel"
            >
              <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <Shield className="w-3.5 h-3.5" />
              </div>
              <div className="text-left hidden sm:block">
                <div className="text-[10px] text-slate-300 font-normal leading-none">SaaS Super Admin</div>
                <div className="font-bold tracking-tight text-white mt-0.5">Switch to Company</div>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showRoleMenu ? 'rotate-180' : ''}`} />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 overflow-hidden">
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Registered Companies</p>
                  <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold">{companies.length} Tenants</span>
                </div>

                <div className="p-1.5 space-y-1 max-h-60 overflow-y-auto">
                  {companies.map(comp => (
                    <button
                      key={comp.id}
                      onClick={() => {
                        setActiveTenantId(comp.id);
                        setActiveRole('company_manager');
                        setShowRoleMenu(false);
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-indigo-50 text-slate-700 transition-colors cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{comp.name}</p>
                        <p className="text-[10px] text-indigo-600 font-mono">GSTIN: {comp.gstin}</p>
                      </div>
                      <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold">Open →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. COMPANY MANAGER HEADER ACTION: Switch to Linked Transporters ONLY (No Super Admin option) */}
        {activeRole === 'company_manager' && (
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-3 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
              title="Switch to Transporter Partner"
            >
              <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <Building2 className="w-3.5 h-3.5" />
              </div>
              <div className="text-left hidden sm:block">
                <div className="text-[10px] text-slate-300 font-normal leading-none">{activeCompany?.name || 'Company Portal'}</div>
                <div className="font-bold tracking-tight text-white mt-0.5">Switch to Transporter</div>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showRoleMenu ? 'rotate-180' : ''}`} />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 overflow-hidden">
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Company Transporters</p>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">{currentCompanyTransporters.length} Partners</span>
                </div>

                <div className="p-1.5 space-y-1 max-h-60 overflow-y-auto">
                  {currentCompanyTransporters.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No transporters onboarded under this company.</p>
                  ) : (
                    currentCompanyTransporters.map(trans => (
                      <button
                        key={trans.id}
                        onClick={() => {
                          setActiveTransporterId(trans.id);
                          setActiveRole('transporter_partner');
                          setShowRoleMenu(false);
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-emerald-50 text-slate-700 transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{trans.name}</p>
                          <p className="text-[10px] text-emerald-700 font-mono">GSTIN: {trans.gstin}</p>
                        </div>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Open →</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. TRANSPORTER PARTNER HEADER: Static Badge Only (Switch Role dropdown is completely removed!) */}
        {activeRole === 'transporter_partner' && (
          <div className="flex items-center gap-3 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs">
            <div className="w-6 h-6 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <Truck className="w-3.5 h-3.5" />
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-[10px] text-slate-300 font-normal leading-none">Transporter Partner</div>
              <div className="font-bold tracking-tight text-white mt-0.5 max-w-[150px] truncate">
                {activeTransporter?.name || 'Fleet Operator'}
              </div>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <button
          onClick={() => setIsViewingCompanyLanding(true)}
          className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
          title="Logout & Return to Landing Page"
        >
          <LogOut className="w-3.5 h-3.5 text-rose-600" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
