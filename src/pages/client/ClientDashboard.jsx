import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard, LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import {
  Package,
  Boxes,
  Tags,
  AlertTriangle,
  ArrowRight,
  Receipt,
  Printer,
  ShoppingBag,
  Layers,
} from 'lucide-react';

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
  if (!data) return null;

  const { stats = {}, lowStockProducts = [], recentTransactions = [], recentScans = [], recentInvoices = [] } = data;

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
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/client/scanning" className="btn-primary">
            Start RFID Scan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 8 Stat Cards (2 Rows × 4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Products"
          value={stats.totalProducts}
          subtitle={`${stats.taggedProducts} tagged / ${stats.untaggedProducts} untagged`}
          icon={Package}
          color="oxblood"
        />
        <StatCard
          title="Available Stock"
          value={stats.totalInventory}
          subtitle="Total pieces in shop"
          icon={Boxes}
          color="emerald"
        />
        <StatCard
          title="Total Tags"
          value={stats.totalTagsCount ?? stats.activeTagsCount}
          subtitle={`${stats.activeTagsCount} active${stats.issueTagsCount ? ` • ${stats.issueTagsCount} damaged/missing` : ''}`}
          icon={Tags}
          color="indigo"
        />
        <StatCard
          title="Low Stock Alerts"
          value={stats.lowStockCount}
          subtitle="Items below minimum limit"
          icon={AlertTriangle}
          color={stats.lowStockCount > 0 ? 'rose' : 'amber'}
        />
        <Link to="/client/invoices" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Total Bills"
            value={stats.totalBillsCount || 0}
            subtitle={`₹${Number(stats.totalSalesRevenue || 0).toLocaleString('en-IN')} total sales`}
            icon={Receipt}
            color="emerald"
          />
        </Link>
        <Link to="/client/products" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Categories"
            value={stats.totalCategories || 0}
            subtitle="Product groups"
            icon={Layers}
            color="oxblood"
          />
        </Link>
        <Link to="/client/printing" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Tags Printed"
            value={stats.printJobsCount || 0}
            subtitle="Total label print jobs"
            icon={Printer}
            color="indigo"
          />
        </Link>
        <Link to="/client/store" className="block hover:opacity-95 transition-opacity">
          <StatCard
            title="Store Orders"
            value={stats.storeOrdersCount || 0}
            subtitle="Supplies & hardware ordered"
            icon={ShoppingBag}
            color="amber"
          />
        </Link>
      </div>

      {/* Row 3: Low Stock & Stock Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 flex flex-col lg:h-[360px]">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-base font-semibold text-slate-900">Low Stock Products</h2>
            <Link to="/client/products" className="text-xs font-semibold text-[#5A010E] hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-1">
            {lowStockProducts.map((p) => (
              <div key={p._id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{p.productName}</p>
                  <p className="text-xs text-slate-500">SKU: {p.SKU}</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                  {p.totalQuantity} left
                </span>
              </div>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="text-sm text-slate-500 py-4">All products are above their low-stock threshold.</p>
            )}
          </div>
        </div>

        <div className="card p-5 flex flex-col lg:h-[360px]">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-base font-semibold text-slate-900">Recent Stock Movements</h2>
            <Link to="/client/inventory" className="text-xs font-semibold text-[#5A010E] hover:underline">
              Open Inventory
            </Link>
          </div>
          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-1">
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

      {/* Row 4: Recent Bills & Recent RFID Scans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 flex flex-col lg:h-[320px]">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-base font-semibold text-slate-900">Recent Bills (Checkout)</h2>
            <Link to="/client/invoices" className="text-xs font-semibold text-[#5A010E] hover:underline">
              View History
            </Link>
          </div>
          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-1">
            {recentInvoices.map((inv) => (
              <div key={inv._id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">
                    {inv.customerName || 'Walk-in Customer'} •{' '}
                    <span className="font-mono text-xs text-slate-500">{inv.invoiceNumber}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {inv.paymentMethod || 'Cash'} • {new Date(inv.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="font-bold text-[#5A010E] shrink-0">
                  ₹{Number(inv.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            {recentInvoices.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No bills created yet.</p>
            )}
          </div>
        </div>

        <div className="card p-5 flex flex-col lg:h-[320px]">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-base font-semibold text-slate-900">Recent RFID Scans</h2>
            <Link to="/client/scanning" className="text-xs font-semibold text-[#5A010E] hover:underline">
              Open Scanner
            </Link>
          </div>
          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-1">
            {recentScans.map((sc) => (
              <div key={sc._id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">
                    {sc.readerId?.readerName || 'RFID Reader'}
                  </p>
                  <p className="text-xs text-slate-500 capitalize">
                    {(sc.sessionType || 'scan').replace('_', ' ')} • {sc.uniqueTagsCount || 0} tag(s) scanned
                  </p>
                </div>
                <StatusBadge status={sc.status || 'completed'} />
              </div>
            ))}
            {recentScans.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No scan sessions recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
