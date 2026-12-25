import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, StatCard, DetailModal, Pagination } from '../../components/Common';
import { ArrowDownLeft, ArrowUpRight, Sliders, ClipboardCheck, Boxes, RotateCcw, AlertTriangle, Search } from 'lucide-react';

export default function InventoryPage() {
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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
        await api.post('/inventory/return', {
          productId: opForm.productId,
          quantity: Number(opForm.quantity),
          condition: opForm.condition,
          epc: opForm.epc,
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
        const epcList = opForm.epc
          .split(/[\s,]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);
        const payload =
          opForm.type === 'adjustment'
            ? { productId: opForm.productId, newQuantity: Number(opForm.newQuantity), reference: opForm.reference, remarks: opForm.remarks }
            : {
                productId: opForm.productId,
                quantity: Number(opForm.quantity),
                reference: opForm.reference,
                remarks: opForm.remarks,
                ...(opForm.type === 'stock-in' && epcList.length > 0 ? { epcs: epcList } : {}),
              };
        await api.post(`/inventory/${opForm.type}`, payload);
        setSuccessMsg(`Inventory ${opForm.type.replace('-', ' ')} recorded successfully.`);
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

  const handleVerify = async (confirmAdjustments = false) => {
    if (!selectedSessionId) return;
    setError('');
    setSuccessMsg('');
    try {
      const { data } = await api.post('/inventory/verification', {
        scanSessionId: selectedSessionId,
        confirmAdjustments,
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
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Inventory & RFID Verification</h1>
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
            <StatCard
              title="Damaged / Missing"
              value={`${summary.damagedTotal || 0} / ${summary.missingTotal || 0}`}
              subtitle={`${summary.lowStockCount} low stock`}
              color="rose"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Stock Operations */}
        <div className="card p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Stock Operation</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'stock-in' })}
              className={`${opForm.type === 'stock-in' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] justify-center whitespace-nowrap`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" /> Stock In
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'stock-out' })}
              className={`${opForm.type === 'stock-out' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] justify-center whitespace-nowrap`}
            >
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" /> Stock Out
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'return' })}
              className={`${opForm.type === 'return' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] justify-center whitespace-nowrap`}
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" /> Return
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'mark-status' })}
              className={`${opForm.type === 'mark-status' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 text-[11px] justify-center whitespace-nowrap`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Damaged
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'adjustment' })}
              className={`${opForm.type === 'adjustment' ? 'btn-primary' : 'btn-secondary'} col-span-2 sm:col-span-1 px-2 py-2 text-[11px] justify-center whitespace-nowrap`}
            >
              <Sliders className="h-3.5 w-3.5 shrink-0" /> Adjust
            </button>
          </div>

          <form onSubmit={handleStockOperation} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-700">
                Product {opForm.epc.trim() && (opForm.type === 'return' || opForm.type === 'mark-status') ? '(Optional if EPC scanned)' : '*'}
              </label>
              <select
                required={!opForm.epc.trim() || (opForm.type !== 'return' && opForm.type !== 'mark-status')}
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
            {(opForm.type === 'stock-in' || opForm.type === 'return' || opForm.type === 'mark-status') && (
              <div>
                <label className="text-xs font-medium text-slate-700">
                  RFID Tag EPC {opForm.type === 'stock-in' ? '(Optional — prevents duplicate stock-in)' : '(Scan tag to auto-identify)'}
                </label>
                <input
                  placeholder="Scan or paste EPC..."
                  className="input-field mt-1 font-mono uppercase"
                  value={opForm.epc}
                  onChange={(e) => setOpForm({ ...opForm, epc: e.target.value })}
                />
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
                <label className="text-xs font-medium text-slate-700">Reference</label>
                <input
                  placeholder="PO-102 / INV-09"
                  className="input-field mt-1"
                  value={opForm.reference}
                  onChange={(e) => setOpForm({ ...opForm, reference: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Remarks</label>
              <input
                className="input-field mt-1"
                value={opForm.remarks}
                onChange={(e) => setOpForm({ ...opForm, remarks: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              Submit {opForm.type.replace('-', ' ')}
            </button>
          </form>
        </div>

        {/* Inventory Verification */}
        <div className="card p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">RFID Inventory Verification</h2>
          <p className="text-xs text-slate-500">
            Compare expected system stock against tags detected in an RFID scan session.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              className="input-field w-full"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
            >
              <option value="">Select scan session...</option>
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {new Date(s.startedAt).toLocaleString()} — {s.uniqueTagsCount} tags ({s.status})
                </option>
              ))}
            </select>
            <button onClick={() => handleVerify(false)} disabled={!selectedSessionId} className="btn-primary w-full sm:w-auto justify-center shrink-0">
              <ClipboardCheck className="h-4 w-4" /> Verify
            </button>
          </div>

          {verificationResult && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="block text-slate-500">Expected</span>
                  <span className="text-base font-bold">{verificationResult.summary.expectedTotal}</span>
                </div>
                <div className="rounded-lg bg-emerald-50 p-2">
                  <span className="block text-emerald-600">Scanned</span>
                  <span className="text-base font-bold text-emerald-700">{verificationResult.summary.scannedTotal}</span>
                </div>
                <div className="rounded-lg bg-rose-50 p-2">
                  <span className="block text-rose-600">Missing</span>
                  <span className="text-base font-bold text-rose-700">{verificationResult.summary.missingTotal}</span>
                </div>
                <div className="rounded-lg bg-amber-50 p-2">
                  <span className="block text-amber-600">Unknown</span>
                  <span className="text-base font-bold text-amber-700">
                    {verificationResult.summary.unknownTagsCount}
                  </span>
                </div>
              </div>

              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 text-xs">
                {verificationResult.comparison.map((c) => (
                  <div key={c.productId} className="py-1.5 flex items-center justify-between">
                    <span className="font-medium text-slate-800">{c.productName}</span>
                    <div className="flex items-center gap-2">
                      <span>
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
                  className="btn-primary bg-amber-600 hover:bg-amber-700 w-full text-xs"
                >
                  Confirm & Apply Stock Adjustments
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Rack / Box Wise Stock */}
      <div className="card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Rack / Box Wise Stock</h2>
          <span className="text-[11px] font-medium text-slate-500">{products.length} items</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto">
          {Object.entries(
            products.reduce((acc, p) => {
              const rack = p.rackLocation?.trim() || 'Unassigned Rack';
              if (!acc[rack]) acc[rack] = { units: 0, value: 0, items: 0 };
              acc[rack].items += 1;
              acc[rack].units += p.totalQuantity || 0;
              acc[rack].value += (p.totalQuantity || 0) * (p.sellingPrice || 0);
              return acc;
            }, {})
          ).map(([rack, info]) => (
            <div
              key={rack}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{rack}</p>
                <p className="text-[11px] text-slate-500">{info.items} products • {info.units} units</p>
              </div>
              <span className="font-bold text-[#5A010E]">
                ₹{Number(info.value).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
          {products.length === 0 && (
            <p className="text-xs text-slate-500 py-4 text-center sm:col-span-2 lg:col-span-3">
              No products in inventory yet.
            </p>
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
