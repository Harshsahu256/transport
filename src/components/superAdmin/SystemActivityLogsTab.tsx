import React, { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { ActivityLog } from '../../types';
import { Search, Eye, X } from 'lucide-react';

export const SystemActivityLogsTab: React.FC = () => {
  const { activityLogs } = useLogistics();
  const [filterRole, setFilterRole] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  const filteredLogs = activityLogs.filter((log) => {
    const matchesRole = filterRole === 'all' || log.role === filterRole;
    const matchesSearch =
      log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.type.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const formatRoleLabel = (role: string) => {
    if (role === 'super_admin') return 'Super Admin';
    if (role === 'company_manager') return 'Company';
    return 'Transporter';
  };

  return (
    <div className="space-y-5">
      {/* Simple Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">System Activity Logs</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Simple history of platform activities across Super Admin, Companies, and Transporters.
        </p>
      </div>

      {/* Simple Role Filter + Search */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: 'all', label: 'All Logs' },
            { id: 'super_admin', label: 'Super Admin' },
            { id: 'company_manager', label: 'Companies' },
            { id: 'transporter_partner', label: 'Transporters' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterRole(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filterRole === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search activity..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900"
          />
        </div>
      </div>

      {/* Simple Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Activity Type</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{log.timestamp}</td>
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      {log.type}
                    </td>
                    <td className="px-4 py-3 text-slate-700 max-w-md truncate">
                      {log.description}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200 text-[11px] font-bold">
                        {formatRoleLabel(log.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      {log.amount ? `₹${log.amount.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedLog(log)}
                        title="View Details"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No activity logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Simple View Log Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-300">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="text-sm font-bold text-slate-900">Activity Details</h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Date:</span>
                <span className="font-semibold text-slate-900">{selectedLog.timestamp}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Activity Type:</span>
                <span className="font-bold text-slate-900">{selectedLog.type}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Performed By:</span>
                <span className="font-bold text-slate-900">{formatRoleLabel(selectedLog.role)}</span>
              </div>
              {selectedLog.amount !== undefined && (
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-bold text-slate-900">
                    ₹{selectedLog.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="py-1.5">
                <span className="text-slate-500 block mb-1">Full Description:</span>
                <p className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-medium leading-relaxed">
                  {selectedLog.description}
                </p>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
