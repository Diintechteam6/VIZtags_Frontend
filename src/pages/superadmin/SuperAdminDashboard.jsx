import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { StatCard, StatusBadge, LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Building2, Users, Package, Tags, Activity } from 'lucide-react';

export default function SuperAdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api
      .get('/superadmin/dashboard')
      .then((res) => {
        setData(res.data);
        setError('');
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onClose={() => setError('')} />;

  const { stats, recentClients, recentActivity } = data;

  return (
    <div className="space-y-6 text-slate-900">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-1">
        <div>
          <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight sm:whitespace-nowrap">
            Super Admin Dashboard
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Clients"
          value={stats.totalClients}
          subtitle={`${stats.activeClients} active / ${stats.inactiveClients} inactive`}
          icon={Building2}
          color="oxblood"
        />
        <StatCard
          title="Admin Accounts"
          value={stats.totalAdmins}
          subtitle={`${stats.activeAdmins} active admins`}
          icon={Users}
          color="indigo"
        />
        <StatCard title="Platform Products" value={stats.totalProducts} icon={Package} color="emerald" />
        <StatCard title="Active RFID Tags" value={stats.totalActiveTags} icon={Tags} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Client Registrations</h2>
            <span className="text-[11px] font-semibold text-slate-500">{recentClients.length} latest</span>
          </div>
          <div className="p-4 divide-y divide-slate-100 bg-white">
            {recentClients.map((c) => (
              <div
                key={c._id}
                className="py-3 px-2 rounded-xl hover:bg-slate-50 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[#5A010E] text-[#F5C542] flex items-center justify-center text-xs font-bold shrink-0">
                    {c.businessName?.charAt(0)?.toUpperCase() || 'C'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{c.businessName}</p>
                    <p className="text-xs text-slate-600 truncate">
                      {c.ownerName} • {c.businessType}
                    </p>
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
            {recentClients.length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">No clients yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-slate-900" />
              <h2 className="text-sm font-bold text-slate-900">Recent Platform Activity</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Live log</span>
          </div>
          <div className="p-4 divide-y divide-slate-100 bg-white max-h-80 overflow-y-auto">
            {recentActivity.map((log) => (
              <div
                key={log._id}
                className="py-2.5 px-2 rounded-lg hover:bg-slate-50 text-xs flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <span className="inline-block rounded-md bg-[#F5C542]/35 px-2 py-0.5 text-[10px] font-bold text-slate-900 mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-700">
                    by <strong className="text-slate-900">{log.userId?.name || 'System'}</strong>{' '}
                    {log.clientId ? `(${log.clientId.businessName})` : ''}
                  </span>
                </div>
                <span className="text-slate-500 shrink-0 font-mono text-[11px]">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">No activity recorded.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
