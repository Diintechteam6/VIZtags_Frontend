import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { ShoppingCart, Trash2, Radio, Printer, Receipt, ScanLine, X, History, Package, Plus, UserCheck, UserPlus, Search, Calendar, Sparkles, Eye, ArrowRight, Phone, User, Loader2 } from 'lucide-react';

export default function CheckoutPage() {
  const { user } = useAuth();
  const [activeTags, setActiveTags] = useState([]);
  const [readers, setReaders] = useState([]);
  const [selectedReader, setSelectedReader] = useState('');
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
  const [showBillModal, setShowBillModal] = useState(false);
  const [receiptModal, setReceiptModal] = useState(null);

  // Customer-first billing flow
  const [activeCustomer, setActiveCustomer] = useState(null); // { name, phone, isReturning, customer, visits }
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupName, setLookupName] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null); // { found, customer, visits }
  const [loyaltyDiscount, setLoyaltyDiscount] = useState('');

  // Bill History inline state
  const [invoices, setInvoices] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('all'); // 'all' | 'today' | 'yesterday' | '7d' | '1m'
  const [historyPaymentFilter, setHistoryPaymentFilter] = useState('all'); // 'all' | 'Cash' | 'UPI' | 'Card' | 'Other'

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [tRes, rRes, invRes] = await Promise.all([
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
      setInvoices(invRes.data.invoices || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load RFID checkout data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!showCustomerModal) return;
    const digits = lookupPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setLookupResult(null);
      return;
    }
    const timer = setTimeout(() => {
      runCustomerLookup(lookupPhone);
    }, 300);
    return () => clearTimeout(timer);
  }, [lookupPhone, showCustomerModal]);

  const runCustomerLookup = async (phoneVal = lookupPhone) => {
    const cleaned = String(phoneVal || '').replace(/\D/g, '');
    if (cleaned.length < 10) {
      setLookupResult(null);
      return;
    }
    setLookupLoading(true);
    try {
      const { data } = await api.get('/checkout/customer-lookup', {
        params: { phone: String(phoneVal || '').trim() },
      });
      setLookupResult(data);
      if (data?.found && data.customer?.name) {
        setLookupName(data.customer.name);
      }
    } catch {
      // ignore transient lookup error
    } finally {
      setLookupLoading(false);
    }
  };

  const openNewBillModal = () => {
    setLookupPhone(activeCustomer?.phone || '');
    setLookupName(activeCustomer?.name || '');
    setLookupResult(activeCustomer ? { found: activeCustomer.isReturning, customer: activeCustomer.customer, visits: activeCustomer.visits } : null);
    setLoyaltyDiscount(Number(discount) > 0 ? String(discount) : '');
    setShowCustomerModal(true);
  };

  const handleStartBilling = (e) => {
    if (e) e.preventDefault();
    const finalName = lookupName.trim() || lookupResult?.customer?.name || 'Walk-in Customer';
    const finalPhone = lookupPhone.trim() || lookupResult?.customer?.phone || '';
    setCustomerName(finalName);
    setCustomerPhone(finalPhone);
    setDiscount(Number(loyaltyDiscount) || 0);
    setActiveCustomer({
      name: finalName,
      phone: finalPhone,
      isReturning: Boolean(lookupResult?.found),
      customer: lookupResult?.customer || null,
      visits: lookupResult?.visits || [],
    });
    setShowCustomerModal(false);
  };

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
          image: p.image || '',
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
      setActiveCustomer(null);
      setShowBillModal(false);
      setReceiptModal(data.invoice);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Billing</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={openNewBillModal} className="btn-primary text-xs sm:text-sm">
            <Plus className="h-4 w-4" /> New Bill
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {!activeCustomer ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={openNewBillModal}
              className="card p-5 text-left hover:border-[#5A010E]/35 hover:shadow-md transition-all group flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="h-12 w-12 rounded-2xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
                  <Receipt className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-[#FAF6F0] border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                  {invoices.length} Bill(s)
                </span>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 group-hover:text-[#5A010E] transition-colors">
                  New Bill
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter customer name & mobile number, check returning visit history, scan RFID tags & generate bill.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-[#5A010E]">
                <span>Start New Billing</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>

          {/* Inline Bill History with Search & Date Filters */}
          {(() => {
            const now = new Date();
            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfYesterday = new Date(startOfToday);
            startOfYesterday.setDate(startOfYesterday.getDate() - 1);
            const startOf7Days = new Date(startOfToday);
            startOf7Days.setDate(startOf7Days.getDate() - 6);
            const startOf1Month = new Date(startOfToday);
            startOf1Month.setMonth(startOf1Month.getMonth() - 1);

            const filteredInvoices = invoices.filter((inv) => {
              const d = new Date(inv.createdAt);
              if (historyDateFilter === 'today' && d < startOfToday) return false;
              if (historyDateFilter === 'yesterday' && (d < startOfYesterday || d >= startOfToday)) return false;
              if (historyDateFilter === '7d' && d < startOf7Days) return false;
              if (historyDateFilter === '1m' && d < startOf1Month) return false;
              if (
                historyPaymentFilter !== 'all' &&
                (inv.paymentMethod || 'Cash').toLowerCase() !== historyPaymentFilter.toLowerCase()
              ) {
                return false;
              }

              const q = historySearch.trim().toLowerCase();
              if (!q) return true;
              return (
                (inv.invoiceNumber || '').toLowerCase().includes(q) ||
                (inv.customerName || '').toLowerCase().includes(q) ||
                (inv.customerPhone || '').toLowerCase().includes(q) ||
                (inv.items || []).some((it) => (it.productName || '').toLowerCase().includes(q))
              );
            });

            return (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-[#5A010E]" />
                  <h2 className="text-base sm:text-xl font-bold text-slate-900">
                    Bill History ({filteredInvoices.length})
                  </h2>
                </div>

                <div className="card overflow-hidden">
                  <div className="px-4 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search bill #, name, mobile..."
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        className="input-field pl-9 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={historyDateFilter}
                        onChange={(e) => setHistoryDateFilter(e.target.value)}
                        className="input-field py-1.5 text-xs w-full sm:w-36"
                      >
                        <option value="all">All Time</option>
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="7d">Last 7 Days</option>
                        <option value="1m">Last 1 Month</option>
                      </select>
                      <select
                        value={historyPaymentFilter}
                        onChange={(e) => setHistoryPaymentFilter(e.target.value)}
                        className="input-field py-1.5 text-xs w-full sm:w-36"
                      >
                        <option value="all">All Payments</option>
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                {filteredInvoices.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF6F0] text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Bill #</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Contact</th>
                          <th className="px-4 py-3">Items</th>
                          <th className="px-4 py-3">Payment</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Date & Time</th>
                          <th className="px-4 py-3 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredInvoices.map((inv) => (
                          <tr key={inv._id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono font-bold text-[#5A010E] whitespace-nowrap">
                              {inv.invoiceNumber}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{inv.customerName || 'Walk-in Customer'}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                              {inv.customerPhone && !/^[0-9A-F]{16,}$/i.test(inv.customerPhone.trim())
                                ? inv.customerPhone
                                : '—'}
                            </td>
                            <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                              {(inv.items || []).map((it) => `${it.productName} ×${it.quantity}`).join(', ')}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700 font-medium">
                              {inv.paymentMethod || 'Cash'}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                              ₹{Number(inv.grandTotal ?? inv.totalAmount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <StatusBadge status={inv.status} />
                            </td>
                            <td className="px-4 py-3 text-[11px] text-slate-500 whitespace-nowrap">
                              {new Date(inv.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setReceiptModal(inv)}
                                className="btn-secondary py-1 px-2.5 text-[11px]"
                              >
                                <Eye className="h-3.5 w-3.5" /> View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No bills found for the selected filter.
                  </div>
                )}
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <>
          {/* Active Customer Bar */}
          <div className="card p-3.5 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-3 bg-[#FAF6F0]/70 border-[#5A010E]/15">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                activeCustomer.isReturning ? 'bg-emerald-100 text-emerald-700' : 'bg-[#F2E6D4] text-[#5A010E]'
              }`}>
                {activeCustomer.isReturning ? <UserCheck className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 truncate">{activeCustomer.name}</p>
                  {activeCustomer.isReturning ? (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      Old Customer • {activeCustomer.customer?.totalVisits || activeCustomer.visits.length} Visit(s)
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                      New Customer
                    </span>
                  )}
                  {Number(discount) > 0 && (
                    <span className="rounded-full bg-[#5A010E]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#5A010E]">
                      Discount: ₹{Number(discount).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {activeCustomer.phone ? `Mobile: ${activeCustomer.phone}` : 'No mobile number'}
                  {activeCustomer.isReturning && activeCustomer.customer?.totalSpent > 0
                    ? ` • Total Spent: ₹${Number(activeCustomer.customer.totalSpent).toLocaleString('en-IN')}`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={openNewBillModal} className="btn-secondary py-1.5 px-3 text-xs">
                {activeCustomer.isReturning ? 'View History / Edit' : 'Change Customer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveCustomer(null);
                  setScannedTags([]);
                  setCustomerName('');
                  setCustomerPhone('');
                  setDiscount(0);
                }}
                className="btn-secondary py-1.5 px-3 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                Cancel Bill
              </button>
            </div>
          </div>

          {/* Full-Width RFID Counter Scanner */}
          <div className="card p-4 sm:p-5 space-y-4">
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
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {scannedTags.map((t) => {
                const productQty = scannedTags.filter((x) => x.productId._id === t.productId._id).length;
                return (
                  <div
                    key={t.EPC}
                    className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {t.productId.image ? (
                        <img
                          src={t.productId.image}
                          alt={t.productId.productName}
                          className="h-16 w-16 rounded-xl object-cover border border-emerald-200 bg-white shrink-0"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-xl border border-emerald-200 bg-white flex items-center justify-center text-[#5A010E]/50 shrink-0">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate">{t.productId.productName}</p>
                          <span className="rounded-full bg-[#5A010E]/10 px-2 py-0.5 text-[10px] font-bold text-[#5A010E] shrink-0">
                            Qty: 1 {productQty > 1 ? `(${productQty} scanned)` : ''}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-slate-500 truncate">
                          {t.EPC}
                          {t.productId.SKU ? ` • ${t.productId.SKU}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-sm font-bold text-[#5A010E]">
                        ₹{Number(t.productId.sellingPrice || 0).toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeScannedTag(t.EPC)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600"
                        title="Remove scanned tag"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
              Point your RFID reader at the items to scan and add them to the bill.
            </div>
          )}
        </div>

        {/* Proceed to Billing Action Bar (visible once at least 1 tag is scanned) */}
        {scannedTags.length > 0 && (
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {scannedTags.length} tag(s) scanned • {groupedItems.length} product(s)
              </p>
              <p className="text-xl font-bold text-[#5A010E]">
                Subtotal: ₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBillModal(true)}
              className="btn-primary py-2.5 px-6 justify-center text-sm"
            >
              <ShoppingCart className="h-4 w-4" /> Proceed to Billing
            </button>
          </div>
        )}
      </div>
        </>
      )}

      {/* New Bill: Customer Lookup & Returning History Modal */}
      {showCustomerModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setShowCustomerModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#E6DCD0]/80 flex items-center justify-between bg-[#FAF6F0] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-[#5A010E] text-[#F2E6D4] flex items-center justify-center shadow-xs shrink-0">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 leading-tight">New Bill</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">Search by mobile number to auto-fill returning customer</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomerModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleStartBilling} className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
                <div className="rounded-xl border border-[#E6DCD0] bg-[#FAF6F0]/55 p-4 space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">Customer Mobile Number</label>
                      <span className="text-[10px] font-medium text-slate-400">10-digit number</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Phone className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          autoFocus
                          maxLength={15}
                          placeholder="e.g., 9876543210"
                          className="input-field bg-white pl-9 w-full"
                          value={lookupPhone}
                          onChange={(e) => setLookupPhone(e.target.value.replace(/[^\d+\-\s]/g, ''))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => runCustomerLookup(lookupPhone)}
                        disabled={lookupLoading || lookupPhone.replace(/\D/g, '').length < 10}
                        className="btn-primary px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-45"
                        title="Search customer by mobile number"
                      >
                        {lookupLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                        Search
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">Customer Name</label>
                      {!lookupLoading && lookupResult?.found && lookupResult.customer?.name && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Auto-filled
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <User className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="e.g., Amit Kumar"
                        className="input-field bg-white pl-9 w-full"
                        value={lookupName}
                        onChange={(e) => setLookupName(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {lookupLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5A010E]" />
                    <span>Checking customer records in database...</span>
                  </div>
                )}

                {!lookupLoading && lookupResult && (() => {
                  const visitCount = lookupResult.customer?.totalVisits || lookupResult.visits?.length || 0;
                  const isLoyalCustomer = visitCount > 2;
                  return lookupResult.found ? (
                    <div className="space-y-3">
                      <div className={`rounded-xl border p-3.5 space-y-2.5 ${
                        isLoyalCustomer
                          ? 'border-amber-200/90 bg-gradient-to-r from-amber-50/90 via-emerald-50/50 to-teal-50/40'
                          : 'border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 to-teal-50/40'
                      }`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className={`h-7 w-7 rounded-lg text-white flex items-center justify-center shrink-0 ${
                              isLoyalCustomer ? 'bg-amber-600' : 'bg-emerald-600'
                            }`}>
                              <UserCheck className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                {isLoyalCustomer ? 'Loyal Customer' : 'Returning Customer'}
                                {lookupResult.customer?.name ? ` • ${lookupResult.customer.name}` : ''}
                              </p>
                              <p className="text-[10px] text-emerald-700">
                                Verified via mobile number
                              </p>
                            </div>
                          </div>
                          {isLoyalCustomer ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold">
                              <Sparkles className="h-3 w-3" />
                              Loyal Customer
                            </span>
                          ) : (
                            <span className="rounded-full bg-white border border-emerald-200 text-emerald-700 px-2.5 py-0.5 text-[10px] font-bold">
                              Returning ({visitCount} {visitCount === 1 ? 'visit' : 'visits'})
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="rounded-lg bg-white p-2.5 border border-emerald-100 shadow-2xs">
                            <span className="text-[10px] uppercase tracking-wide text-slate-400 block">Total Visits</span>
                            <strong className="text-emerald-700 text-sm font-extrabold">
                              {lookupResult.customer?.totalVisits || lookupResult.visits.length}
                            </strong>
                          </div>
                          <div className="rounded-lg bg-white p-2.5 border border-emerald-100 shadow-2xs">
                            <span className="text-[10px] uppercase tracking-wide text-slate-400 block">Total Spent</span>
                            <strong className="text-slate-900 text-sm font-extrabold">
                              ₹{Number(lookupResult.customer?.totalSpent || 0).toLocaleString('en-IN')}
                            </strong>
                          </div>
                          <div className="rounded-lg bg-white p-2.5 border border-emerald-100 shadow-2xs">
                            <span className="text-[10px] uppercase tracking-wide text-slate-400 block">First Visit</span>
                            <strong className="text-slate-800 text-xs font-bold">
                              {lookupResult.customer?.firstVisitAt
                                ? new Date(lookupResult.customer.firstVisitAt).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </strong>
                          </div>
                          <div className="rounded-lg bg-white p-2.5 border border-emerald-100 shadow-2xs">
                            <span className="text-[10px] uppercase tracking-wide text-slate-400 block">Last Visit</span>
                            <strong className="text-slate-800 text-xs font-bold">
                              {lookupResult.customer?.lastVisitAt
                                ? new Date(lookupResult.customer.lastVisitAt).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* All Customer Visits (Year / Month / Day / Time) */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-[#5A010E]" />
                            All Visits & Purchases ({lookupResult.visits.length})
                          </p>
                        </div>
                        <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                          {lookupResult.visits.map((v, idx) => (
                            <div key={v._id} className="px-3.5 py-2.5 text-xs hover:bg-slate-50/70 transition-colors">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <span className="inline-flex h-5 px-1.5 items-center justify-center rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                                    #{lookupResult.visits.length - idx}
                                  </span>
                                  <span className="font-mono font-bold text-[#5A010E] bg-[#F2E6D4]/70 px-1.5 py-0.5 rounded text-[10px]">
                                    {v.invoiceNumber}
                                  </span>
                                  <span className="font-semibold text-slate-800">
                                    {v.dayName},{' '}
                                    {new Date(v.createdAt).toLocaleDateString('en-IN', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                    })}{' '}
                                    •{' '}
                                    {new Date(v.createdAt).toLocaleTimeString('en-IN', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                    {v.paymentMethod || 'Cash'}
                                  </span>
                                  <span className="font-bold text-slate-900">
                                    ₹{Number(v.totalAmount || 0).toLocaleString('en-IN')}
                                  </span>
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 truncate">
                                {(v.items || []).map((it) => `${it.productName} ×${it.quantity}`).join(', ')}
                                {v.discount > 0 ? ` • Discount: ₹${v.discount}` : ''}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Loyalty Discount for Returning Customer */}
                      <div className="rounded-xl border border-[#5A010E]/15 bg-[#FAF6F0]/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-[#5A010E] flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5" /> {isLoyalCustomer ? 'Loyal Customer Discount (₹)' : 'Customer Discount (₹)'}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {[0, 100, 250, 500, 1000].map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() => setLoyaltyDiscount(amt === 0 ? '' : String(amt))}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                  (amt === 0 && !Number(loyaltyDiscount)) || Number(loyaltyDiscount) === amt
                                    ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {amt === 0 ? 'None' : `₹${amt}`}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="number"
                          min="0"
                          placeholder="Enter ₹"
                          className="input-field sm:w-32 py-1.5 text-xs text-right bg-white"
                          value={loyaltyDiscount}
                          onChange={(e) => setLoyaltyDiscount(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-center gap-3 text-xs">
                      <UserPlus className="h-5 w-5 text-amber-700 shrink-0" />
                      <div>
                        <p className="font-bold text-amber-900">New Customer</p>
                        <p className="text-[11px] text-amber-800">
                          No previous bills found for this mobile number. Click Start Billing below to continue.
                        </p>
                      </div>
                    </div>
                  );
                })()}
                </div>

                <div className="shrink-0 px-5 py-3.5 border-t border-[#E6DCD0]/80 bg-[#FAF6F0]/70 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCustomerModal(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary py-2 px-5 text-xs inline-flex items-center gap-1.5">
                    Start Billing
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Current Bill Modal (opens only when user clicks Proceed to Billing) */}
      {showBillModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setShowBillModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 max-w-lg w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-[#5A010E]" />
                  <h2 className="text-base font-bold text-slate-900">Current Bill</h2>
                  <span className="text-xs font-semibold text-[#5A010E] bg-[#F2E6D4] px-2.5 py-0.5 rounded-full">
                    {scannedTags.length} tag(s)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBillModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {groupedItems.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {groupedItems.map((item) => (
                    <div
                      key={item.productId}
                      className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between gap-2.5"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.productName}
                          className="h-12 w-12 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-400 shrink-0">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 truncate">{item.productName}</p>
                        <p className="text-[11px] text-slate-500">
                          ₹{item.unitPrice.toLocaleString('en-IN')} × <strong>Qty: {item.quantity}</strong> ={' '}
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
                <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No tags in bill. Scan RFID tags first.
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
                      type="tel"
                      maxLength={15}
                      placeholder="Mobile number"
                      className="input-field mt-1"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/[^\d+\-\s]/g, ''))}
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
          </div>,
          document.body
        )}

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

              <div className="text-xs flex items-start justify-between gap-2 text-slate-600">
                <div className="space-y-0.5">
                  <p>
                    Customer: <strong className="text-slate-900">{receiptModal.customerName}</strong>
                  </p>
                  {receiptModal.customerPhone && !/^[0-9A-F]{16,}$/i.test(receiptModal.customerPhone.trim()) && (
                    <p>
                      Mobile: <strong className="text-slate-900 font-mono">{receiptModal.customerPhone}</strong>
                    </p>
                  )}
                </div>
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
