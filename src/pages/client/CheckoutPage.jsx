import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert, Pagination, StatusBadge } from '../../components/Common';
import { ShoppingCart, Trash2, Radio, Printer, Receipt, ScanLine, X, Search, RotateCcw } from 'lucide-react';

export default function CheckoutPage() {
  const { user } = useAuth();
  const [activeTags, setActiveTags] = useState([]);
  const [readers, setReaders] = useState([]);
  const [selectedReader, setSelectedReader] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [epcInput, setEpcInput] = useState('');
  const [scannedTags, setScannedTags] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discount, setDiscount] = useState(0);
  const [gstPercent, setGstPercent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [receiptModal, setReceiptModal] = useState(null);
  const [invSearch, setInvSearch] = useState('');
  const [invPaymentFilter, setInvPaymentFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [tRes, rRes, iRes] = await Promise.all([
        api.get('/rfid-tags', { params: { status: 'active' } }),
        api.get('/readers'),
        api.get('/checkout/invoices'),
      ]);
      const tagsList = (tRes.data.tags || []).filter((t) => t.productId);
      setActiveTags(tagsList);
      const readersList = rRes.data.readers || [];
      setReaders(readersList);
      if (readersList.length > 0 && !selectedReader) {
        setSelectedReader(readersList[0]._id);
      }
      setInvoices(iRes.data.invoices || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load RFID checkout data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addScannedTag = (tagObj) => {
    if (!tagObj || !tagObj.productId) {
      setError('This RFID tag is not linked to any active product.');
      return;
    }
    if (tagObj.productId.totalQuantity <= 0) {
      setError(`"${tagObj.productId.productName}" is out of stock.`);
      return;
    }
    setScannedTags((prev) => {
      if (prev.some((t) => t.EPC === tagObj.EPC)) {
        return prev; // Duplicate EPC filter: never double-bill the same physical tag
      }
      const alreadyForProduct = prev.filter((t) => t.productId._id === tagObj.productId._id).length;
      if (alreadyForProduct >= tagObj.productId.totalQuantity) {
        setError(`Only ${tagObj.productId.totalQuantity} units in stock for "${tagObj.productId.productName}".`);
        return prev;
      }
      return [...prev, tagObj];
    });
  };

  const handleScanSubmit = (e) => {
    e.preventDefault();
    setError('');
    const epcs = epcInput
      .split(/[\s,]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (epcs.length === 0) return;

    const unknown = [];
    epcs.forEach((epc) => {
      const found = activeTags.find((t) => t.EPC.toUpperCase() === epc);
      if (found) {
        addScannedTag(found);
      } else {
        unknown.push(epc);
      }
    });

    if (unknown.length > 0) {
      setError(`Unregistered or inactive RFID tag(s): ${unknown.join(', ')}`);
    }
    setEpcInput('');
  };

  const removeScannedTag = (epc) => {
    setScannedTags((prev) => prev.filter((t) => t.EPC !== epc));
  };

  // Group scanned tags by product for billing
  const groupedItems = Object.values(
    scannedTags.reduce((acc, tag) => {
      const p = tag.productId;
      if (!acc[p._id]) {
        acc[p._id] = {
          productId: p._id,
          productName: p.productName,
          SKU: p.SKU,
          unitPrice: Number(p.sellingPrice || 0),
          quantity: 0,
          epcs: [],
        };
      }
      acc[p._id].quantity += 1;
      acc[p._id].epcs.push(tag.EPC);
      return acc;
    }, {})
  );

  const subtotal = groupedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const cleanDiscount = Math.max(0, Math.min(Number(discount) || 0, subtotal));
  const taxable = Math.max(0, subtotal - cleanDiscount);
  const gstAmount = Number(((taxable * (Number(gstPercent) || 0)) / 100).toFixed(2));
  const grandTotal = Number((taxable + gstAmount).toFixed(2));

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (groupedItems.length === 0) {
      setError('Scan at least 1 RFID tag to generate a bill.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/checkout', {
        items: groupedItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        scannedEpcs: scannedTags.map((t) => t.EPC),
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        paymentMethod,
        discount: cleanDiscount,
        gstPercent: Number(gstPercent) || 0,
      });
      setScannedTags([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount(0);
      setReceiptModal(data.invoice);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnInvoice = async (inv, type = 'returned') => {
    if (!window.confirm(`Process ${type === 'exchanged' ? 'Exchange' : 'Return'} for ${inv.invoiceNumber}? Stock and RFID tags will be restored.`)) {
      return;
    }
    setError('');
    try {
      const { data } = await api.post(`/checkout/invoices/${inv._id}/return`, { type, condition: 'good' });
      setReceiptModal(data.invoice);
      loadData();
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
    <div className="space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">RFID Checkout &amp; Billing</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Left: RFID Counter Scanner */}
        <div className="lg:col-span-7 card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-base font-bold text-slate-900">Scan RFID Tags for Billing</h2>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="checkout-scanner-select" className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                Scanner:
              </label>
              <select
                id="checkout-scanner-select"
                className="input-field w-full sm:w-auto py-1.5 text-xs font-medium"
                value={selectedReader}
                onChange={(e) => setSelectedReader(e.target.value)}
              >
                {readers.length > 0 ? (
                  readers.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.readerName} ({r.readerType} • {r.connectionType})
                    </option>
                  ))
                ) : (
                  <option value="">No Registered Readers</option>
                )}
              </select>
            </div>
          </div>

          <form onSubmit={handleScanSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <ScanLine className="h-4 w-4 text-[#5A010E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                placeholder="Scan or paste RFID Tag EPC(s) (comma/space separated)..."
                value={epcInput}
                onChange={(e) => setEpcInput(e.target.value)}
                className="input-field pl-9 font-mono uppercase"
              />
            </div>
            <button type="submit" className="btn-primary shrink-0">
              <Radio className="h-4 w-4" /> Scan Tag
            </button>
          </form>

          {/* Scanned Tags Feed */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Scanned Tags ({scannedTags.length})
              </span>
              {scannedTags.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScannedTags([])}
                  className="text-rose-600 hover:underline font-medium"
                >
                  Clear All
                </button>
              )}
            </div>
            {scannedTags.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {scannedTags.map((t) => (
                  <div
                    key={t.EPC}
                    className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate">{t.productId.productName}</p>
                      <p className="font-mono text-[10px] text-slate-500 truncate">{t.EPC}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-[#5A010E]">
                        ₹{Number(t.productId.sellingPrice || 0).toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeScannedTag(t.EPC)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                        title="Remove scanned tag"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400">
                Point your RFID reader at the items to scan and add them to the bill.
              </div>
            )}
          </div>
        </div>

        {/* Right: Current Bill / Cart */}
        <div className="lg:col-span-5 card p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#5A010E]" /> Current Bill
              </h2>
              <span className="text-xs font-semibold text-[#5A010E] bg-[#F2E6D4] px-2.5 py-0.5 rounded-full">
                {scannedTags.length} tag(s)
              </span>
            </div>

            {groupedItems.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {groupedItems.map((item) => (
                  <div
                    key={item.productId}
                    className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">{item.productName}</p>
                      <p className="text-[11px] text-slate-500">
                        ₹{item.unitPrice.toLocaleString('en-IN')} × {item.quantity} tag(s) ={' '}
                        <strong className="text-slate-800">
                          ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setScannedTags((prev) => prev.filter((t) => t.productId._id !== item.productId))
                      }
                      className="h-7 w-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0"
                      title="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                Scan 1 or multiple RFID tags to auto-fill the bill.
              </div>
            )}

            <form onSubmit={handleCheckout} className="space-y-3 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-slate-700">Customer Name</label>
                  <input
                    placeholder="Walk-in Customer"
                    className="input-field mt-1"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-700">Phone (optional)</label>
                  <input
                    placeholder="Mobile number"
                    className="input-field mt-1"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-slate-700">Payment</label>
                  <select
                    className="input-field mt-1"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option>Cash</option>
                    <option>UPI</option>
                    <option>Card</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-700">Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field mt-1"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-700">GST %</label>
                  <select
                    className="input-field mt-1"
                    value={gstPercent}
                    onChange={(e) => setGstPercent(Number(e.target.value))}
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18%</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF6F0] border border-[#5A010E]/15 p-3 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                {cleanDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-₹{cleanDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {gstAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>GST ({gstPercent}%)</span>
                    <span>₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-[#5A010E] pt-1.5 border-t border-[#5A010E]/15">
                  <span>Grand Total</span>
                  <span>₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || groupedItems.length === 0}
                className="btn-primary w-full justify-center py-2.5"
              >
                <Receipt className="h-4 w-4" />
                {submitting ? 'Generating Bill...' : 'Complete Billing & Print'}
              </button>
            </form>
          </div>
        </div>
      </div>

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

      {/* Recent Invoices - Mobile Cards */}
      <div className="md:hidden space-y-3">
        <h2 className="text-base font-semibold text-slate-900 px-1">Recent Bills</h2>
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
              <span className="font-bold text-sm text-slate-900">
                ₹{Number(inv.grandTotal).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
              <span>{inv.items?.length || 0} item(s) • {inv.paymentMethod}</span>
              <span>{new Date(inv.createdAt).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Invoices - Desktop Table */}
      <div className="hidden md:block card overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Recent Bills &amp; Invoices</h2>
        </div>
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
