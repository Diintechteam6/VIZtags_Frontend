import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard, LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Package, Boxes, Tags, AlertTriangle, ArrowRight } from 'lucide-react';

export default function ClientDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/client/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onClose={() => setError('')} />;

  const { stats, lowStockProducts, recentTransactions } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {user?.clientId?.logo && (
            <img
              src={user.clientId.logo}
              alt={user.clientId.businessName || 'Shop Logo'}
              className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl object-cover border border-slate-200 shadow-xs bg-white shrink-0"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight sm:whitespace-nowrap">
              Business Inventory Dashboard
            </h1>
            {user?.clientId?.businessName && (
              <p className="text-xs sm:text-sm font-semibold text-[#5A010E] truncate">
                {user.clientId.businessName}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/client/scanning" className="btn-primary">
            Start RFID Scan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Products"
          value={stats.totalProducts}
          subtitle={`${stats.taggedProducts} tagged / ${stats.untaggedProducts} untagged`}
          icon={Package}
          color="oxblood"
        />
        <StatCard title="Total Inventory Units" value={stats.totalInventory} icon={Boxes} color="emerald" />
        <StatCard title="Active RFID Tags" value={stats.activeTagsCount} icon={Tags} color="indigo" />
        <StatCard
          title="Low Stock Alerts"
          value={stats.lowStockCount}
          subtitle={`${stats.unreadNotifications} unread notifications`}
          icon={AlertTriangle}
          color={stats.lowStockCount > 0 ? 'rose' : 'amber'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Low Stock Products</h2>
          <div className="divide-y divide-slate-100">
            {lowStockProducts.map((p) => (
              <div key={p._id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{p.productName}</p>
                  <p className="text-xs text-slate-500">SKU: {p.SKU}</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                  {p.totalQuantity} left (min {p.lowStockThreshold})
                </span>
              </div>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="text-sm text-slate-500 py-4">All products are above their low-stock threshold.</p>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Stock Movements</h2>
          <div className="divide-y divide-slate-100">
            {recentTransactions.map((tx) => (
              <div key={tx._id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-slate-800">{tx.productId?.productName}</p>
                  <p className="text-xs text-slate-500 capitalize">
                    {tx.transactionType.replace('_', ' ')} • {tx.previousQuantity} → {tx.newQuantity}
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(tx.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
            {recentTransactions.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No recent transactions.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
