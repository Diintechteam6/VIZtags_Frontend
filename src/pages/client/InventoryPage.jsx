import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, StatCard, DetailModal, Pagination } from '../../components/Common';
import { ArrowDownLeft, ArrowUpRight, Sliders, ClipboardCheck, Boxes, RotateCcw, AlertTriangle, Search, Radio, Printer } from 'lucide-react';

export default function InventoryPage() {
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
  const [stockInPrintModal, setStockInPrintModal] = useState(null);
  const [verifyScope, setVerifyScope] = useState('scanned'); // 'scanned' | 'all'
  const epcInputRef = useRef(null);

  const [opForm, setOpForm] = useState({
    type: 'stock-in',
    productId: '',
    quantity: 1,
    newQuantity: 0,
    epc: '',
    condition: 'good',
    statusChoice: 'damaged',
    reference: '',
    remarks: '',
  });

  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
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
      if (sessRes.data.sessions.length > 0 && !selectedSessionId) {
        setSelectedSessionId(sessRes.data.sessions[0]._id);
      }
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
      } else {
        const epcList = [
          ...new Set(
            opForm.epc
              .split(/[\s,]+/)
              .map((s) => s.trim().toUpperCase())
              .filter(Boolean)
          ),
        ];
        if (opForm.type === 'stock-out') {
          const targetQty = Number(opForm.quantity) || 0;
          if (targetQty <= 0) {
            setError('Please enter a valid Quantity greater than 0.');
            return;
          }
          if (epcList.length !== targetQty) {
            setError(
              `Please scan ${targetQty} unique RFID tag(s) to match Quantity (${epcList.length}/${targetQty} scanned).`
            );
            return;
          }
        }
        const payload =
          opForm.type === 'adjustment'
            ? { productId: opForm.productId, newQuantity: Number(opForm.newQuantity), reference: opForm.reference, remarks: opForm.remarks }
            : {
                productId: opForm.productId,
                quantity: Number(opForm.quantity),
                reference: opForm.reference,
                remarks: opForm.remarks,
                ...(opForm.type === 'stock-out' && epcList.length > 0 ? { epcs: epcList } : {}),
                ...(opForm.type === 'stock-in' && epcList.length > 0 ? { epcs: epcList } : {}),
              };
        const { data } = await api.post(`/inventory/${opForm.type}`, payload);
        setSuccessMsg(`Inventory ${opForm.type.replace('-', ' ')} recorded successfully.`);
        if (opForm.type === 'stock-in' && data?.generatedEpcs?.length > 0) {
          setStockInPrintModal({
            product: data.product,
            epcs: data.generatedEpcs,
          });
        }
      }
      setOpForm((prev) => ({ ...prev, epc: '', reference: '', remarks: '' }));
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

  const handleVerify = async (confirmAdjustments = false, overrideScope) => {
    if (!selectedSessionId) return;
    setError('');
    setSuccessMsg('');
    try {
      const { data } = await api.post('/inventory/verification', {
        scanSessionId: selectedSessionId,
        confirmAdjustments,
        scope: overrideScope || verifyScope,
      });
      setVerificationResult(data);
      if (confirmAdjustments) {
        setSuccessMsg('Discrepancies confirmed and inventory quantities adjusted.');
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Inventory & Verify</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      {summary && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard title="Available Stock Units" value={summary.totalUnits} subtitle={`${summary.totalProducts} active products`} icon={Boxes} color="emerald" />
            <StatCard title="Sold Units" value={summary.soldTotal || 0} color="blue" />
            <StatCard title="Returned Units" value={summary.returnedTotal || 0} color="indigo" />
            <StatCard title="Low Stock Items" value={summary.lowStockCount} color="rose" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Stock Operations */}
        <div className="card p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Stock Operation</h2>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'stock-in' })}
              className={`${opForm.type === 'stock-in' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] sm:text-xs justify-center whitespace-nowrap`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" /> Stock In
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'stock-out' })}
              className={`${opForm.type === 'stock-out' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] sm:text-xs justify-center whitespace-nowrap`}
            >
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" /> Stock Out
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'return' })}
              className={`${opForm.type === 'return' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] sm:text-xs justify-center whitespace-nowrap`}
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" /> Return
            </button>
          </div>

          <form onSubmit={handleStockOperation} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-700">
                Product {opForm.epc.trim() && (opForm.type === 'return' || opForm.type === 'stock-out') ? '(Optional if EPC scanned)' : '*'}
              </label>
              <select
                required={!opForm.epc.trim() || (opForm.type !== 'return' && opForm.type !== 'stock-out')}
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
            {(opForm.type === 'stock-out' || opForm.type === 'return') && (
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
                {opForm.type === 'stock-out' && (
                  <p className="mt-1 text-[11px] font-semibold text-slate-600">
                    Scanned:{' '}
                    <span className="text-[#5A010E]">
                      {
                        new Set(
                          opForm.epc
                            .split(/[\s,]+/)
                            .map((s) => s.trim().toUpperCase())
                            .filter(Boolean)
                        ).size
                      }{' '}
                      / {Number(opForm.quantity) || 0} tag(s)
                    </span>
                  </p>
                )}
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
            <button type="submit" className="btn-primary w-full">
              Submit {opForm.type.replace('-', ' ')}
            </button>
          </form>
        </div>

        {/* Inventory Verification */}
        <div className="card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">RFID Inventory Verification</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare expected system stock against tags detected in an RFID scan session.
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setVerifyScope('scanned');
                  if (selectedSessionId && verificationResult) handleVerify(false, 'scanned');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  verifyScope === 'scanned'
                    ? 'bg-[#5A010E] text-[#F2E6D4]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Scanned Only
              </button>
              <button
                type="button"
                onClick={() => {
                  setVerifyScope('all');
                  if (selectedSessionId && verificationResult) handleVerify(false, 'all');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  verifyScope === 'all'
                    ? 'bg-[#5A010E] text-[#F2E6D4]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Full Shop
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <select
              className="input-field min-w-0 flex-1 text-xs sm:text-sm truncate"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
            >
              <option value="">Select scan session...</option>
              {sessions.map((s) => {
                const names = s.productNames || [];
                const prodLabel =
                  names.length > 0
                    ? ` • ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`
                    : '';
                const dateShort = new Date(s.startedAt).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <option key={s._id} value={s._id}>
                    {dateShort} — {s.uniqueTagsCount} tag(s){prodLabel}
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={() => handleVerify(false)}
              disabled={!selectedSessionId}
              className="btn-primary w-full sm:w-auto justify-center shrink-0"
            >
              <ClipboardCheck className="h-4 w-4" /> Verify
            </button>
          </div>

          {verificationResult && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
                  <span className="block text-[11px] font-medium text-slate-500">Expected</span>
                  <span className="text-lg font-extrabold text-slate-900">
                    {verificationResult.summary.expectedTotal}
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-2.5">
                  <span className="block text-[11px] font-medium text-emerald-700">Scanned</span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    {verificationResult.summary.scannedTotal}
                  </span>
                </div>
                <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-2.5">
                  <span className="block text-[11px] font-medium text-rose-700">Missing</span>
                  <span className="text-lg font-extrabold text-rose-700">
                    {verificationResult.summary.missingTotal}
                  </span>
                </div>
                <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-2.5">
                  <span className="block text-[11px] font-medium text-amber-700">Unknown</span>
                  <span className="text-lg font-extrabold text-amber-700">
                    {verificationResult.summary.unknownTagsCount}
                  </span>
                </div>
              </div>

              <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-xs bg-white">
                {verificationResult.comparison.map((c) => (
                  <div key={c.productId} className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/70">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{c.productName}</p>
                      {c.SKU && <p className="text-[10px] font-mono text-slate-400">{c.SKU}</p>}
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono font-semibold text-slate-700">
                        {c.scannedQuantity}/{c.expectedQuantity}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                ))}
              </div>

              {verificationResult.comparison.some((c) => c.discrepancy !== 0) && (
                <button
                  onClick={() => handleVerify(true)}
                  className="btn-primary bg-amber-600 hover:bg-amber-700 w-full text-xs justify-center py-2.5"
                >
                  Confirm & Apply Stock Adjustments
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter Stock Movement History */}
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search movements by product, reference, or remarks..."
            value={histSearch}
            onChange={(e) => {
              setHistSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <select
          value={histTypeFilter}
          onChange={(e) => {
            setHistTypeFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-48"
        >
          <option value="all">All Types ({history.length})</option>
          <option value="stock_in">Stock In</option>
          <option value="sale">Sale / Checkout</option>
          <option value="return">Return</option>
          <option value="exchange">Exchange</option>
          <option value="damaged">Damaged</option>
          <option value="missing">Missing</option>
          <option value="stock_out">Stock Out</option>
          <option value="adjustment">Adjustment</option>
        </select>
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

      {stockInPrintModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setStockInPrintModal(null)}
          >
            <div
              className={`bg-white rounded-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 ${
                stockInPrintModal.epcs.length > 1 ? 'max-w-3xl' : 'max-w-md'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">
                  New Stock Tags ({stockInPrintModal.epcs.length}{' '}
                  {stockInPrintModal.epcs.length === 1 ? 'Label' : 'Labels'})
                </h2>
                <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-mono font-semibold text-[#5A010E]">
                  {stockInPrintModal.product?.SKU}
                </span>
              </div>

              <div
                className={`max-h-[65vh] overflow-y-auto pr-1 grid gap-2.5 ${
                  stockInPrintModal.epcs.length >= 3
                    ? 'grid-cols-2 sm:grid-cols-3'
                    : stockInPrintModal.epcs.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1'
                }`}
              >
                {stockInPrintModal.epcs.map((epc, idx) => (
                  <div
                    key={epc}
                    className="rounded-xl border border-dashed border-[#5A010E]/25 bg-[#FAF6F0]/60 p-2.5 text-center space-y-1.5"
                  >
                    {stockInPrintModal.epcs.length > 1 && (
                      <span className="inline-block rounded-full bg-[#5A010E] px-2 py-0.5 text-[9px] font-bold text-[#F2E6D4]">
                        Tag {idx + 1} of {stockInPrintModal.epcs.length}
                      </span>
                    )}
                    <div className="flex justify-center bg-white p-1.5 rounded-lg border border-slate-100 w-fit mx-auto">
                      <QRCodeSVG
                        value={JSON.stringify({
                          name: stockInPrintModal.product?.productName,
                          sku: stockInPrintModal.product?.SKU,
                          epc,
                        })}
                        size={stockInPrintModal.epcs.length > 1 ? 68 : 96}
                      />
                    </div>
                    <p className="font-bold text-xs text-slate-900 truncate">
                      {stockInPrintModal.product?.productName}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">
                      SKU: {stockInPrintModal.product?.SKU}
                    </p>
                    <p className="font-mono text-[9px] bg-white rounded border border-slate-200 px-1.5 py-0.5 text-slate-700 break-all leading-tight">
                      {epc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setStockInPrintModal(null)} className="btn-secondary">
                  Close
                </button>
                <button type="button" onClick={() => window.print()} className="btn-primary">
                  <Printer className="h-4 w-4" /> Print{' '}
                  {stockInPrintModal.epcs.length > 1 ? `All (${stockInPrintModal.epcs.length})` : 'Label'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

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
    </div>
  );
}
