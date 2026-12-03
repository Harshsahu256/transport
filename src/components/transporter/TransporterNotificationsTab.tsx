import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { Bell, Check, CheckCheck, Filter, RotateCcw, ShieldCheck } from 'lucide-react';

export const TransporterNotificationsTab: React.FC = () => {
  const { notifications, transporters, activeTransporterId, markNotificationRead, markAllNotificationsRead } = useLogistics();

  const [typeFilter, setTypeFilter] = useState('All');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const activeTransporter = transporters.find(t => t.id === activeTransporterId) || transporters[0];
  const transNotifs = notifications.filter(n => n.transporterId === activeTransporter.id);

  const filteredNotifs = transNotifs.filter(n => {
    const matchesType = typeFilter === 'All' || n.type === typeFilter;
    const matchesUnread = !unreadOnly || !n.isRead;
    return matchesType && matchesUnread;
  });

  const totalPages = Math.ceil(filteredNotifs.length / rowsPerPage) || 1;
  const paginatedNotifs = filteredNotifs.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handleMarkRead = (id: string) => {
    markNotificationRead(id);
    showToast('Notification marked as read.');
  };

  const handleMarkAll = () => {
    markAllNotificationsRead(activeTransporter.id);
    showToast('All notifications marked as read.');
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border border-slate-700 animate-bounce">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Fleet & System Notifications</h1>
          <p className="text-xs text-slate-500 mt-0.5">Real-time alerts and updates for {activeTransporter.name}.</p>
        </div>
        <button
          onClick={handleMarkAll}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <CheckCheck className="w-4 h-4" /> Mark All as Read
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none"
          >
            <option value="All">Type: All Notifications</option>
            <option value="shipment">Shipment</option>
            <option value="fleet">Fleet</option>
            <option value="delivery">Delivery</option>
            <option value="complaint">Complaint</option>
            <option value="package">Package</option>
            <option value="credit">Credit</option>
            <option value="alert">Alert</option>
          </select>

          <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span>Unread Only</span>
          </label>
        </div>

        <button
          onClick={() => { setTypeFilter('All'); setUnreadOnly(false); }}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-semibold"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100 text-xs">
          {paginatedNotifs.length > 0 ? (
            paginatedNotifs.map(notif => (
              <div key={notif.id} className={`p-4 flex items-start justify-between gap-4 transition-colors ${notif.isRead ? 'bg-white' : 'bg-indigo-50/40'}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${notif.isRead ? 'bg-slate-100 text-slate-500' : 'bg-indigo-100 text-indigo-700 font-bold'}`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900">{notif.title}</p>
                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                      )}
                    </div>
                    <p className="text-slate-600 mt-0.5">{notif.message}</p>
                    <span className="text-[10px] text-slate-400 font-mono mt-1 block">{notif.timestamp}</span>
                  </div>
                </div>

                {!notif.isRead && (
                  <button
                    onClick={() => handleMarkRead(notif.id)}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold shrink-0 shadow-xs"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400 font-medium">
              No notifications found matching the criteria.
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Page {currentPage} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
