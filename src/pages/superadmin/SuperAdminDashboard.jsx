import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatCard, StatusBadge, LoadingSpinner, ErrorAlert } from '../../components/Common';
import {
  Building2,
  Users,
  Package,
  Tags,
  Activity,
  Store,
  ShoppingBag,
  Bell,
  IndianRupee,
} from 'lucide-react';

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
  if (!data) return null;

  const {
    stats = {},
    recentClients = [],
    recentActivity = [],
    recentOrders = [],
    recentNotifications = [],
  } = data;

  return (
    <div className="space-y-6 text-slate-900">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-1">
        <div>
          <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight sm:whitespace-nowrap">
            Super Admin Dashboard
          </h1>
        </div>
      </div>

      {/* 8 Stat Cards (2 Rows × 4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Link to="/superadmin/clients" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Total Clients"
            value={stats.totalClients}
            subtitle={`${stats.activeClients} active / ${stats.inactiveClients} inactive`}
            icon={Building2}
            color="oxblood"
          />
        </Link>
        <Link to="/superadmin/admins" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Admin Accounts"
            value={stats.totalAdmins}
            subtitle={`${stats.activeAdmins} active admins`}
            icon={Users}
            color="indigo"
          />
        </Link>
        <Link to="/superadmin/clients" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Platform Products"
            value={stats.totalProducts}
            subtitle="Across all client shops"
            icon={Package}
            color="emerald"
          />
        </Link>
        <Link to="/superadmin/clients" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Total Tags"
            value={stats.totalTagsCount ?? stats.totalActiveTags}
            subtitle={`${stats.totalActiveTags} active RFID tags`}
            icon={Tags}
            color="amber"
          />
        </Link>

        <Link to="/superadmin/orders" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Store Orders"
            value={stats.totalStoreOrders || 0}
            subtitle={`${stats.pendingOrders || 0} pending • ${stats.acceptedOrders || 0} accepted`}
            icon={Store}
            color="oxblood"
          />
        </Link>
        <Link to="/superadmin/orders" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Store Order Value"
            value={`₹${Number(stats.totalOrderValue || 0).toLocaleString('en-IN')}`}
            subtitle={`${stats.completedOrders || 0} completed orders`}
            icon={IndianRupee}
            color="emerald"
          />
        </Link>
        <Link to="/superadmin/orders" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Store Catalog"
            value={stats.storeProductsCount || 0}
            subtitle={`${stats.storeCategoriesCount || 0} store categories`}
            icon={ShoppingBag}
            color="indigo"
          />
        </Link>
        <Link to="/superadmin/notifications" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Unread Requests"
            value={stats.unreadNotifications || 0}
            subtitle="Client & admin messages"
            icon={Bell}
            color={stats.unreadNotifications > 0 ? 'rose' : 'amber'}
          />
        </Link>
      </div>

      {/* Row 3: Recent Client Registrations & Recent Platform Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden flex flex-col lg:h-[360px]">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0">
            <h2 className="text-sm font-bold text-slate-900">Recent Client Registrations</h2>
            <Link to="/superadmin/clients" className="text-[11px] font-semibold text-[#5A010E] hover:underline">
              View All
            </Link>
          </div>
          <div className="p-4 divide-y divide-slate-100 bg-white flex-1 overflow-y-auto">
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
                      {c.city ? ` • ${c.city}` : ''}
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

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden flex flex-col lg:h-[360px]">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-slate-900" />
              <h2 className="text-sm font-bold text-slate-900">Recent Platform Activity</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Live log</span>
          </div>
          <div className="p-4 divide-y divide-slate-100 bg-white flex-1 overflow-y-auto">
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

      {/* Row 4: Recent Store Orders & Recent Help Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden flex flex-col lg:h-[340px]">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0">
            <h2 className="text-sm font-bold text-slate-900">Recent Store Orders</h2>
            <Link to="/superadmin/orders" className="text-[11px] font-semibold text-[#5A010E] hover:underline">
              Manage Orders
            </Link>
          </div>
          <div className="p-4 divide-y divide-slate-100 bg-white flex-1 overflow-y-auto">
            {recentOrders.map((ord) => (
              <div
                key={ord._id}
                className="py-3 px-2 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#5A010E]">{ord.orderNumber}</span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="text-xs text-slate-600 truncate mt-0.5">
                    {ord.clientId?.businessName || ord.businessName}
                    {ord.clientId?.city ? ` • ${ord.clientId.city}` : ''}
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-900 shrink-0">
                  ₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            {recentOrders.length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">No store orders yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden flex flex-col lg:h-[340px]">
          <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0">
            <h2 className="text-sm font-bold text-slate-900">Recent Help &amp; Requests</h2>
            <Link to="/superadmin/notifications" className="text-[11px] font-semibold text-[#5A010E] hover:underline">
              Open Inbox
            </Link>
          </div>
          <div className="p-4 divide-y divide-slate-100 bg-white flex-1 overflow-y-auto">
            {recentNotifications.map((n) => (
              <div
                key={n._id}
                className="py-3 px-2 rounded-xl hover:bg-slate-50 flex items-start justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{n.title}</p>
                  <p className="text-[11px] text-slate-600 truncate">
                    {n.senderName || n.clientId?.businessName || 'Client'} • {n.message}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
            {recentNotifications.length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">No requests yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
