import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, StatCard, DetailModal, Pagination } from '../../components/Common';
import { Sliders, ClipboardCheck, Boxes, RotateCcw, AlertTriangle, Search, Radio, ShieldCheck, ArrowRight, ArrowLeft, X } from 'lucide-react';
import AuditPage from './AuditPage';

export default function InventoryPage({ defaultTab = 'home' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab');
  const initialTab = paramTab === 'audit' || paramTab === 'inventory' ? paramTab : defaultTab;
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const nextParam = searchParams.get('tab');
    if (nextParam === 'audit' || nextParam === 'inventory') {
      setActiveTab(nextParam);
    } else {
      setActiveTab(defaultTab);
    }
  }, [defaultTab, searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'audit' || tab === 'inventory') {
      setSearchParams({ tab }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [scannedTagInfo, setScannedTagInfo] = useState(null);
  const [scanningEpc, setScanningEpc] = useState(false);
  const [scannerReadyMsg, setScannerReadyMsg] = useState('');
  const [showReturnModal, setShowReturnModal] = useState(false);
  const epcInputRef = useRef(null);

  const [opForm, setOpForm] = useState({
    type: 'return',
    productId: '',
    quantity: 1,
    newQuantity: 0,
    epc: '',
    condition: 'good',
    statusChoice: 'damaged',
    reference: '',
    remarks: '',
  });

  const [detailTx, setDetailTx] = useState(null);
  const [histSearch, setHistSearch] = useState('');
  const [histTypeFilter, setHistTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadData = async () => {
    setLoading(true);
    try {
      const [invRes, histRes, sessRes] = await Promise.all([
        api.get('/inventory'),
        api.get('/inventory/history'),
        api.get('/scan-sessions'),
      ]);
      setSummary(invRes.data.summary);
      setProducts(invRes.data.products);
      setHistory(histRes.data.history);
      setSessions(sessRes.data.sessions);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStockOperation = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      if (opForm.type === 'return') {
        const epcList = [
          ...new Set(
            opForm.epc
              .split(/[\s,]+/)
              .map((s) => s.trim().toUpperCase())
              .filter(Boolean)
          ),
        ];
        await api.post('/inventory/return', {
          productId: opForm.productId,
          quantity: epcList.length > 0 ? epcList.length : Number(opForm.quantity),
          condition: opForm.condition,
          epcs: epcList,
          reference: opForm.reference,
          remarks: opForm.remarks,
        });
        setSuccessMsg('Customer return recorded successfully.');
      } else if (opForm.type === 'mark-status') {
        await api.post('/inventory/mark-status', {
          productId: opForm.productId,
          quantity: Number(opForm.quantity),
          status: opForm.statusChoice,
          epc: opForm.epc,
          remarks: opForm.remarks,
        });
        setSuccessMsg(`Marked as ${opForm.statusChoice} successfully.`);
      } else if (opForm.type === 'adjustment') {
        await api.post('/inventory/adjustment', {
          productId: opForm.productId,
          newQuantity: Number(opForm.newQuantity),
          reference: opForm.reference,
          remarks: opForm.remarks,
        });
        setSuccessMsg('Inventory adjustment recorded successfully.');
      }
      setOpForm((prev) => ({ ...prev, epc: '', reference: '', remarks: '' }));
      setShowReturnModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Stock operation failed');
    }
  };

  const filteredHistory = history.filter((h) => {
    const q = histSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (h.productId?.productName || '').toLowerCase().includes(q) ||
      (h.reference || '').toLowerCase().includes(q) ||
      (h.remarks || '').toLowerCase().includes(q);
    const matchesType = histTypeFilter === 'all' || h.transactionType === histTypeFilter;
    return matchesSearch && matchesType;
  });

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedHistory = filteredHistory.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading && activeTab !== 'audit') return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {activeTab !== 'home' && (
            <button
              type="button"
              onClick={() => switchTab('home')}
              className="btn-secondary py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          )}
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">
            {activeTab === 'audit' ? 'Audit' : 'Inventory'}
          </h1>
        </div>
      </div>

      {activeTab === 'home' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => switchTab('inventory')}
            className="card p-5 text-left hover:border-[#5A010E]/35 hover:shadow-md transition-all group flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
                <Boxes className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#FAF6F0] border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                {summary?.totalUnits ?? 0} Unit(s)
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-[#5A010E] transition-colors">
                Inventory
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Manage customer returns, verify RFID stock counts & view stock movement history.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-[#5A010E]">
              <span>Open Inventory</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchTab('audit')}
            className="card p-5 text-left hover:border-[#5A010E]/35 hover:shadow-md transition-all group flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#FAF6F0] border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                {sessions.length} Session(s)
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-[#5A010E] transition-colors">
                Audit
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Run floor & rack RFID audits, compare morning vs current scans & export audit reports.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-[#5A010E]">
              <span>Open Audit</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>
      ) : activeTab === 'audit' ? (
        <AuditPage embedded />
      ) : (
        <>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      {summary ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-4 content-start">
            <StatCard title="Available Stock Units" value={summary.totalUnits} subtitle={`${summary.totalProducts} active products`} icon={Boxes} color="emerald" />
            <StatCard title="Sold Units" value={summary.soldTotal || 0} color="blue" />
            <StatCard title="Returned Units" value={summary.returnedTotal || 0} color="indigo" />
            <StatCard title="Low Stock Items" value={summary.lowStockCount} color="rose" />
          </div>

          {/* Customer Return Launcher Card (matches Billing's New Bill card) */}
          <div className="lg:col-span-5 flex">
            <button
              type="button"
              onClick={() => {
                setError('');
                setSuccessMsg('');
                setScannedTagInfo(null);
                setScannerReadyMsg('');
                setShowReturnModal(true);
              }}
              className="card p-5 text-left hover:border-[#5A010E]/35 hover:shadow-md transition-all group flex flex-col justify-between gap-4 w-full"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="h-12 w-12 rounded-2xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
                  <RotateCcw className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-[#FAF6F0] border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                  {summary?.returnedTotal || 0} Return(s)
                </span>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 group-hover:text-[#5A010E] transition-colors">
                  Customer Return
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Scan returned RFID tag(s) or select product to restock good items or record damaged stock.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-[#5A010E]">
                <span>Start Customer Return</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => {
              setError('');
              setSuccessMsg('');
              setScannedTagInfo(null);
              setScannerReadyMsg('');
              setShowReturnModal(true);
            }}
            className="card p-5 text-left hover:border-[#5A010E]/35 hover:shadow-md transition-all group flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
                <RotateCcw className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#FAF6F0] border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                0 Return(s)
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-[#5A010E] transition-colors">
                Customer Return
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Scan returned RFID tag(s) or select product to restock good items or record damaged stock.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-[#5A010E]">
              <span>Start Customer Return</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>
      )}

      {/* Customer Return Modal */}
      {showReturnModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setShowReturnModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#E6DCD0]/80 bg-[#FAF6F0] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-[#5A010E] text-[#F2E6D4] flex items-center justify-center shrink-0">
                    <RotateCcw className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Customer Return</h2>
                    <p className="text-[11px] text-slate-500">Scan returned RFID tag or select product to restock</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleStockOperation} className="flex-1 overflow-y-auto p-5 space-y-3.5">
            <div>
              <label className="text-xs font-medium text-slate-700">
                Product {opForm.epc.trim() && opForm.type === 'return' ? '(Optional if EPC scanned)' : '*'}
              </label>
              <select
                required={!opForm.epc.trim() || opForm.type !== 'return'}
                className="input-field mt-1"
                value={opForm.productId}
                onChange={(e) => setOpForm({ ...opForm, productId: e.target.value })}
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.productName} ({p.SKU}) — Avail: {p.totalQuantity}
                  </option>
                ))}
              </select>
            </div>
            {opForm.type === 'return' && (
              <div>
                <label className="text-xs font-medium text-slate-700">
                  RFID Tag EPC (Scan tag to auto-identify)
                </label>
                <div className="flex gap-2 mt-1">
                  <input
                    ref={epcInputRef}
                    placeholder="Scan or paste EPC(s) (comma/space separated)..."
                    className="input-field font-mono uppercase flex-1"
                    value={opForm.epc}
                    onChange={(e) => {
                      const val = e.target.value;
                      const count = new Set(
                        val
                          .split(/[\s,]+/)
                          .map((s) => s.trim().toUpperCase())
                          .filter(Boolean)
                      ).size;
                      setOpForm((prev) => ({
                        ...prev,
                        epc: val,
                        ...(prev.type === 'return' && count > 0 ? { quantity: count } : {}),
                      }));
                      setScannedTagInfo(null);
                      setScannerReadyMsg('');
                    }}
                  />
                  <button
                    type="button"
                    disabled={scanningEpc}
                    onClick={async () => {
                      const epcList = [
                        ...new Set(
                          opForm.epc
                            .split(/[\s,]+/)
                            .map((s) => s.trim().toUpperCase())
                            .filter(Boolean)
                        ),
                      ];
                      if (epcList.length === 0) {
                        setError('');
                        setScannedTagInfo(null);
                        setScannerReadyMsg('Scanner ready — point your RFID reader at the tag(s) to auto-fill EPC.');
                        epcInputRef.current?.focus();
                        return;
                      }
                      setScanningEpc(true);
                      setError('');
                      setScannerReadyMsg('');
                      setScannedTagInfo(null);
                      try {
                        const { data } = await api.get('/rfid-tags/lookup', { params: { epc: epcList[0] } });
                        const tag = data.tag;
                        setScannedTagInfo({ ...tag, scannedCount: epcList.length });
                        setOpForm((prev) => ({
                          ...prev,
                          ...(tag?.productId?._id ? { productId: tag.productId._id } : {}),
                          ...(prev.type === 'return' ? { quantity: epcList.length } : {}),
                        }));
                      } catch (err) {
                        setError(err.response?.data?.message || 'RFID tag not found');
                      } finally {
                        setScanningEpc(false);
                      }
                    }}
                    className="btn-primary px-3 py-2 text-xs shrink-0"
                  >
                    <Radio className="h-3.5 w-3.5" /> {scanningEpc ? 'Scanning...' : 'Scan'}
                  </button>
                </div>
                {scannerReadyMsg && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#5A010E]">{scannerReadyMsg}</p>
                )}
                {scannedTagInfo && (
                  <div className="mt-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] text-emerald-800 flex items-center justify-between gap-2">
                    <span className="truncate">
                      <strong>{scannedTagInfo.productId?.productName || 'Unassigned Tag'}</strong>
                      {scannedTagInfo.productId?.SKU ? ` (${scannedTagInfo.productId.SKU})` : ''}
                    </span>
                    <span className="font-semibold uppercase shrink-0">Status: {scannedTagInfo.status}</span>
                  </div>
                )}
              </div>
            )}
            {opForm.type === 'return' && (
              <div>
                <label className="text-xs font-medium text-slate-700">Returned Item Condition</label>
                <select
                  className="input-field mt-1"
                  value={opForm.condition}
                  onChange={(e) => setOpForm({ ...opForm, condition: e.target.value })}
                >
                  <option value="good">Good (Restock to Available)</option>
                  <option value="damaged">Damaged (Move to Damaged Stock)</option>
                </select>
              </div>
            )}
            {opForm.type === 'mark-status' && (
              <div>
                <label className="text-xs font-medium text-slate-700">Stock Issue Type</label>
                <select
                  className="input-field mt-1"
                  value={opForm.statusChoice}
                  onChange={(e) => setOpForm({ ...opForm, statusChoice: e.target.value })}
                >
                  <option value="damaged">Damaged</option>
                  <option value="missing">Missing</option>
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              {opForm.type === 'adjustment' ? (
                <div>
                  <label className="text-xs font-medium text-slate-700">New Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    className="input-field mt-1"
                    value={opForm.newQuantity}
                    onChange={(e) => setOpForm({ ...opForm, newQuantity: e.target.value })}
                  />
                </div>
              ) : (
                <div>
                  <label className="text-xs font-medium text-slate-700">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="input-field mt-1"
                    value={opForm.quantity}
                    onChange={(e) => setOpForm({ ...opForm, quantity: e.target.value })}
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-slate-700">Remarks</label>
                <input
                  placeholder="Optional note or reason..."
                  className="input-field mt-1"
                  value={opForm.remarks}
                  onChange={(e) => setOpForm({ ...opForm, remarks: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowReturnModal(false)}
                className="btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary py-2 px-5 text-xs">
                Submit Return
              </button>
            </div>
          </form>
        </div>
      </div>,
      document.body
    )}

      {/* Search & Filter Stock Movement History */}
      <div className="card p-3 sm:p-3.5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search product, ref, remarks..."
            value={histSearch}
            onChange={(e) => {
              setHistSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-8 py-1.5 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { value: 'all', label: `All (${history.length})` },
            { value: 'stock_in', label: 'Stock In' },
            { value: 'sale', label: 'Sale' },
            { value: 'return', label: 'Return' },
            { value: 'exchange', label: 'Exchange' },
            { value: 'damaged', label: 'Damaged' },
            { value: 'missing', label: 'Missing' },
            { value: 'stock_out', label: 'Stock Out' },
            { value: 'adjustment', label: 'Adjustment' },
          ].map((tab) => {
            const count =
              tab.value === 'all'
                ? history.length
                : history.filter((h) => h.transactionType === tab.value).length;
            const active = histTypeFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setHistTypeFilter(tab.value);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap border ${
                  active
                    ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E] shadow-2xs'
                    : 'bg-[#FAF6F0]/60 text-slate-600 border-[#E6DCD0] hover:bg-[#F2E6D4]/60 hover:text-[#5A010E]'
                }`}
              >
                {tab.value === 'all' ? tab.label : `${tab.label}${count > 0 ? ` (${count})` : ''}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Transaction History (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        <h2 className="text-base font-semibold text-slate-900 px-1">Stock Movement History</h2>
        {paginatedHistory.map((h) => (
          <div
            key={h._id}
            onClick={() => setDetailTx(h)}
            className="card p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{h.productId?.productName}</p>
                <p className="text-[11px] text-slate-400">{new Date(h.createdAt).toLocaleString()}</p>
              </div>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700 shrink-0">
                {h.transactionType.replace('_', ' ')}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Qty</span>
                <span className="font-semibold text-slate-800">{h.quantity}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Change</span>
                <span className="font-mono font-medium text-slate-800">
                  {h.previousQuantity} → {h.newQuantity}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">By</span>
                <span className="text-slate-700 truncate block">{h.performedBy?.name || '—'}</span>
              </div>
            </div>
            {h.reference && (
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                Ref: <span className="font-medium text-slate-700">{h.reference}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop Transaction History */}
      <div className="hidden md:block card overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Stock Movement History</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Stock Change</th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedHistory.map((h) => (
              <tr
                key={h._id}
                onClick={() => setDetailTx(h)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 text-xs text-slate-500">{new Date(h.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{h.productId?.productName}</td>
                <td className="px-4 py-3 capitalize text-xs font-semibold text-slate-700">
                  {h.transactionType.replace('_', ' ')}
                </td>
                <td className="px-4 py-3">{h.quantity}</td>
                <td className="px-4 py-3 text-xs font-mono">
                  {h.previousQuantity} → {h.newQuantity}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{h.reference || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{h.performedBy?.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredHistory.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <DetailModal
        open={Boolean(detailTx)}
        title={detailTx?.productId?.productName || 'Stock Movement Details'}
        subtitle={detailTx ? new Date(detailTx.createdAt).toLocaleString() : ''}
        onClose={() => setDetailTx(null)}
        fields={
          detailTx
            ? [
                { label: 'Product', value: detailTx.productId?.productName || '—' },
                { label: 'Transaction Type', value: detailTx.transactionType?.replace('_', ' ') },
                { label: 'Quantity', value: detailTx.quantity },
                { label: 'Stock Change', value: `${detailTx.previousQuantity} → ${detailTx.newQuantity}`, mono: true },
                { label: 'Reference', value: detailTx.reference || '—' },
                { label: 'Performed By', value: detailTx.performedBy?.name || '—' },
                { label: 'Remarks', value: detailTx.remarks || '—', fullWidth: true },
              ]
            : []
        }
      />
        </>
      )}
    </div>
  );
}
