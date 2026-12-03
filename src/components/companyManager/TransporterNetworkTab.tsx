/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLogistics, CompanyConnectionItem } from '../../context/LogisticsContext';
import { TransporterPartner } from '../../types';
import { Plus, X, CheckCircle2, Send, FileText, Phone } from 'lucide-react';
import { TransportTaxInvoiceModal } from '../ui/TransportTaxInvoiceModal';

interface SentRequestItem {
  id: string;
  uniqueId: string;
  transporterName: string;
  ownerName: string;
  phone: string;
  status: 'Pending' | 'Connected';
}

export const TransporterNetworkTab: React.FC = () => {
  const {
    transporters,
    companies,
    shipments,
    activeTenantId,
    connectionRequests,
    sendConnectionRequest,
  } = useLogistics();

  const activeCompany = companies.find((c) => c.id === activeTenantId) || companies[0];
  const connectedIdsFromRequests = new Set(
    connectionRequests
      .filter((r) => r.status === 'Connected' && r.companyId === activeCompany?.id)
      .flatMap((r) => [r.transporterId, r.transporterUniqueId?.toUpperCase()].filter(Boolean))
  );
  const companyTransporters = transporters.filter(
    (t) =>
      t.companyId === activeCompany?.id ||
      connectedIdsFromRequests.has(t.id) ||
      (t.code && connectedIdsFromRequests.has(t.code.toUpperCase()))
  );

  const [activeTab, setActiveTab] = useState<'connected' | 'requests'>('connected');
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [uniqueIdInput, setUniqueIdInput] = useState('TRN-2026-1001');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [invoiceTransporter, setInvoiceTransporter] = useState<TransporterPartner | null>(null);

  // Sent Requests list (only 2 statuses: Pending or Connected — live from MongoDB Atlas)
  const sentRequests: SentRequestItem[] = [
    ...connectionRequests
      .filter((r) => r.status !== 'Rejected' && (!r.companyId || r.companyId === activeCompany.id))
      .map((r) => ({
        id: r.id,
        uniqueId: r.transporterUniqueId,
        transporterName: r.transporterName,
        ownerName: r.ownerName,
        phone: r.phone,
        status: (r.status === 'Connected' ? 'Connected' : 'Pending') as 'Pending' | 'Connected',
      })),
    ...companyTransporters
      .filter(
        (t) =>
          !connectionRequests.some(
            (r) => r.transporterId === t.id && r.companyId === activeCompany.id
          )
      )
      .map((t, idx) => ({
        id: `req-conn-${t.id}`,
        uniqueId: t.code || `TRN-2026-${1001 + idx}`,
        transporterName: t.name,
        ownerName:
          t.contactPerson ||
          (idx === 0 ? 'Rameshwar Patel' : idx === 1 ? 'Suresh Choudhary' : 'Mahendra Singh'),
        phone: t.phone,
        status: 'Connected' as const,
      })),
  ];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getOwnerName = (trans: TransporterPartner, idx: number) => {
    return (
      trans.contactPerson ||
      (idx === 0 ? 'Rameshwar Patel' : idx === 1 ? 'Suresh Choudhary' : 'Mahendra Singh')
    );
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = uniqueIdInput.trim().toUpperCase();
    if (!code) return;

    const matchedTrans = transporters.find(
      (t, idx) =>
        (t.code && t.code.toUpperCase() === code) || `TRN-2026-${1001 + idx}` === code
    );

    const newReq: CompanyConnectionItem = {
      id: `req-${Date.now()}`,
      companyId: activeCompany.id,
      companyName: activeCompany.name,
      companyPhone: activeCompany.phone,
      companyAddress: activeCompany.address,
      transporterUniqueId: code,
      transporterId: matchedTrans?.id,
      transporterName: matchedTrans?.name || `Transporter (${code})`,
      ownerName: matchedTrans?.contactPerson || 'Rameshwar Patel',
      phone: matchedTrans?.phone || '9826012345',
      requestedAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
      }),
      status: 'Pending',
    };

    await sendConnectionRequest(newReq);

    setUniqueIdInput('');
    setShowConnectModal(false);
    setActiveTab('requests');
    showToast(`Request sent to ${code} successfully`);
  };

  return (
    <div className="space-y-5">
      {/* Clean Green Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Clean Professional Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-5 py-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Transporter Network</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Connect with transporters using their Unique ID and view delivered shipments & tax invoices.
          </p>
        </div>

        <button
          onClick={() => setShowConnectModal(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Connect Transporter
        </button>
      </div>

      {/* Clean Tab Bar + Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Top Tabs Header inside Card */}
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-6 bg-slate-50/50">
          <button
            onClick={() => setActiveTab('connected')}
            className={`pb-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'connected'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Connected Transporters ({companyTransporters.length})
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`pb-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'requests'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Sent Requests ({sentRequests.length})
          </button>
        </div>

        {/* Tab 1: Connected Transporters Table (Clean, Properly Aligned Columns) */}
        {activeTab === 'connected' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3 w-14">#</th>
                  <th className="px-5 py-3">Transport Name</th>
                  <th className="px-5 py-3">Owner Name & Contact Number</th>
                  <th className="px-5 py-3">Delivered Shipments & Amount</th>
                  <th className="px-5 py-3 text-right">Tax Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {companyTransporters.length > 0 ? (
                  companyTransporters.map((trans, idx) => {
                    const sNo = (idx + 1).toString().padStart(2, '0');
                    const ownerName = getOwnerName(trans, idx);

                    const transShipments = shipments.filter(
                      (s) =>
                        s.transporterId === trans.id &&
                        (!s.companyId || s.companyId === activeCompany.id)
                    );
                    const deliveredList = transShipments.filter((s) => s.status === 'Delivered');
                    const deliveredTotal = deliveredList.reduce(
                      (sum, s) => sum + (s.freightAmount && s.freightAmount > 0 ? s.freightAmount : 0),
                      0
                    );

                    return (
                      <tr key={trans.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-slate-500 font-semibold">
                          {sNo}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          <div>{trans.name}</div>
                          <span className="text-[11px] font-mono text-slate-500">
                            {trans.code || `TRN-2026-${1001 + idx}`}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">
                          <span className="font-semibold text-slate-900 mr-2">{ownerName}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold text-[11px]">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            {trans.phone}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900">
                              {deliveredList.length}{' '}
                              {deliveredList.length === 1 ? 'Shipment' : 'Shipments'} Delivered
                            </span>
                            <span className="text-[11px] font-mono font-semibold text-emerald-700">
                              Total: ₹{deliveredTotal.toLocaleString('en-IN')}
                              {transShipments.length > deliveredList.length
                                ? ` (${transShipments.length - deliveredList.length} Active)`
                                : ''}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setInvoiceTransporter(trans)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" /> View / Download ({deliveredList.length})
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      No connected transporters yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Tab 2: Sent Requests Table (Clean, Properly Aligned Columns) */
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3 w-16">#</th>
                  <th className="px-5 py-3 w-36">Unique ID</th>
                  <th className="px-5 py-3">Transport Name</th>
                  <th className="px-5 py-3">Owner Name & Contact Number</th>
                  <th className="px-5 py-3 w-36 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sentRequests.length > 0 ? (
                  sentRequests.map((req, idx) => {
                    const sNo = (idx + 1).toString().padStart(2, '0');

                    return (
                      <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-slate-500 font-semibold">
                          {sNo}
                        </td>
                        <td className="px-5 py-3.5 font-mono font-semibold text-slate-800">
                          {req.uniqueId}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900 truncate">
                          {req.transporterName}
                        </td>
                        <td className="px-5 py-3.5 text-slate-700 truncate">
                          <span className="font-medium text-slate-900 mr-2">{req.ownerName}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold text-[11px]">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            {req.phone}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {req.status === 'Connected' ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                              Connected
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[11px]">
                              Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      No requests sent yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Clean Professional Connect Transporter Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Connect Transporter</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Send connection request using Transporter Unique ID
                </p>
              </div>
              <button
                onClick={() => setShowConnectModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendRequest} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Transport Unique ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter Transport Unique ID (e.g. TRN-232)"
                  value={uniqueIdInput}
                  onChange={(e) => setUniqueIdInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 focus:border-emerald-600 rounded-lg font-mono uppercase text-slate-900 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowConnectModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delivered Shipments Consolidated Tax Invoice Modal */}
      {invoiceTransporter && activeCompany && (
        <TransportTaxInvoiceModal
          transporter={invoiceTransporter}
          company={activeCompany}
          shipments={shipments.filter(
            (s) =>
              s.transporterId === invoiceTransporter.id &&
              (!s.companyId || s.companyId === activeCompany.id)
          )}
          onClose={() => setInvoiceTransporter(null)}
        />
      )}
    </div>
  );
};
