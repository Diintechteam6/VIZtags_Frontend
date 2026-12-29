import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, StatCard } from '../../components/Common';
import { ShoppingBag, Search, CheckCircle2, XCircle, PackageCheck, Clock, MapPin, Phone, Truck } from 'lucide-react';

export default function AdminStoreOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/store-orders');
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load store orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleUpdateStatus = async (order, nextStatus) => {
    let adminNote = '';
    let extraPayload = {};
    if (nextStatus === 'rejected') {
      const res = await Swal.fire({
        title: `Reject Order ${order.orderNumber}?`,
        input: 'text',
        inputLabel: 'Reason / Note (optional)',
        inputPlaceholder: 'e.g., Out of stock or invalid address...',
        showCancelButton: true,
        confirmButtonText: 'Reject Order',
        confirmButtonColor: '#e11d48',
      });
      if (!res.isConfirmed) return;
      adminNote = res.value || '';
    } else if (nextStatus === 'shipped') {
      const defaultEst = order.estimatedDelivery
        ? new Date(order.estimatedDelivery).toISOString().slice(0, 10)
        : new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const res = await Swal.fire({
        title: `Ship / Dispatch ${order.orderNumber}`,
        html: `
          <div style="text-align:left;display:flex;flex-direction:column;gap:10px;font-size:13px;">
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Courier / Logistics Partner</label>
              <input id="swal-courier" class="swal2-input" style="margin:0;width:100%;" placeholder="e.g., Delhivery, BlueDart, DTDC" value="${order.courierName || ''}" />
            </div>
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Tracking Number / AWB (min 10 digits)</label>
              <input id="swal-tracking" class="swal2-input" style="margin:0;width:100%;" placeholder="e.g., 1234567890" value="${order.trackingNumber || ''}" />
            </div>
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Expected Delivery Date</label>
              <input id="swal-est-date" type="date" class="swal2-input" style="margin:0;width:100%;" value="${defaultEst}" />
            </div>
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Dispatch Note (optional)</label>
              <input id="swal-ship-note" class="swal2-input" style="margin:0;width:100%;" placeholder="e.g., Dispatched from warehouse" />
            </div>
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Mark Shipped',
        confirmButtonColor: '#5A010E',
        preConfirm: () => {
          const rawTracking = document.getElementById('swal-tracking')?.value?.trim() || '';
          if (rawTracking && rawTracking.length < 10) {
            Swal.showValidationMessage('Tracking ID minimum 10 digits/characters ki honi chahiye');
            return false;
          }
          return {
            courierName: document.getElementById('swal-courier')?.value?.trim() || '',
            trackingNumber: rawTracking || String(Date.now()).slice(-10),
            estimatedDelivery: document.getElementById('swal-est-date')?.value || '',
            adminNote: document.getElementById('swal-ship-note')?.value?.trim() || '',
          };
        },
      });
      if (!res.isConfirmed) return;
      adminNote = res.value?.adminNote || '';
      extraPayload = {
        courierName: res.value?.courierName || '',
        trackingNumber: res.value?.trackingNumber || '',
        estimatedDelivery: res.value?.estimatedDelivery || undefined,
      };
    } else {
      const label = nextStatus === 'accepted' ? 'Accept' : 'Delivered';
      const res = await Swal.fire({
        title: `${label} Order ${order.orderNumber}?`,
        text: `${order.businessName || order.clientId?.businessName} — ₹${Number(order.totalAmount || 0).toLocaleString('en-IN')} (${order.paymentMethod || 'COD'})`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: label,
        confirmButtonColor: '#5A010E',
      });
      if (!res.isConfirmed) return;
    }

    setUpdatingId(order._id);
    setError('');
    try {
      await api.patch(`/admin/store-orders/${order._id}/status`, {
        status: nextStatus,
        adminNote,
        ...extraPayload,
      });
      window.dispatchEvent(new Event('viztags-store-orders-updated'));
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (o.orderNumber || '').toLowerCase().includes(q) ||
      (o.businessName || o.clientId?.businessName || '').toLowerCase().includes(q) ||
      (o.clientId?.ownerName || '').toLowerCase().includes(q) ||
      (o.clientId?.city || '').toLowerCase().includes(q) ||
      (o.items || []).some((it) => (it.name || '').toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const acceptedCount = orders.filter((o) => o.status === 'accepted').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Orders</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="Total Orders" value={orders.length} icon={ShoppingBag} color="oxblood" />
        <StatCard title="Pending" value={pendingCount} icon={Clock} color="amber" />
        <StatCard title="Accepted" value={acceptedCount} icon={CheckCircle2} color="indigo" />
        <StatCard title="Delivered" value={completedCount} icon={PackageCheck} color="emerald" />
      </div>

      <div className="card p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by order #, shop, owner, item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field sm:w-44"
        >
          <option value="all">All Status ({orders.length})</option>
          <option value="pending">Pending ({pendingCount})</option>
          <option value="accepted">Accepted ({acceptedCount})</option>
          <option value="shipped">Shipped ({orders.filter((o) => o.status === 'shipped').length})</option>
          <option value="completed">Delivered ({completedCount})</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((ord) => (
          <div key={ord._id} className="card p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#5A010E]">{ord.orderNumber}</span>
                <StatusBadge status={ord.status === 'completed' ? 'delivered' : ord.status} />
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {ord.paymentMethod}
                </span>
              </div>
              <span className="text-xs text-slate-500">{new Date(ord.createdAt).toLocaleString()}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAF6F0]/70 rounded-xl p-3 border border-slate-100">
              <div className="space-y-0.5">
                <p className="font-bold text-sm text-slate-900">
                  {ord.clientId?.businessName || ord.businessName}
                  {ord.clientId?.ownerName ? ` (${ord.clientId.ownerName})` : ''}
                </p>
                <p className="text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#5A010E]" />
                    {ord.deliveryAddress}
                    {ord.clientId?.city ? ` • ${ord.clientId.city}` : ''}
                  </span>
                  {ord.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-[#5A010E]" /> {ord.phone}
                    </span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase text-slate-400 block">Order Total</span>
                <span className="text-base font-bold text-[#5A010E]">
                  ₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              {(ord.items || []).map((it, idx) => (
                <div key={idx} className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">{it.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {it.category} • Qty: {it.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-slate-900">
                    ₹{Number(it.subtotal || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {(ord.notes || ord.adminNote || ord.trackingNumber || ord.estimatedDelivery) && (
              <div className="text-xs text-slate-600 space-y-0.5">
                {(ord.courierName || ord.trackingNumber || ord.estimatedDelivery) && (
                  <p>
                    <strong>Tracking:</strong>{' '}
                    {ord.courierName ? `${ord.courierName}` : 'Dispatch'}
                    {ord.trackingNumber ? ` • ${ord.trackingNumber}` : ''}
                    {ord.estimatedDelivery
                      ? ` • Expected: ${new Date(ord.estimatedDelivery).toLocaleDateString('en-IN')}`
                      : ''}
                  </p>
                )}
                {ord.notes && (
                  <p>
                    <strong>Client Note:</strong> {ord.notes}
                  </p>
                )}
                {ord.adminNote && (
                  <p>
                    <strong>Admin Note:</strong> {ord.adminNote}
                  </p>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                {ord.processedBy?.name ? `Updated by ${ord.processedBy.name}` : 'Awaiting action'}
              </span>
              <div className="flex items-center gap-2">
                {ord.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === ord._id}
                      onClick={() => handleUpdateStatus(ord, 'accepted')}
                      className="btn-primary py-1.5 px-3 text-xs bg-emerald-600 hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === ord._id}
                      onClick={() => handleUpdateStatus(ord, 'rejected')}
                      className="btn-secondary py-1.5 px-3 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
                {ord.status === 'accepted' && (
                  <button
                    type="button"
                    disabled={updatingId === ord._id}
                    onClick={() => handleUpdateStatus(ord, 'shipped')}
                    className="btn-secondary py-1.5 px-3 text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                  >
                    <Truck className="h-3.5 w-3.5" /> Shipped
                  </button>
                )}
                {(ord.status === 'accepted' || ord.status === 'shipped') && (
                  <button
                    type="button"
                    disabled={updatingId === ord._id}
                    onClick={() => handleUpdateStatus(ord, 'completed')}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <PackageCheck className="h-3.5 w-3.5" /> Delivered
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="card p-10 text-center text-sm text-slate-500">
            No store orders found for your area.
          </div>
        )}
      </div>
    </div>
  );
}
