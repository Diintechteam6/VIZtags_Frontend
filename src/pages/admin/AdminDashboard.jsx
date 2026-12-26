import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard, StatusBadge, LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Building2, Package, Tags, ScanLine } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const { user, selectClientContext } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load admin dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onClose={() => setError('')} />;
  if (!data) return null;

  const { stats = {}, clients = [], recentActivity = [] } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight sm:whitespace-nowrap">
          Admin Operations Dashboard
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Assigned Clients"
          value={stats.assignedClientsCount}
          subtitle={`${stats.activeClientsCount} active`}
          icon={Building2}
          color="oxblood"
        />
        <StatCard title="Client Products" value={stats.totalProducts} icon={Package} color="emerald" />
        <StatCard title="Active RFID Tags" value={stats.totalTags} icon={Tags} color="amber" />
        <StatCard title="Active Scan Sessions" value={stats.activeScans} icon={ScanLine} color="indigo" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80">
            <h2 className="text-sm font-bold text-slate-900">Assigned Business Clients</h2>
          </div>
          <div className="p-3.5 sm:p-4 divide-y divide-slate-100 bg-white">
            {clients.map((c) => (
              <div key={c._id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">{c.businessName}</p>
                  <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                    {c.ownerName} • {c.businessType}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <StatusBadge status={c.status} />
                  <button
                    onClick={() => {
                      selectClientContext(c._id);
                      navigate('/client/products');
                    }}
                    className="btn-secondary py-1 px-2.5 text-[11px] sm:text-xs"
                  >
                    Manage
                  </button>
                </div>
              </div>
            ))}
            {clients.length === 0 && <p className="text-sm text-slate-500 py-4 text-center">No clients assigned yet.</p>}
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 mb-3 sm:mb-4">Assigned Client Activity</h2>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {recentActivity.map((log) => (
              <div key={log._id} className="py-2.5 text-xs flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 break-words">
                  <span className="font-semibold text-slate-800">{log.action}</span>
                  <span className="text-slate-500">
                    {' '}
                    — {log.clientId?.businessName || 'Client'} ({log.userId?.name})
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{new Date(log.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
            {recentActivity.length === 0 && <p className="text-sm text-slate-500 py-4">No recent activity.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
