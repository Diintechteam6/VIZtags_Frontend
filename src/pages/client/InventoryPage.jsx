import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, StatCard, DetailModal } from '../../components/Common';
import { ArrowDownLeft, ArrowUpRight, Sliders, ClipboardCheck, Boxes } from 'lucide-react';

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
    reference: '',
    remarks: '',
  });

  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [detailTx, setDetailTx] = useState(null);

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
      const payload =
        opForm.type === 'adjustment'
          ? { productId: opForm.productId, newQuantity: Number(opForm.newQuantity), reference: opForm.reference, remarks: opForm.remarks }
          : { productId: opForm.productId, quantity: Number(opForm.quantity), reference: opForm.reference, remarks: opForm.remarks };

      await api.post(`/inventory/${opForm.type}`, payload);
      setSuccessMsg(`Inventory ${opForm.type.replace('-', ' ')} recorded successfully.`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Stock operation failed');
    }
  };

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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard title="Active Products" value={summary.totalProducts} icon={Boxes} color="blue" />
          <StatCard title="Total Stock Units" value={summary.totalUnits} color="emerald" />
          <StatCard title="Low Stock Items" value={summary.lowStockCount} color="rose" />
          <StatCard
            title="Inventory Value"
            value={`₹${Number(summary.totalValuation || 0).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            color="indigo"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Stock Operations */}
        <div className="card p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Stock Operation</h2>
          <div className="grid grid-cols-3 gap-1.5 sm:flex sm:gap-2">
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'stock-in' })}
              className={`${opForm.type === 'stock-in' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 sm:px-3 sm:py-2 text-[11px] sm:text-xs justify-center whitespace-nowrap`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" /> Stock In
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'stock-out' })}
              className={`${opForm.type === 'stock-out' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 sm:px-3 sm:py-2 text-[11px] sm:text-xs justify-center whitespace-nowrap`}
            >
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" /> Stock Out
            </button>
            <button
              type="button"
              onClick={() => setOpForm({ ...opForm, type: 'adjustment' })}
              className={`${opForm.type === 'adjustment' ? 'btn-primary' : 'btn-secondary'} px-2 py-2 sm:px-3 sm:py-2 text-[11px] sm:text-xs justify-center whitespace-nowrap`}
            >
              <Sliders className="h-3.5 w-3.5 shrink-0" /> Adjust
            </button>
          </div>

          <form onSubmit={handleStockOperation} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-700">Product *</label>
              <select
                required
                className="input-field mt-1"
                value={opForm.productId}
                onChange={(e) => setOpForm({ ...opForm, productId: e.target.value })}
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.productName} ({p.SKU}) — Current: {p.totalQuantity}
                  </option>
                ))}
              </select>
            </div>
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

      {/* Morning vs Evening Check & Rack Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Rack / Box Wise Stock */}
        <div className="card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Rack / Box Wise Stock</h2>
            <span className="text-[11px] font-medium text-slate-500">{products.length} items</span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto">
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
              <p className="text-xs text-slate-500 py-4 text-center">No products in inventory yet.</p>
            )}
          </div>
        </div>

        {/* Morning vs Evening Check Summary */}
        <div className="card p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Morning vs Evening Check</h2>
          <p className="text-xs text-slate-500">
            Compare opening (Morning) vs closing (Evening) RFID scans to track items sold or moved.
          </p>
          {(() => {
            const morning = sessions.find((s) => s.sessionType === 'morning_check' && s.status === 'completed') ||
              sessions.find((s) => s.sessionType === 'morning_check');
            const evening = sessions.find((s) => s.sessionType === 'evening_check' && s.status === 'completed') ||
              sessions.find((s) => s.sessionType === 'evening_check');
            const mCount = morning?.uniqueTagsCount ?? null;
            const eCount = evening?.uniqueTagsCount ?? null;
            const diff = mCount !== null && eCount !== null ? Math.max(0, mCount - eCount) : null;
            return (
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded-xl bg-[#F2E6D4]/60 p-3">
                  <span className="text-[10px] uppercase font-semibold text-[#5A010E] block">Morning</span>
                  <span className="text-lg font-extrabold text-slate-900">{mCount !== null ? mCount : '—'}</span>
                  <span className="block text-[10px] text-slate-500">
                    {morning ? new Date(morning.startedAt).toLocaleDateString() : 'No scan'}
                  </span>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <span className="text-[10px] uppercase font-semibold text-amber-800 block">Evening</span>
                  <span className="text-lg font-extrabold text-slate-900">{eCount !== null ? eCount : '—'}</span>
                  <span className="block text-[10px] text-slate-500">
                    {evening ? new Date(evening.startedAt).toLocaleDateString() : 'No scan'}
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <span className="text-[10px] uppercase font-semibold text-emerald-700 block">Sold / Moved</span>
                  <span className="text-lg font-extrabold text-emerald-700">{diff !== null ? diff : '—'}</span>
                  <span className="block text-[10px] text-slate-500">Difference</span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Mobile Transaction History (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        <h2 className="text-base font-semibold text-slate-900 px-1">Stock Movement History</h2>
        {history.map((h) => (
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
            {history.map((h) => (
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
