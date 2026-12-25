import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert, Pagination, StatusBadge } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Search, Printer, RotateCcw, ShoppingCart } from 'lucide-react';

export default function InvoicesPage() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptModal, setReceiptModal] = useState(null);
  const [invSearch, setInvSearch] = useState('');
  const [invPaymentFilter, setInvPaymentFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadInvoices = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/checkout/invoices');
      setInvoices(data.invoices || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bills & invoices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handleReturnInvoice = async (inv, type = 'returned') => {
    const ok = await confirmAction({
      title: `Process ${type === 'exchanged' ? 'Exchange' : 'Return'}?`,
      text: `Process ${type === 'exchanged' ? 'Exchange' : 'Return'} for ${inv.invoiceNumber}? Stock and RFID tags will be restored.`,
      confirmText: 'Yes, Confirm',
      icon: 'question',
    });
    if (!ok) return;
    setError('');
    try {
      const { data } = await api.post(`/checkout/invoices/${inv._id}/return`, { type, condition: 'good' });
      setReceiptModal(data.invoice);
      loadInvoices();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process return');
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const q = invSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (inv.invoiceNumber || '').toLowerCase().includes(q) ||
      (inv.customerName || '').toLowerCase().includes(q) ||
      (inv.customerPhone || '').toLowerCase().includes(q);
    const matchesPayment = invPaymentFilter === 'all' || inv.paymentMethod === invPaymentFilter;
    return matchesSearch && matchesPayment;
  });

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedInvoices = filteredInvoices.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Bills &amp; Checkout History</h1>
        </div>
        <Link to="/client/checkout" className="btn-primary text-xs sm:text-sm">
          <ShoppingCart className="h-4 w-4" /> New Checkout Bill
        </Link>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Search & Filter Invoices */}
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search bills by invoice #, customer name, or phone..."
            value={invSearch}
            onChange={(e) => {
              setInvSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <select
          value={invPaymentFilter}
          onChange={(e) => {
            setInvPaymentFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="all">All Payments ({invoices.length})</option>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Card">Card</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {paginatedInvoices.map((inv) => (
          <div
            key={inv._id}
            onClick={() => setReceiptModal(inv)}
            className="card p-4 space-y-2 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-bold text-[#5A010E]">{inv.invoiceNumber}</p>
                <p className="text-sm font-semibold text-slate-900">{inv.customerName}</p>
              </div>
              <div className="text-right">
                <span className="font-bold text-sm text-slate-900 block">
                  ₹{Number(inv.grandTotal).toLocaleString('en-IN')}
                </span>
                <StatusBadge status={inv.status || 'completed'} />
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
              <span>{inv.items?.length || 0} item(s) • {inv.paymentMethod}</span>
              <span>{new Date(inv.createdAt).toLocaleString()}</span>
            </div>
          </div>
        ))}
        {paginatedInvoices.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500">No bills found.</div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedInvoices.map((inv) => (
              <tr
                key={inv._id}
                onClick={() => setReceiptModal(inv)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#5A010E]">{inv.invoiceNumber}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{inv.customerName}</td>
                <td className="px-4 py-3 text-slate-600">{inv.items?.length || 0} item(s)</td>
                <td className="px-4 py-3 text-slate-600">{inv.paymentMethod}</td>
                <td className="px-4 py-3 font-bold text-slate-900">
                  ₹{Number(inv.grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={inv.status || 'completed'} />
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{new Date(inv.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {paginatedInvoices.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No bills found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredInvoices.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {/* Printable Invoice Receipt Modal */}
      {receiptModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setReceiptModal(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center border-b border-dashed border-slate-200 pb-3">
                <h2 className="text-lg font-extrabold text-[#5A010E]">
                  {user?.clientId?.businessName || 'VizTags Store'}
                </h2>
                {user?.clientId?.gstNumber && (
                  <p className="text-[11px] font-mono text-slate-500">GSTIN: {user.clientId.gstNumber}</p>
                )}
                <p className="text-xs font-mono font-bold text-slate-700 mt-1">{receiptModal.invoiceNumber}</p>
                <p className="text-[11px] text-slate-400">{new Date(receiptModal.createdAt).toLocaleString()}</p>
              </div>

              <div className="text-xs flex justify-between text-slate-600">
                <span>
                  Customer: <strong className="text-slate-900">{receiptModal.customerName}</strong>
                </span>
                <span>
                  Mode: <strong className="text-slate-900">{receiptModal.paymentMethod}</strong>
                </span>
              </div>

              <div className="border-t border-b border-slate-200 py-2 space-y-1.5 text-xs">
                {receiptModal.items?.map((it, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{it.productName}</p>
                      <p className="text-[10px] text-slate-500">
                        {it.quantity} × ₹{Number(it.unitPrice).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <span className="font-semibold text-slate-900 shrink-0">
                      ₹{Number(it.lineTotal).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{Number(receiptModal.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                {receiptModal.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-₹{Number(receiptModal.discount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {receiptModal.gstAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>GST ({receiptModal.gstPercent}%)</span>
                    <span>₹{Number(receiptModal.gstAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-[#5A010E] pt-1 border-t border-slate-100">
                  <span>Grand Total</span>
                  <span>₹{Number(receiptModal.grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {(!receiptModal.status || receiptModal.status === 'completed') && (
                  <button
                    type="button"
                    onClick={() => handleReturnInvoice(receiptModal, 'returned')}
                    className="btn-secondary text-amber-700"
                  >
                    <RotateCcw className="h-4 w-4" /> Return / Restock
                  </button>
                )}
                <button type="button" onClick={() => setReceiptModal(null)} className="btn-secondary">
                  Close
                </button>
                <button type="button" onClick={() => window.print()} className="btn-primary">
                  <Printer className="h-4 w-4" /> Print Bill
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
