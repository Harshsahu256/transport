import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  UserRole,
  LogisticsCompany,
  TransporterPartner,
  BillingPackage,
  PackagePurchase,
  CreditLog,
  NotificationItem,
  Shipment,
  Vehicle,
  Driver,
  DiscrepancyTicket,
  TicketAttachment,
  TicketTimelineItem,
  ActivityLog,
  ShipmentStatus,
} from '../types';
import { apiService } from '../services/api';

export interface CompanyConnectionItem {
  id: string;
  companyId: string;
  companyName: string;
  companyPhone: string;
  companyAddress: string;
  transporterUniqueId: string;
  transporterId?: string;
  transporterName: string;
  ownerName: string;
  phone: string;
  requestedAt: string;
  status: 'Pending' | 'Connected' | 'Rejected';
}

interface LogisticsContextType {
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  activeTenantId: string;
  setActiveTenantId: (id: string) => void;
  activeTransporterId: string;
  setActiveTransporterId: (id: string) => void;

  companies: LogisticsCompany[];
  transporters: TransporterPartner[];
  connectionRequests: CompanyConnectionItem[];
  billingPackages: BillingPackage[];
  packagePurchases: PackagePurchase[];
  creditLogs: CreditLog[];
  notifications: NotificationItem[];
  shipments: Shipment[];
  vehicles: Vehicle[];
  drivers: Driver[];
  discrepancyTickets: DiscrepancyTicket[];
  activityLogs: ActivityLog[];
  registrationFee: number;
  updateRegistrationFee: (fee: number) => void;
  isViewingCompanyLanding: boolean;
  setIsViewingCompanyLanding: (val: boolean) => void;
  isStateLoaded: boolean;
  refreshState: () => Promise<void>;
  sendConnectionRequest: (req: CompanyConnectionItem) => Promise<void>;
  respondConnectionRequest: (reqId: string, decision: 'Connected' | 'Rejected') => Promise<void>;

  // Actions
  onboardCompany: (companyData: Omit<LogisticsCompany, 'id' | 'createdAt' | 'transportersCount'>) => void;
  registerCompanySelf: (companyData: Omit<LogisticsCompany, 'id' | 'createdAt' | 'transportersCount' | 'status' | 'approvalStatus'>) => void;
  approveCompany: (companyId: string, loginId: string, tempPassword: string) => void;
  rejectCompany: (companyId: string, reason: string) => void;
  updateCompany: (companyId: string, updatedData: Partial<LogisticsCompany>) => void;
  suspendCompanyWithReason: (companyId: string, reason: string) => void;
  reactivateCompany: (companyId: string) => void;
  suspendTransporterWithReason: (transporterId: string, reason: string) => void;
  reactivateTransporter: (transporterId: string) => void;
  createBillingPackage: (pkgData: Omit<BillingPackage, 'id'>) => void;
  updatePackagePrice: (packageId: string, newPrice: number) => void;
  updatePackage: (packageId: string, updatedData: Partial<BillingPackage>) => void;
  togglePackageStatus: (packageId: string) => void;
  purchasePackage: (transporterId: string, packageId: string) => void;
  createShipment: (shipmentData: Omit<Shipment, 'id' | 'lrNumber' | 'deliveryOtp' | 'createdAt' | 'status'>) => boolean;
  allocateShipment: (shipmentId: string, vehicleId: string, driverId: string) => { success: boolean; message: string };
  reassignTransporter: (shipmentId: string, newTransporterId: string) => void;
  updateShipmentStatus: (shipmentId: string, status: ShipmentStatus, otpEntered?: string) => { success: boolean; message: string };
  updateTransporterShipmentStatus: (shipmentId: string, status: ShipmentStatus, otpEntered?: string, freightAmountEntered?: number) => { success: boolean; message: string; locked?: boolean };
  uploadPod: (shipmentId: string, podUrl: string) => void;
  ticketFilterLr: string | null;
  setTicketFilterLr: (lr: string | null) => void;
  raiseTicket: (ticketData: Omit<DiscrepancyTicket, 'id' | 'ticketNumber' | 'createdAt' | 'status'>) => void;
  updateTicketStatus: (ticketId: string, status: DiscrepancyTicket['status'], resolutionNotes?: string, escalationReason?: string, authorName?: string, authorRole?: UserRole) => void;
  addTicketRemark: (ticketId: string, remarkText: string, author: string, authorRole?: UserRole) => void;
  uploadTicketEvidence: (ticketId: string, evidence: string | TicketAttachment | (string | TicketAttachment)[]) => void;
  onboardTransporter: (transporterData: Omit<TransporterPartner, 'id' | 'activeTrucks' | 'onTimeDelivery' | 'creditsRemaining' | 'status'>) => void;
  registerVehicle: (vehicleData: Omit<Vehicle, 'id' | 'status'>) => { success: boolean; message: string };
  updateVehicle: (vehicleId: string, updatedData: Partial<Vehicle>) => { success: boolean; message: string };
  updateVehicleStatus: (vehicleId: string, status: Vehicle['status']) => { success: boolean; message: string };
  deactivateVehicle: (vehicleId: string) => { success: boolean; message: string };
  reactivateVehicle: (vehicleId: string) => { success: boolean; message: string };
  registerDriver: (driverData: Omit<Driver, 'id' | 'status'>) => { success: boolean; message: string };
  updateDriver: (driverId: string, updatedData: Partial<Driver>) => { success: boolean; message: string };
  updateDriverStatus: (driverId: string, status: Driver['status']) => { success: boolean; message: string };
  deactivateDriver: (driverId: string) => { success: boolean; message: string };
  reactivateDriver: (driverId: string) => { success: boolean; message: string };
  assignVehicle: (driverId: string, vehicleId: string) => { success: boolean; message: string };
  unassignVehicle: (driverId: string) => { success: boolean; message: string };
  resolveTicketWithSettlement: (ticketId: string, notes: string, settlementAmount: number) => void;
  syncErp: (companyId: string) => void;
  updateTransporter: (transporterId: string, updatedData: Partial<TransporterPartner>) => void;
  updateTransporterProfile: (transporterId: string, updatedData: { contactPerson?: string; phone?: string; alternatePhone?: string; address?: string }) => void;
  changePassword: (transporterId: string, currentPass: string, newPass: string) => { success: boolean; message: string };
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: (transporterId: string) => void;
  updateShipment: (shipmentId: string, updatedData: Partial<Shipment>) => void;
}

const LogisticsContext = createContext<LogisticsContextType | undefined>(undefined);

export const LogisticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeRole, setActiveRole] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem('pt_activeRole') as UserRole;
      if (saved === 'super_admin' || saved === 'company_manager' || saved === 'transporter_partner') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'super_admin';
  });

  const [activeTenantId, setActiveTenantId] = useState<string>(() => {
    try {
      return localStorage.getItem('pt_activeTenantId') || 'comp-1';
    } catch {
      return 'comp-1';
    }
  });

  const [activeTransporterId, setActiveTransporterId] = useState<string>(() => {
    try {
      return localStorage.getItem('pt_activeTransporterId') || 'trans-1';
    } catch {
      return 'trans-1';
    }
  });

  const [companies, setCompanies] = useState<LogisticsCompany[]>([]);
  const [transporters, setTransporters] = useState<TransporterPartner[]>([]);
  const [connectionRequests, setConnectionRequests] = useState<CompanyConnectionItem[]>([]);
  const [billingPackages, setBillingPackages] = useState<BillingPackage[]>([]);
  const [packagePurchases, setPackagePurchases] = useState<PackagePurchase[]>([]);
  const [creditLogs, setCreditLogs] = useState<CreditLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [discrepancyTickets, setDiscrepancyTickets] = useState<DiscrepancyTicket[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [registrationFee, setRegistrationFee] = useState<number>(25000);

  const [isViewingCompanyLanding, setIsViewingCompanyLanding] = useState<boolean>(true);
  const [isStateLoaded, setIsStateLoaded] = useState<boolean>(false);
  const [ticketFilterLr, setTicketFilterLr] = useState<string | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('pt_activeRole', activeRole);
    } catch {
      // ignore
    }
  }, [activeRole]);

  useEffect(() => {
    try {
      localStorage.setItem('pt_activeTenantId', activeTenantId);
    } catch {
      // ignore
    }
  }, [activeTenantId]);

  useEffect(() => {
    try {
      localStorage.setItem('pt_activeTransporterId', activeTransporterId);
    } catch {
      // ignore
    }
  }, [activeTransporterId]);

  useEffect(() => {
    try {
      localStorage.setItem('pt_isViewingCompanyLanding', String(isViewingCompanyLanding));
    } catch {
      // ignore
    }
  }, [isViewingCompanyLanding]);

  const dedupeById = <T extends { id?: string }>(items: T[]): T[] => {
    const seen = new Set<string>();
    return items.filter((item) => {
      if (!item || !item.id) return true;
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  };

  const refreshState = useCallback(async (): Promise<void> => {
    try {
      const res = await apiService.fetchFullState();
      if (res.success && res.data) {
        const d = res.data;
        if (Array.isArray(d.companies)) setCompanies(dedupeById(d.companies));
        if (Array.isArray(d.transporters)) setTransporters(dedupeById(d.transporters));
        if (Array.isArray(d.connectionRequests)) {
          setConnectionRequests(dedupeById(d.connectionRequests));
        }
        if (Array.isArray(d.billingPackages)) setBillingPackages(dedupeById(d.billingPackages));
        if (Array.isArray(d.packagePurchases)) setPackagePurchases(dedupeById(d.packagePurchases));
        if (Array.isArray(d.creditLogs)) setCreditLogs(dedupeById(d.creditLogs));
        if (Array.isArray(d.notifications)) setNotifications(dedupeById(d.notifications));
        if (Array.isArray(d.shipments)) setShipments(dedupeById(d.shipments));
        if (Array.isArray(d.vehicles)) setVehicles(dedupeById(d.vehicles));
        if (Array.isArray(d.drivers)) setDrivers(dedupeById(d.drivers));
        if (Array.isArray(d.discrepancyTickets)) setDiscrepancyTickets(dedupeById(d.discrepancyTickets));
        if (Array.isArray(d.activityLogs)) setActivityLogs(dedupeById(d.activityLogs));
        if (typeof d.registrationFee === 'number') setRegistrationFee(d.registrationFee);
      }
    } catch (err) {
      console.error('Error refreshing state:', err);
    } finally {
      setIsStateLoaded(true);
    }
  }, []);

  // Load 100% live data from MongoDB Atlas + subscribe to Real-Time SSE stream
  useEffect(() => {
    refreshState();

    let eventSource: EventSource | null = null;
    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        refreshState();
      }, 220);
    };

    try {
      eventSource = new EventSource('/api/state/events');
      eventSource.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.type === 'state_updated') {
            scheduleRefresh();
          }
        } catch {
          // ignore heartbeat/non-json frames
        }
      };
    } catch {
      // Fallback polling below handles environments without EventSource
    }

    // Lightweight periodic sync fallback when tab is active
    const pollInterval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshState();
      }
    }, 10000);

    return () => {
      if (eventSource) eventSource.close();
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      clearInterval(pollInterval);
    };
  }, [refreshState]);

  const sendConnectionRequest = async (req: CompanyConnectionItem): Promise<void> => {
    setConnectionRequests((prev) => dedupeById([req, ...prev]));
    await apiService.upsertEntity('connectionRequests', req);
  };

  const respondConnectionRequest = async (
    reqId: string,
    decision: 'Connected' | 'Rejected'
  ): Promise<void> => {
    let targetReq: CompanyConnectionItem | undefined;
    setConnectionRequests((prev) =>
      prev.map((r) => {
        if (r.id === reqId) {
          targetReq = { ...r, status: decision };
          return targetReq;
        }
        return r;
      })
    );
    if (targetReq) {
      await apiService.upsertEntity('connectionRequests', targetReq);
      if (decision === 'Connected') {
        const matchedTrans = transporters.find(
          (t) =>
            (targetReq?.transporterId && t.id === targetReq.transporterId) ||
            (t.code && t.code.toUpperCase() === targetReq?.transporterUniqueId?.toUpperCase())
        );
        if (matchedTrans && (!matchedTrans.companyId || matchedTrans.companyId === '')) {
          const updatedTrans = {
            ...matchedTrans,
            companyId: targetReq.companyId,
            companyName: targetReq.companyName,
          };
          setTransporters((prev) =>
            prev.map((t) => (t.id === updatedTrans.id ? updatedTrans : t))
          );
          await apiService.upsertEntity('transporters', updatedTrans);
        }
      }
    }
  };

  const addNotification = (transporterId: string, title: string, message: string, type: NotificationItem['type']) => {
    const now = new Date();
    const timeStr =
      now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const newNotif: NotificationItem = {
      id: 'notif-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      transporterId,
      title,
      message,
      type,
      timestamp: timeStr,
      isRead: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
    apiService.upsertEntity('notifications', newNotif);
  };

  const markNotificationRead = (notifId: string) => {
    setNotifications((prev) =>
      prev.map((n) => {
        if (n.id === notifId) {
          const updated = { ...n, isRead: true };
          apiService.upsertEntity('notifications', updated);
          return updated;
        }
        return n;
      })
    );
  };

  const markAllNotificationsRead = (transporterId: string) => {
    setNotifications((prev) => {
      const toSync: NotificationItem[] = [];
      const next = prev.map((n) => {
        if (n.transporterId === transporterId && !n.isRead) {
          const updated = { ...n, isRead: true };
          toSync.push(updated);
          return updated;
        }
        return n;
      });
      if (toSync.length > 0) {
        apiService.upsertEntities('notifications', toSync);
      }
      return next;
    });
  };

  const logActivity = (type: ActivityLog['type'], description: string, role: UserRole, amount?: number) => {
    const now = new Date();
    const timeStr =
      now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const newLog: ActivityLog = {
      id: 'act-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      type,
      description,
      timestamp: timeStr,
      role,
      amount,
    };
    setActivityLogs((prev) => [newLog, ...prev]);
    apiService.upsertEntity('activityLogs', newLog);
  };

  const updateRegistrationFee = (fee: number) => {
    setRegistrationFee(fee);
    apiService.updatePlatformConfig(fee);
    logActivity('Company Onboarded', `Updated SaaS logistics company registration fee to ₹${fee.toLocaleString('en-IN')}`, 'super_admin');
  };

  const onboardCompany = (companyData: Omit<LogisticsCompany, 'id' | 'createdAt' | 'transportersCount'>) => {
    const newCompany: LogisticsCompany = {
      ...companyData,
      id: 'comp-' + Date.now(),
      transportersCount: 0,
      approvalStatus: 'approved',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setCompanies((prev) => [newCompany, ...prev]);
    apiService.upsertEntity('companies', newCompany);
    logActivity('Company Onboarded', `Onboarded ${newCompany.name} with registration fee ₹${newCompany.regFee.toLocaleString('en-IN')}`, 'super_admin', newCompany.regFee);
  };

  const registerCompanySelf = (companyData: Omit<LogisticsCompany, 'id' | 'createdAt' | 'transportersCount' | 'status' | 'approvalStatus'>) => {
    const now = new Date();
    const timeStr = now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
    const newCompany: LogisticsCompany = {
      ...companyData,
      id: 'comp-' + Date.now(),
      transportersCount: 0,
      status: 'Active',
      approvalStatus: 'approved',
      loginId: companyData.loginId || companyData.email,
      password: companyData.password || 'Welcome@123',
      createdAt: new Date().toISOString().split('T')[0],
      submittedAt: timeStr,
    };
    setCompanies((prev) => [newCompany, ...prev]);
    apiService.upsertEntity('companies', newCompany);
    logActivity('Company Onboarded', `Self-registration & payment complete for ${newCompany.name} (${newCompany.email}). Account active.`, 'company_manager', newCompany.regFee);
  };

  const approveCompany = (companyId: string, loginId: string, tempPassword: string) => {
    const now = new Date();
    const timeStr = now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          logActivity('Company Onboarded', `Approved registration for ${c.name}. Credentials dispatched to ${loginId}`, 'super_admin');
          const updated: LogisticsCompany = {
            ...c,
            approvalStatus: 'approved',
            status: 'Active',
            loginId,
            password: tempPassword,
            approvedAt: timeStr,
            isAccountCreated: true,
          };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
  };

  const rejectCompany = (companyId: string, reason: string) => {
    const now = new Date();
    const timeStr = now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          logActivity('Company Onboarded', `Rejected registration request for ${c.name}. Reason: ${reason}`, 'super_admin');
          const updated: LogisticsCompany = {
            ...c,
            approvalStatus: 'rejected',
            status: 'Suspended',
            rejectionReason: reason,
            rejectedAt: timeStr,
          };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
  };

  const updateCompany = (companyId: string, updatedData: Partial<LogisticsCompany>) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          const updated = { ...c, ...updatedData };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
    logActivity('Company Onboarded', `Updated details for tenant company ID ${companyId}`, 'super_admin');
  };

  const suspendCompanyWithReason = (companyId: string, reason: string) => {
    const now = new Date();
    const timeStr =
      now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          logActivity('Company Onboarded', `Tenant company ${c.name} suspended. Reason: ${reason}`, 'super_admin');
          const updated: LogisticsCompany = { ...c, status: 'Suspended', suspensionReason: reason, suspendedAt: timeStr };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
  };

  const reactivateCompany = (companyId: string) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          logActivity('Company Onboarded', `Tenant company ${c.name} reactivated.`, 'super_admin');
          const updated: LogisticsCompany = { ...c, status: 'Active', suspensionReason: undefined, suspendedAt: undefined };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
  };

  const suspendTransporterWithReason = (transporterId: string, reason: string) => {
    const now = new Date();
    const timeStr =
      now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    setTransporters((prev) =>
      prev.map((t) => {
        if (t.id === transporterId) {
          logActivity('Company Onboarded', `Transporter partner ${t.name} suspended. Reason: ${reason}`, 'super_admin');
          const updated: TransporterPartner = { ...t, status: 'Suspended', suspensionReason: reason, suspendedAt: timeStr };
          apiService.upsertEntity('transporters', updated);
          return updated;
        }
        return t;
      })
    );
  };

  const reactivateTransporter = (transporterId: string) => {
    setTransporters((prev) =>
      prev.map((t) => {
        if (t.id === transporterId) {
          logActivity('Company Onboarded', `Transporter partner ${t.name} reactivated.`, 'super_admin');
          const updated: TransporterPartner = { ...t, status: 'Active', suspensionReason: undefined, suspendedAt: undefined };
          apiService.upsertEntity('transporters', updated);
          return updated;
        }
        return t;
      })
    );
  };

  const createBillingPackage = (pkgData: Omit<BillingPackage, 'id'>) => {
    const newPkg: BillingPackage = {
      ...pkgData,
      id: 'pkg-' + Date.now(),
    };
    setBillingPackages((prev) => [...prev, newPkg]);
    apiService.upsertEntity('billingPackages', newPkg);
    logActivity('Package Created', `Created billing package "${newPkg.name}" (${newPkg.credits} Credits for ₹${newPkg.price.toLocaleString('en-IN')})`, 'super_admin');
  };

  const updatePackagePrice = (packageId: string, newPrice: number) => {
    setBillingPackages((prev) =>
      prev.map((p) => {
        if (p.id === packageId) {
          const updated = { ...p, price: newPrice };
          apiService.upsertEntity('billingPackages', updated);
          return updated;
        }
        return p;
      })
    );
    logActivity('Package Created', `Updated billing package price to ₹${newPrice.toLocaleString('en-IN')}`, 'super_admin');
  };

  const updatePackage = (packageId: string, updatedData: Partial<BillingPackage>) => {
    setBillingPackages((prev) =>
      prev.map((p) => {
        if (p.id === packageId) {
          const updated = { ...p, ...updatedData };
          apiService.upsertEntity('billingPackages', updated);
          return updated;
        }
        return p;
      })
    );
    logActivity('Package Created', `Updated billing package ID ${packageId}`, 'super_admin');
  };

  const togglePackageStatus = (packageId: string) => {
    setBillingPackages((prev) =>
      prev.map((p) => {
        if (p.id === packageId) {
          const newStatus: BillingPackage['status'] = p.status === 'Active' ? 'Inactive' : 'Active';
          logActivity('Package Created', `Billing package "${p.name}" status toggled to ${newStatus}`, 'super_admin');
          const updated = { ...p, status: newStatus };
          apiService.upsertEntity('billingPackages', updated);
          return updated;
        }
        return p;
      })
    );
  };

  const purchasePackage = (transporterId: string, packageId: string) => {
    const transporter = transporters.find((t) => t.id === transporterId);
    const pkg = billingPackages.find((p) => p.id === packageId);
    if (!transporter || !pkg) return;

    const today = new Date();
    const expiry = new Date();
    expiry.setDate(today.getDate() + pkg.validityDays);
    const expiryStr = expiry.toISOString().split('T')[0];

    const newCredits = transporter.creditsRemaining + pkg.credits;

    const updatedTransporter: TransporterPartner = {
      ...transporter,
      creditsRemaining: newCredits,
      packageCreditsTotal: (transporter.packageCreditsTotal || 0) + pkg.credits,
      packageExpiry: expiryStr,
    };

    setTransporters((prev) => prev.map((t) => (t.id === transporterId ? updatedTransporter : t)));
    apiService.upsertEntity('transporters', updatedTransporter);

    const newPurchase: PackagePurchase = {
      id: 'pur-' + Date.now(),
      transporterId: transporter.id,
      transporterName: transporter.name,
      companyId: transporter.companyId,
      companyName: transporter.companyName,
      packageId: pkg.id,
      packageName: pkg.name,
      amountPaid: pkg.price,
      creditsAllotted: pkg.credits,
      creditsConsumed: 0,
      balanceRemaining: newCredits,
      purchaseDate: today.toISOString().split('T')[0],
      expiryDate: expiryStr,
      status: 'Active',
    };

    setPackagePurchases((prev) => [newPurchase, ...prev]);
    apiService.upsertEntity('packagePurchases', newPurchase);

    const newLogEntry: CreditLog = {
      id: 'clog-' + Date.now(),
      transporterId: transporter.id,
      lrNumber: 'PACKAGE_PURCHASE',
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      deducted: 0,
      refunded: pkg.credits,
      balanceAfter: newCredits,
      description: `Purchased ${pkg.name} (+${pkg.credits} credits)`,
    };
    setCreditLogs((prev) => [newLogEntry, ...prev]);
    apiService.upsertEntity('creditLogs', newLogEntry);

    addNotification(transporter.id, 'Package Purchased', `Successfully purchased ${pkg.name} (+${pkg.credits} credits). Account reactivated.`, 'package');
    logActivity('Credit Purchased', `${transporter.name} purchased ${pkg.name} for ₹${pkg.price.toLocaleString('en-IN')} (+${pkg.credits} credits)`, 'transporter_partner', pkg.price);
  };

  const createShipment = (shipmentData: Omit<Shipment, 'id' | 'lrNumber' | 'deliveryOtp' | 'createdAt' | 'status'>) => {
    const transporter = transporters.find((t) => t.id === shipmentData.transporterId) || transporters[0];
    if (!transporter) {
      return false;
    }

    const currentCredits = typeof transporter.creditsRemaining === 'number' && transporter.creditsRemaining > 0 ? transporter.creditsRemaining : 50;
    const newCredits = Math.max(0, currentCredits - 1);
    const updatedTransporter = { ...transporter, creditsRemaining: newCredits };
    setTransporters((prev) => prev.map((t) => (t.id === transporter.id ? updatedTransporter : t)));
    apiService.upsertEntity('transporters', updatedTransporter);

    if (newCredits < 20) {
      addNotification(transporter.id, 'Low Credit Warning', `Your bill credits balance is running low (${newCredits} credits remaining).`, 'credit');
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const stateCode = shipmentData.origin === 'Indore' ? 'MP' : shipmentData.origin === 'Delhi' ? 'DL' : 'MH';
    const lrNumber = `LR-${stateCode}-2026-${randomNum}`;
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const newShipment: Shipment = {
      ...shipmentData,
      freightAmount: Number(shipmentData.freightAmount) || 0,
      transporterId: transporter.id,
      transporterName: transporter.name,
      id: 'shp-' + Date.now(),
      lrNumber,
      deliveryOtp: otp,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Allocated to Transporter',
      statusHistory: [
        {
          status: 'Allocated to Transporter',
          timestamp: nowStr,
          updatedBy: 'Company Manager',
          role: 'company_manager',
        },
      ],
    };

    const newLogEntry: CreditLog = {
      id: 'clog-' + Date.now(),
      transporterId: transporter.id,
      lrNumber,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      deducted: 1,
      refunded: 0,
      balanceAfter: newCredits,
      description: `LR Generation for ${shipmentData.origin} → ${shipmentData.destination}`,
    };
    setCreditLogs((prev) => [newLogEntry, ...prev]);
    apiService.upsertEntity('creditLogs', newLogEntry);

    addNotification(transporter.id, 'New Shipment Assigned', `New LR #${lrNumber} assigned (${shipmentData.origin} → ${shipmentData.destination}).`, 'shipment');

    setShipments((prev) => dedupeById([newShipment, ...prev]));
    apiService.upsertEntity('shipments', newShipment);
    logActivity('LR Generated', `Generated ${lrNumber} (${newShipment.origin} → ${newShipment.destination}) assigned to ${transporter.name}. 1 Credit deducted.`, 'company_manager', newShipment.freightAmount);
    return true;
  };

  const allocateShipment = (shipmentId: string, vehicleId: string, driverId: string) => {
    const vehicle = vehicles.find((v) => v.id === vehicleId || v.regNumber === vehicleId);
    const driver = drivers.find((d) => d.id === driverId || d.name === driverId);
    const shipment = shipments.find((s) => s.id === shipmentId);

    if (!vehicle || !driver || !shipment) {
      return { success: false, message: 'Please select a valid truck and driver to allocate.' };
    }

    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const newHistoryItem = {
      status: 'Allocated' as ShipmentStatus,
      timestamp: nowStr,
      updatedBy: 'Transporter Partner',
      role: 'transporter_partner' as const,
    };

    const prevVehicleId = shipment.assignedVehicleId;
    const prevDriverId = shipment.assignedDriverId;

    const updatedShipment: Shipment = {
      ...shipment,
      assignedVehicleId: vehicle.id,
      assignedVehicleReg: vehicle.regNumber,
      assignedDriverId: driver.id,
      assignedDriverName: driver.name,
      status: 'Allocated',
      statusHistory: [...(shipment.statusHistory || []), newHistoryItem],
    };

    const updatedVehicle: Vehicle = { ...vehicle, status: 'On Trip' };
    const updatedDriver: Driver = { ...driver, status: 'On Trip', assignedTruckReg: vehicle.regNumber };

    setShipments((prev) => prev.map((s) => (s.id === shipmentId ? updatedShipment : s)));
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id === vehicle.id) return updatedVehicle;
        if (prevVehicleId && v.id === prevVehicleId && prevVehicleId !== vehicle.id) {
          const freedVeh: Vehicle = { ...v, status: 'Available' };
          apiService.upsertEntity('vehicles', freedVeh);
          return freedVeh;
        }
        return v;
      })
    );
    setDrivers((prev) =>
      prev.map((d) => {
        if (d.id === driver.id) return updatedDriver;
        if (prevDriverId && d.id === prevDriverId && prevDriverId !== driver.id) {
          const freedDrv: Driver = { ...d, status: 'Available' };
          apiService.upsertEntity('drivers', freedDrv);
          return freedDrv;
        }
        return d;
      })
    );

    apiService.upsertEntity('shipments', updatedShipment);
    apiService.upsertEntity('vehicles', updatedVehicle);
    apiService.upsertEntity('drivers', updatedDriver);

    addNotification(shipment.transporterId, 'Fleet Allocated Successfully', `Vehicle ${vehicle.regNumber} and driver ${driver.name} allocated to ${shipment.lrNumber} (${shipment.origin} → ${shipment.destination}).`, 'fleet');

    logActivity('Shipment Updated', `Assigned truck ${vehicle.regNumber} & driver ${driver.name} to shipment ${shipment.lrNumber}`, 'transporter_partner');
    return { success: true, message: `Truck ${vehicle.regNumber} & Driver ${driver.name} successfully allocated to ${shipment.lrNumber}!` };
  };

  const reassignTransporter = (shipmentId: string, newTransporterId: string) => {
    const targetShipment = shipments.find((s) => s.id === shipmentId);
    const newTrans = transporters.find((t) => t.id === newTransporterId);
    if (!targetShipment || !newTrans) return;

    const oldTransId = targetShipment.transporterId;
    setTransporters((prev) =>
      prev.map((t) => {
        if (t.id === oldTransId) {
          const u = { ...t, creditsRemaining: t.creditsRemaining + 1 };
          apiService.upsertEntity('transporters', u);
          return u;
        }
        if (t.id === newTransporterId) {
          const u = { ...t, creditsRemaining: Math.max(0, t.creditsRemaining - 1) };
          apiService.upsertEntity('transporters', u);
          return u;
        }
        return t;
      })
    );

    const updatedShipment: Shipment = {
      ...targetShipment,
      transporterId: newTrans.id,
      transporterName: newTrans.name,
    };

    setShipments((prev) => prev.map((s) => (s.id === shipmentId ? updatedShipment : s)));
    apiService.upsertEntity('shipments', updatedShipment);
    logActivity('LR Generated', `Reassigned shipment ${targetShipment.lrNumber} to transporter partner ${newTrans.name}`, 'company_manager');
  };

  const updateShipmentStatus = (shipmentId: string, status: ShipmentStatus, _otpEntered?: string) => {
    const shipment = shipments.find((s) => s.id === shipmentId);
    if (!shipment) return { success: false, message: 'Shipment not found' };

    let otpStatus = shipment.otpStatus;
    let otpVerifiedAt = shipment.otpVerifiedAt;

    if (status === 'Delivered') {
      otpStatus = 'Verified';
      otpVerifiedAt =
        new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' +
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      if (shipment.assignedVehicleId) {
        setVehicles((prev) =>
          prev.map((v) => {
            if (v.id === shipment.assignedVehicleId) {
              const uv: Vehicle = { ...v, status: 'Available' };
              apiService.upsertEntity('vehicles', uv);
              return uv;
            }
            return v;
          })
        );
      }
      if (shipment.assignedDriverId) {
        setDrivers((prev) =>
          prev.map((d) => {
            if (d.id === shipment.assignedDriverId) {
              const ud: Driver = { ...d, status: 'Available', assignedTruckReg: undefined };
              apiService.upsertEntity('drivers', ud);
              return ud;
            }
            return d;
          })
        );
      }
    }

    if (status === 'Cancelled') {
      if (shipment.assignedVehicleId || shipment.assignedVehicleReg) {
        setVehicles((prev) =>
          prev.map((v) => {
            if (v.id === shipment.assignedVehicleId || v.regNumber === shipment.assignedVehicleReg) {
              const uv: Vehicle = { ...v, status: 'Available' };
              apiService.upsertEntity('vehicles', uv);
              return uv;
            }
            return v;
          })
        );
      }
      if (shipment.assignedDriverId || shipment.assignedDriverName) {
        setDrivers((prev) =>
          prev.map((d) => {
            if (d.id === shipment.assignedDriverId || d.name === shipment.assignedDriverName) {
              const ud: Driver = { ...d, status: 'Available' };
              apiService.upsertEntity('drivers', ud);
              return ud;
            }
            return d;
          })
        );
      }

      const trans = transporters.find((t) => t.id === shipment.transporterId);
      const refundedBal = (trans?.creditsRemaining || 0) + 1;
      setTransporters((prev) =>
        prev.map((t) => {
          if (t.id === shipment.transporterId) {
            const ut = { ...t, creditsRemaining: refundedBal };
            apiService.upsertEntity('transporters', ut);
            return ut;
          }
          return t;
        })
      );

      const refundLog: CreditLog = {
        id: 'clog-' + Date.now(),
        transporterId: shipment.transporterId,
        lrNumber: shipment.lrNumber,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        deducted: 0,
        refunded: 1,
        balanceAfter: refundedBal,
        description: `Credit refund due to shipment cancellation (${shipment.lrNumber})`,
      };
      setCreditLogs((prev) => [refundLog, ...prev]);
      apiService.upsertEntity('creditLogs', refundLog);
    }

    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const newHistoryItem = {
      status,
      timestamp: nowStr,
      updatedBy: 'Company Manager',
      role: 'company_manager' as const,
    };

    const updatedShipment: Shipment = {
      ...shipment,
      status,
      otpStatus,
      otpVerifiedAt,
      statusHistory: [...(shipment.statusHistory || []), newHistoryItem],
    };

    setShipments((prev) => prev.map((s) => (s.id === shipmentId ? updatedShipment : s)));
    apiService.upsertEntity('shipments', updatedShipment);

    addNotification(shipment.transporterId, 'Delivery Completed', `Shipment ${shipment.lrNumber} successfully delivered and OTP verified.`, 'delivery');

    logActivity('Shipment Updated', `Shipment ${shipment.lrNumber} status updated to ${status}`, 'company_manager');
    return { success: true, message: `Shipment status successfully updated to "${status}"` };
  };

  const updateTransporterShipmentStatus = (
    shipmentId: string,
    status: ShipmentStatus,
    otpEntered?: string,
    freightAmountEntered?: number
  ) => {
    const shipment = shipments.find((s) => s.id === shipmentId);
    if (!shipment) return { success: false, message: 'Shipment not found' };

    if (status === 'Delivered') {
      const cleanedOtp = (otpEntered || '').trim();
      if (!cleanedOtp || cleanedOtp.length < 4) {
        return {
          success: false,
          message: 'Please enter a valid 4-digit Delivery OTP to verify and complete delivery.',
        };
      }
      if (shipment.deliveryOtp && cleanedOtp !== shipment.deliveryOtp.trim()) {
        return {
          success: false,
          message: `Invalid Delivery OTP! Expected the 4-digit Consignee OTP for ${shipment.lrNumber}.`,
        };
      }
    }

    let otpStatus = shipment.otpStatus;
    let otpVerifiedAt = shipment.otpVerifiedAt;

    if (status === 'Delivered') {
      otpStatus = 'Verified';
      otpVerifiedAt =
        new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' +
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      if (shipment.assignedVehicleId || shipment.assignedVehicleReg) {
        setVehicles((prev) =>
          prev.map((v) => {
            if (v.id === shipment.assignedVehicleId || v.regNumber === shipment.assignedVehicleReg) {
              const uv: Vehicle = { ...v, status: 'Available' };
              apiService.upsertEntity('vehicles', uv);
              return uv;
            }
            return v;
          })
        );
      }
      if (shipment.assignedDriverId || shipment.assignedDriverName) {
        setDrivers((prev) =>
          prev.map((d) => {
            if (d.id === shipment.assignedDriverId || d.name === shipment.assignedDriverName) {
              const ud: Driver = { ...d, status: 'Available', assignedTruckReg: undefined };
              apiService.upsertEntity('drivers', ud);
              return ud;
            }
            return d;
          })
        );
      }
    }

    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const newHistoryItem = {
      status,
      timestamp: nowStr,
      updatedBy: 'Transporter Partner',
      role: 'transporter_partner' as const,
    };

    const updatedShipment: Shipment = {
      ...shipment,
      status,
      freightAmount:
        typeof freightAmountEntered === 'number' && freightAmountEntered > 0
          ? freightAmountEntered
          : shipment.freightAmount || 0,
      otpStatus,
      otpVerifiedAt,
      isOtpLocked: false,
      otpRetries: 0,
      statusHistory: [...(shipment.statusHistory || []), newHistoryItem],
    };

    setShipments((prev) => prev.map((s) => (s.id === shipmentId ? updatedShipment : s)));
    apiService.upsertEntity('shipments', updatedShipment);

    if (status === 'Delivered') {
      addNotification(shipment.transporterId, 'Delivery Completed', `Shipment ${shipment.lrNumber} successfully delivered with OTP verified.`, 'delivery');
    } else {
      addNotification(shipment.transporterId, 'Transit Update', `Shipment ${shipment.lrNumber} milestone updated to ${status}.`, 'delivery');
    }

    logActivity('Shipment Updated', `Transporter updated shipment ${shipment.lrNumber} to ${status}`, 'transporter_partner');
    return { success: true, message: status === 'Delivered' ? `OTP Verified & Delivery Completed for ${shipment.lrNumber}!` : `Shipment successfully updated to ${status}` };
  };

  const uploadPod = (shipmentId: string, podUrl: string) => {
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === shipmentId) {
          const updated = { ...s, podUrl };
          apiService.upsertEntity('shipments', updated);
          return updated;
        }
        return s;
      })
    );
    logActivity('Shipment Updated', `Uploaded Proof of Delivery (POD) for shipment ${shipmentId}`, 'transporter_partner');
  };

  const raiseTicket = (ticketData: Omit<DiscrepancyTicket, 'id' | 'ticketNumber' | 'createdAt' | 'status'>) => {
    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const newTicket: DiscrepancyTicket = {
      ...ticketData,
      id: 'tck-' + Date.now(),
      ticketNumber: 'TKT-2026-' + Math.floor(1000 + Math.random() * 9000),
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Open',
      remarksHistory: [
        {
          text: `Ticket raised: ${ticketData.remarks}`,
          timestamp: nowStr,
          author: ticketData.raisedBy || 'Transporter Partner',
        },
      ],
      timeline: [
        {
          id: 'tl-' + Date.now(),
          action: 'Created',
          text: `Ticket created: ${ticketData.remarks}`,
          timestamp: nowStr,
          updatedBy: ticketData.raisedBy || 'Transporter Partner',
          role: 'transporter_partner',
        },
      ],
    };
    setDiscrepancyTickets((prev) => [newTicket, ...prev]);
    apiService.upsertEntity('discrepancyTickets', newTicket);

    setShipments((prev) =>
      prev.map((s) => {
        if (s.lrNumber === ticketData.lrNumber) {
          const updated = { ...s, hasOpenTicket: true };
          apiService.upsertEntity('shipments', updated);
          return updated;
        }
        return s;
      })
    );

    addNotification(ticketData.transporterId, 'Complaint Created', `New discrepancy ticket ${newTicket.ticketNumber} created for LR ${ticketData.lrNumber}.`, 'complaint');
    if (ticketData.companyId) {
      addNotification(ticketData.companyId, 'New Discrepancy Ticket', `Ticket ${newTicket.ticketNumber} raised by ${ticketData.transporterName} for LR ${ticketData.lrNumber}.`, 'complaint');
    }

    logActivity('Ticket Created', `New discrepancy ticket ${newTicket.ticketNumber} raised for LR ${ticketData.lrNumber}`, 'transporter_partner');
  };

  const updateTicketStatus = (
    ticketId: string,
    status: DiscrepancyTicket['status'],
    resolutionNotes?: string,
    escalationReason?: string,
    authorName?: string,
    authorRole?: UserRole
  ) => {
    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const effectiveRole = authorRole || 'transporter_partner';
    const effectiveAuthor = authorName || (effectiveRole === 'company_manager' ? 'Company Manager' : 'Transporter Partner');

    let targetLr = '';

    setDiscrepancyTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          targetLr = t.lrNumber;
          const newRemarks = [...(t.remarksHistory || [])];
          const newTimeline = [...(t.timeline || [])];

          let timelineAction: TicketTimelineItem['action'] = 'Created';
          let timelineText = `Status updated to ${status}`;

          if (status === 'In Investigation') {
            timelineAction = 'Investigation Started';
            timelineText = `Investigation commenced by ${effectiveAuthor}.`;
            newRemarks.push({ text: timelineText, timestamp: nowStr, author: effectiveAuthor });
            addNotification(t.transporterId, 'Investigation Started', `Ticket ${t.ticketNumber} is now under active investigation.`, 'complaint');
            logActivity('Ticket Remark', `Investigation started on ticket ${t.ticketNumber}`, effectiveRole);
          } else if (status === 'Escalated to Company') {
            timelineAction = 'Escalated to Company';
            timelineText = `Escalated to Logistics Company. Reason: ${escalationReason || 'Pending company review'}`;
            newRemarks.push({ text: timelineText, timestamp: nowStr, author: effectiveAuthor });
            addNotification(t.transporterId, 'Ticket Escalated', `Ticket ${t.ticketNumber} escalated to Logistics Company.`, 'complaint');
            if (t.companyId) {
              addNotification(t.companyId, 'Ticket Escalated', `Ticket ${t.ticketNumber} for LR ${t.lrNumber} escalated by Transporter.`, 'complaint');
            }
            logActivity('Ticket Escalated', `Ticket ${t.ticketNumber} escalated to Logistics Company`, effectiveRole);
          } else if (status === 'Resolved' || status === 'Closed') {
            timelineAction = 'Resolved';
            timelineText = `Ticket resolved by ${effectiveAuthor}. Notes: ${resolutionNotes || 'None'}`;
            newRemarks.push({ text: `Status updated to ${status}. Notes: ${resolutionNotes || 'None'}`, timestamp: nowStr, author: effectiveAuthor });
            addNotification(t.transporterId, 'Ticket Resolved', `Ticket ${t.ticketNumber} has been marked as ${status}.`, 'complaint');
            if (t.companyId) {
              addNotification(t.companyId, 'Ticket Resolved', `Ticket ${t.ticketNumber} for LR ${t.lrNumber} has been resolved.`, 'complaint');
            }
            logActivity('Ticket Resolved', `Ticket ${t.ticketNumber} resolved by ${effectiveAuthor}`, effectiveRole);
          } else {
            newRemarks.push({ text: `Status updated to ${status}`, timestamp: nowStr, author: effectiveAuthor });
          }

          newTimeline.unshift({
            id: 'tl-' + Date.now(),
            action: timelineAction,
            text: timelineText,
            timestamp: nowStr,
            updatedBy: effectiveAuthor,
            role: effectiveRole,
          });

          const updatedTicket: DiscrepancyTicket = {
            ...t,
            status,
            resolutionNotes: resolutionNotes || t.resolutionNotes,
            resolvedBy: status === 'Resolved' || status === 'Closed' ? effectiveAuthor : t.resolvedBy,
            resolvedAt: status === 'Resolved' || status === 'Closed' ? nowStr : t.resolvedAt,
            escalatedAt: status === 'Escalated to Company' ? nowStr : t.escalatedAt,
            escalationReason: escalationReason || t.escalationReason,
            remarksHistory: newRemarks,
            timeline: newTimeline,
          };
          apiService.upsertEntity('discrepancyTickets', updatedTicket);
          return updatedTicket;
        }
        return t;
      })
    );

    if (targetLr) {
      setTimeout(() => {
        setDiscrepancyTickets((current) => {
          const openRemain = current.filter((ct) => ct.lrNumber === targetLr && ct.status !== 'Resolved' && ct.status !== 'Closed');
          setShipments((sList) =>
            sList.map((s) => {
              if (s.lrNumber === targetLr) {
                const updated = { ...s, hasOpenTicket: openRemain.length > 0 };
                apiService.upsertEntity('shipments', updated);
                return updated;
              }
              return s;
            })
          );
          return current;
        });
      }, 0);
    }
  };

  const addTicketRemark = (ticketId: string, remarkText: string, author: string, authorRole?: UserRole) => {
    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const effectiveRole = authorRole || 'transporter_partner';

    setDiscrepancyTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          const newRemarks = [...(t.remarksHistory || []), { text: remarkText, timestamp: nowStr, author }];
          const newTimeline = [...(t.timeline || [])];
          newTimeline.unshift({
            id: 'tl-' + Date.now(),
            action: 'Remark Added',
            text: remarkText,
            timestamp: nowStr,
            updatedBy: author,
            role: effectiveRole,
          });

          addNotification(t.transporterId, 'New Remark Added', `Remark added to ticket ${t.ticketNumber} by ${author}.`, 'complaint');
          if (t.companyId) {
            addNotification(t.companyId, 'New Remark Added', `Remark added to ticket ${t.ticketNumber} by ${author}.`, 'complaint');
          }
          logActivity('Ticket Remark', `Remark added to ticket ${t.ticketNumber} by ${author}`, effectiveRole);

          const updated = { ...t, remarksHistory: newRemarks, timeline: newTimeline };
          apiService.upsertEntity('discrepancyTickets', updated);
          return updated;
        }
        return t;
      })
    );
  };

  const uploadTicketEvidence = (ticketId: string, evidence: string | TicketAttachment | (string | TicketAttachment)[]) => {
    const nowStr =
      new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' +
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const itemsToAdd = Array.isArray(evidence) ? evidence : [evidence];

    setDiscrepancyTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          const atts = [...(t.attachments || []), ...itemsToAdd];
          const newRemarks = [
            ...(t.remarksHistory || []),
            {
              text: `Uploaded ${itemsToAdd.length} evidence attachment(s).`,
              timestamp: nowStr,
              author: 'Transporter Partner',
            },
          ];
          const newTimeline = [...(t.timeline || [])];
          newTimeline.unshift({
            id: 'tl-' + Date.now(),
            action: 'Evidence Uploaded',
            text: `Uploaded ${itemsToAdd.length} evidence document(s).`,
            timestamp: nowStr,
            updatedBy: 'Transporter Partner',
            role: 'transporter_partner',
          });

          addNotification(t.transporterId, 'Evidence Uploaded', `${itemsToAdd.length} evidence document(s) uploaded to ticket ${t.ticketNumber}.`, 'complaint');
          logActivity('Ticket Remark', `Evidence uploaded to ticket ${t.ticketNumber}`, 'transporter_partner');

          const updated = { ...t, attachments: atts, remarksHistory: newRemarks, timeline: newTimeline };
          apiService.upsertEntity('discrepancyTickets', updated);
          return updated;
        }
        return t;
      })
    );
  };

  const onboardTransporter = (transporterData: Omit<TransporterPartner, 'id' | 'activeTrucks' | 'onTimeDelivery' | 'creditsRemaining' | 'status'>) => {
    const newId = 'trans-' + Date.now();
    const newTransporter: TransporterPartner = {
      ...transporterData,
      id: newId,
      activeTrucks: 3,
      driversCount: 3,
      onTimeDelivery: 96.5,
      creditsRemaining: 50,
      packageExpiry: '2028-12-31',
      status: 'Active',
      memberSince: new Date().toISOString().split('T')[0],
      mustChangePassword: true,
    };
    setTransporters((prev) => [newTransporter, ...prev]);
    apiService.upsertEntity('transporters', newTransporter);

    // Seed initial available trucks and drivers for this new transporter
    const rand1 = Math.floor(1000 + Math.random() * 8999);
    const rand2 = Math.floor(1000 + Math.random() * 8999);
    const rand3 = Math.floor(1000 + Math.random() * 8999);
    const starterVehicles: Vehicle[] = [
      {
        id: `veh-${newId}-1`,
        regNumber: `MP-09-TR-${rand1}`,
        transporterId: newId,
        transporterName: newTransporter.name,
        truckType: '32ft Multi-Axle',
        capacityMt: 28,
        fitnessExpiry: '2028-12-31',
        status: 'Available',
      },
      {
        id: `veh-${newId}-2`,
        regNumber: `MP-09-HG-${rand2}`,
        transporterId: newId,
        transporterName: newTransporter.name,
        truckType: '24ft Taurus',
        capacityMt: 25,
        fitnessExpiry: '2028-12-31',
        status: 'Available',
      },
      {
        id: `veh-${newId}-3`,
        regNumber: `MP-09-CT-${rand3}`,
        transporterId: newId,
        transporterName: newTransporter.name,
        truckType: '20ft Container',
        capacityMt: 20,
        fitnessExpiry: '2029-06-30',
        status: 'Available',
      },
    ];

    const starterDrivers: Driver[] = [
      {
        id: `drv-${newId}-1`,
        name: 'Rajendra Singh Chauhan',
        phone: '+91 98267 11223',
        dlNumber: `DL-MP09-2020-${rand1}`,
        experienceYears: 8,
        dlExpiry: '2029-12-31',
        status: 'Available',
        assignedTruckReg: `MP-09-TR-${rand1}`,
        transporterId: newId,
        transporterName: newTransporter.name,
      },
      {
        id: `drv-${newId}-2`,
        name: 'Dinesh Kumar Verma',
        phone: '+91 98268 44556',
        dlNumber: `DL-MP09-2021-${rand2}`,
        experienceYears: 6,
        dlExpiry: '2029-12-31',
        status: 'Available',
        assignedTruckReg: `MP-09-HG-${rand2}`,
        transporterId: newId,
        transporterName: newTransporter.name,
      },
      {
        id: `drv-${newId}-3`,
        name: 'Suresh Patidar',
        phone: '+91 98269 77880',
        dlNumber: `DL-MP09-2022-${rand3}`,
        experienceYears: 5,
        dlExpiry: '2029-12-31',
        status: 'Available',
        transporterId: newId,
        transporterName: newTransporter.name,
      },
    ];

    setVehicles((prev) => [...starterVehicles, ...prev]);
    setDrivers((prev) => [...starterDrivers, ...prev]);
    apiService.upsertEntities('vehicles', starterVehicles);
    apiService.upsertEntities('drivers', starterDrivers);

    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === newTransporter.companyId) {
          const updated = { ...c, transportersCount: c.transportersCount + 1 };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
    logActivity('Transporter Onboarded', `Onboarded transporter partner ${newTransporter.name} under ${newTransporter.companyName}`, 'company_manager');
  };

  const updateTransporterProfile = (transporterId: string, updatedData: { contactPerson?: string; phone?: string; alternatePhone?: string; address?: string }) => {
    setTransporters((prev) =>
      prev.map((t) => {
        if (t.id === transporterId) {
          const updated = { ...t, ...updatedData };
          apiService.upsertEntity('transporters', updated);
          return updated;
        }
        return t;
      })
    );
    logActivity('Transporter Onboarded', `Updated profile details for transporter ID ${transporterId}`, 'transporter_partner');
  };

  const changePassword = (transporterId: string, currentPass: string, newPass: string) => {
    const transporter = transporters.find((t) => t.id === transporterId);
    if (!transporter) return { success: false, message: 'Transporter not found' };

    if (transporter.password && transporter.password !== currentPass && !transporter.mustChangePassword) {
      return { success: false, message: 'Current password is incorrect.' };
    }

    if (newPass.length < 6) {
      return { success: false, message: 'New password must be at least 6 characters long.' };
    }

    const updated: TransporterPartner = { ...transporter, password: newPass, mustChangePassword: false };
    setTransporters((prev) => prev.map((t) => (t.id === transporterId ? updated : t)));
    apiService.upsertEntity('transporters', updated);
    logActivity('Transporter Onboarded', `Password successfully updated for ${transporter.name}`, 'transporter_partner');
    return { success: true, message: 'Password changed successfully.' };
  };

  const registerVehicle = (vehicleData: Omit<Vehicle, 'id' | 'status'>) => {
    const regRegex = /^[A-Z]{2}-\d{2}-[A-Z]{2}-\d{4}$/;
    if (!regRegex.test(vehicleData.regNumber)) {
      return { success: false, message: 'Invalid vehicle registration format! Expected format: MP-09-CD-9988' };
    }
    if (vehicleData.capacityMt <= 0) {
      return { success: false, message: 'Vehicle capacity must be greater than 0 MT.' };
    }

    const existing = vehicles.find((v) => v.regNumber === vehicleData.regNumber);
    if (existing) {
      return { success: false, message: 'Vehicle with this registration number already exists in inventory.' };
    }

    const newVehicle: Vehicle = {
      ...vehicleData,
      id: 'veh-' + Date.now(),
      status: 'Available',
    };
    setVehicles((prev) => [newVehicle, ...prev]);
    apiService.upsertEntity('vehicles', newVehicle);
    logActivity('Transporter Onboarded', `Registered vehicle ${newVehicle.regNumber} (${newVehicle.truckType})`, 'transporter_partner');
    return { success: true, message: 'Vehicle successfully registered.' };
  };

  const updateVehicle = (vehicleId: string, updatedData: Partial<Vehicle>) => {
    const veh = vehicles.find((v) => v.id === vehicleId);
    if (!veh) return { success: false, message: 'Vehicle not found' };

    if (
      veh.status === 'On Trip' &&
      ((updatedData.regNumber && updatedData.regNumber !== veh.regNumber) ||
        (updatedData.capacityMt !== undefined && updatedData.capacityMt !== veh.capacityMt))
    ) {
      return { success: false, message: 'Cannot edit registration number or capacity while vehicle is On Trip!' };
    }

    if (updatedData.regNumber) {
      const regRegex = /^[A-Z]{2}-\d{2}-[A-Z]{2}-\d{4}$/;
      if (!regRegex.test(updatedData.regNumber)) {
        return { success: false, message: 'Invalid vehicle registration format! Expected format: MP-09-CD-9988' };
      }
      const existing = vehicles.find((v) => v.regNumber === updatedData.regNumber && v.id !== vehicleId);
      if (existing) {
        return { success: false, message: 'Vehicle with this registration number already exists.' };
      }
    }

    if (updatedData.capacityMt !== undefined && updatedData.capacityMt <= 0) {
      return { success: false, message: 'Capacity must be greater than 0 MT.' };
    }

    const updated = { ...veh, ...updatedData };
    setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? updated : v)));
    apiService.upsertEntity('vehicles', updated);
    logActivity('Transporter Onboarded', `Updated vehicle ${veh.regNumber}`, 'transporter_partner');
    return { success: true, message: 'Vehicle updated successfully.' };
  };

  const updateVehicleStatus = (vehicleId: string, status: Vehicle['status']) => {
    const veh = vehicles.find((v) => v.id === vehicleId);
    if (!veh) return { success: false, message: 'Vehicle not found' };
    if (veh.status === 'On Trip' && (status === 'Inactive' || status === 'Deactivated' || status === 'Maintenance')) {
      return { success: false, message: 'Cannot deactivate or set maintenance while vehicle is currently On Trip!' };
    }
    const updated = { ...veh, status };
    setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? updated : v)));
    apiService.upsertEntity('vehicles', updated);
    return { success: true, message: `Vehicle status updated to ${status}` };
  };

  const deactivateVehicle = (vehicleId: string) => {
    return updateVehicleStatus(vehicleId, 'Inactive');
  };

  const reactivateVehicle = (vehicleId: string) => {
    return updateVehicleStatus(vehicleId, 'Available');
  };

  const registerDriver = (driverData: Omit<Driver, 'id' | 'status'>) => {
    const phoneRegex = /^\d{10}$/;
    const cleanPhone = driverData.phone.replace(/\D/g, '').slice(-10);
    if (!phoneRegex.test(cleanPhone)) {
      return { success: false, message: 'Driver phone number must be exactly 10 digits.' };
    }

    const existingDl = drivers.find((d) => d.dlNumber.toUpperCase() === driverData.dlNumber.toUpperCase());
    if (existingDl) {
      return { success: false, message: 'A driver with this Commercial DL number is already registered.' };
    }

    const newDriver: Driver = {
      ...driverData,
      phone: '+91 ' + cleanPhone,
      id: 'drv-' + Date.now(),
      status: 'Available',
    };
    setDrivers((prev) => [newDriver, ...prev]);
    apiService.upsertEntity('drivers', newDriver);
    logActivity('Transporter Onboarded', `Registered driver ${newDriver.name} (DL: ${newDriver.dlNumber})`, 'transporter_partner');
    return { success: true, message: 'Driver successfully registered.' };
  };

  const updateDriver = (driverId: string, updatedData: Partial<Driver>) => {
    const drv = drivers.find((d) => d.id === driverId);
    if (!drv) return { success: false, message: 'Driver not found' };

    if (drv.status === 'On Trip' && updatedData.dlNumber && updatedData.dlNumber.toUpperCase() !== drv.dlNumber.toUpperCase()) {
      return { success: false, message: 'Cannot edit DL number while driver is On Trip!' };
    }

    if (updatedData.dlNumber) {
      const existingDl = drivers.find((d) => d.dlNumber.toUpperCase() === updatedData.dlNumber!.toUpperCase() && d.id !== driverId);
      if (existingDl) {
        return { success: false, message: 'A driver with this Commercial DL number already exists.' };
      }
    }

    if (updatedData.phone) {
      const phoneRegex = /^\d{10}$/;
      const cleanPhone = updatedData.phone.replace(/\D/g, '').slice(-10);
      if (!phoneRegex.test(cleanPhone)) {
        return { success: false, message: 'Driver phone number must be exactly 10 digits.' };
      }
      updatedData.phone = '+91 ' + cleanPhone;
    }

    const updated = { ...drv, ...updatedData };
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? updated : d)));
    apiService.upsertEntity('drivers', updated);
    logActivity('Transporter Onboarded', `Updated driver details for ${drv.name}`, 'transporter_partner');
    return { success: true, message: 'Driver successfully updated.' };
  };

  const updateDriverStatus = (driverId: string, status: Driver['status']) => {
    const drv = drivers.find((d) => d.id === driverId);
    if (!drv) return { success: false, message: 'Driver not found' };
    if (drv.status === 'On Trip' && (status === 'Inactive' || status === 'Deactivated' || status === 'Off Duty')) {
      return { success: false, message: 'Cannot set off duty or deactivate while driver is currently On Trip!' };
    }
    const updated = { ...drv, status };
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? updated : d)));
    apiService.upsertEntity('drivers', updated);
    return { success: true, message: `Driver status updated to ${status}` };
  };

  const deactivateDriver = (driverId: string) => {
    const drv = drivers.find((d) => d.id === driverId);
    if (!drv) return { success: false, message: 'Driver not found' };
    if (drv.status === 'On Trip') {
      return { success: false, message: 'Cannot deactivate driver while currently On Trip!' };
    }
    const updated: Driver = { ...drv, status: 'Inactive', assignedTruckReg: undefined };
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? updated : d)));
    apiService.upsertEntity('drivers', updated);
    logActivity('Transporter Onboarded', `Deactivated driver ${drv.name}`, 'transporter_partner');
    return { success: true, message: 'Driver successfully deactivated.' };
  };

  const reactivateDriver = (driverId: string) => {
    const drv = drivers.find((d) => d.id === driverId);
    if (!drv) return { success: false, message: 'Driver not found' };
    const updated: Driver = { ...drv, status: 'Available' };
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? updated : d)));
    apiService.upsertEntity('drivers', updated);
    logActivity('Transporter Onboarded', `Reactivated driver ${drv.name}`, 'transporter_partner');
    return { success: true, message: 'Driver reactivated successfully.' };
  };

  const assignVehicle = (driverId: string, vehicleId: string) => {
    const drv = drivers.find((d) => d.id === driverId);
    const veh = vehicles.find((v) => v.id === vehicleId);
    if (!drv || !veh) return { success: false, message: 'Driver or vehicle not found' };

    const updated = { ...drv, assignedTruckReg: veh.regNumber };
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? updated : d)));
    apiService.upsertEntity('drivers', updated);
    logActivity('Transporter Onboarded', `Assigned vehicle ${veh.regNumber} to driver ${drv.name}`, 'transporter_partner');
    return { success: true, message: `Vehicle ${veh.regNumber} successfully assigned to ${drv.name}.` };
  };

  const unassignVehicle = (driverId: string) => {
    const drv = drivers.find((d) => d.id === driverId);
    if (!drv) return { success: false, message: 'Driver not found' };
    if (drv.status === 'On Trip') {
      return { success: false, message: 'Cannot unassign vehicle while driver is On Trip!' };
    }

    const updated = { ...drv, assignedTruckReg: undefined };
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? updated : d)));
    apiService.upsertEntity('drivers', updated);
    logActivity('Transporter Onboarded', `Unassigned vehicle from driver ${drv.name}`, 'transporter_partner');
    return { success: true, message: 'Vehicle unassigned successfully.' };
  };

  const resolveTicketWithSettlement = (ticketId: string, notes: string, settlementAmount: number) => {
    setDiscrepancyTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          const updated: DiscrepancyTicket = {
            ...t,
            status: 'Resolved',
            resolutionNotes: `${notes} [Settled for ₹${settlementAmount.toLocaleString('en-IN')}]`,
          };
          apiService.upsertEntity('discrepancyTickets', updated);
          return updated;
        }
        return t;
      })
    );
    logActivity('Ticket Resolved', `Resolved discrepancy ticket ${ticketId} with compensation claim settled for ₹${settlementAmount.toLocaleString('en-IN')}.`, 'company_manager', settlementAmount);
  };

  const updateTransporter = (transporterId: string, updatedData: Partial<TransporterPartner>) => {
    setTransporters((prev) =>
      prev.map((t) => {
        if (t.id === transporterId) {
          const updated = { ...t, ...updatedData };
          apiService.upsertEntity('transporters', updated);
          return updated;
        }
        return t;
      })
    );
    logActivity('Transporter Onboarded', `Updated transporter partner details for ID ${transporterId}`, 'company_manager');
  };

  const updateShipment = (shipmentId: string, updatedData: Partial<Shipment>) => {
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === shipmentId) {
          const updated = { ...s, ...updatedData };
          apiService.upsertEntity('shipments', updated);
          return updated;
        }
        return s;
      })
    );
    logActivity('Shipment Updated', `Updated shipment details for LR ${updatedData.lrNumber || shipmentId}`, 'company_manager');
  };

  const syncErp = (companyId: string) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          const updated: LogisticsCompany = { ...c, erpStatus: 'Connected' };
          apiService.upsertEntity('companies', updated);
          return updated;
        }
        return c;
      })
    );
  };

  return (
    <LogisticsContext.Provider
      value={{
        activeRole,
        setActiveRole,
        activeTenantId,
        setActiveTenantId,
        activeTransporterId,
        setActiveTransporterId,
        companies,
        transporters,
        connectionRequests,
        billingPackages,
        packagePurchases,
        creditLogs,
        notifications,
        shipments,
        vehicles,
        drivers,
        discrepancyTickets,
        activityLogs,
        registrationFee,
        updateRegistrationFee,
        isViewingCompanyLanding,
        setIsViewingCompanyLanding,
        isStateLoaded,
        refreshState,
        sendConnectionRequest,
        respondConnectionRequest,
        onboardCompany,
        registerCompanySelf,
        approveCompany,
        rejectCompany,
        updateCompany,
        suspendCompanyWithReason,
        reactivateCompany,
        createBillingPackage,
        updatePackagePrice,
        updatePackage,
        togglePackageStatus,
        purchasePackage,
        createShipment,
        allocateShipment,
        reassignTransporter,
        updateShipmentStatus,
        updateTransporterShipmentStatus,
        uploadPod,
        ticketFilterLr,
        setTicketFilterLr,
        raiseTicket,
        updateTicketStatus,
        addTicketRemark,
        uploadTicketEvidence,
        onboardTransporter,
        suspendTransporterWithReason,
        reactivateTransporter,
        registerVehicle,
        updateVehicle,
        updateVehicleStatus,
        deactivateVehicle,
        reactivateVehicle,
        registerDriver,
        updateDriver,
        updateDriverStatus,
        deactivateDriver,
        reactivateDriver,
        assignVehicle,
        unassignVehicle,
        resolveTicketWithSettlement,
        syncErp,
        updateTransporter,
        updateTransporterProfile,
        changePassword,
        markNotificationRead,
        markAllNotificationsRead,
        updateShipment,
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
};

export const useLogistics = () => {
  const context = useContext(LogisticsContext);
  if (!context) {
    throw new Error('useLogistics must be used within a LogisticsProvider');
  }
  return context;
};
