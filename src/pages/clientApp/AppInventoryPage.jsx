import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import {
  Boxes,
  Search,
  MapPin,
  ArrowDownLeft,
  ArrowUpRight,
  Edit2,
  X,
  Radio,
  Package,
  AlertTriangle,
  ShoppingBag,
} from 'lucide-react';

export default function AppInventoryPage() {
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [stockOp, setStockOp] = useState(null); // { mode: 'in' | 'out' | 'move', product }
  const [qty, setQty] = useState(1);
  const [epcs, setEpcs] = useState('');
  const [remarks, setRemarks] = useState('');
  const [floor, setFloor] = useState('');
  const [rackLocation, setRackLocation] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState('');
  const [scanError, setScanError] = useState('');
  const epcInputRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/inventory');
      setSummary(data.summary);
      setProducts(data.products || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openModal = (mode, product) => {
    setError('');
    setStockOp({ mode, product });
    setQty(1);
    setEpcs('');
    setRemarks('');
    setFloor(product.floor || '');
    setRackLocation(product.rackLocation || '');
    setScanMsg('');
    setScanError('');
  };

  const handleStockOutScan = async () => {
    if (!stockOp?.product) return;
    const epcList = [
      ...new Set(epcs.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)),
    ];
    if (epcList.length === 0) {
      setScanError('');
      setScanMsg('Scanner ready — point your RFID reader at the tag(s) to fill EPC(s).');
      epcInputRef.current?.focus();
      return;
    }
    setScanning(true);
    setScanError('');
    setScanMsg('');
    try {
      const { data } = await api.post('/inventory/stock-out/scan', {
        productId: stockOp.product._id,
        epcs: epcList,
      });
      setQty(data.count);
      setScanMsg(`Verified ${data.count} active tag(s) ready for Stock Out.`);
    } catch (err) {
      setScanError(err.response?.data?.message || 'RFID scan verification failed');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stockOp?.product) return;
    setSaving(true);
    setError('');
    setScanError('');
    try {
      const { mode, product } = stockOp;
      if (mode === 'in') {
        const count = Math.max(1, Number(qty) || 1);
        await api.post('/inventory/stock-in', {
          productId: product._id,
          quantity: count,
          remarks: remarks.trim(),
        });
        setStockOp(null);
        await loadData();
        await Swal.fire({
          icon: 'success',
          title: 'Stock In Successful!',
          text: `+${count} unit(s) added to ${product.productName}.`,
          confirmButtonColor: '#5A010E',
          timer: 2500,
        });
      } else if (mode === 'out') {
        const count = Math.max(1, Number(qty) || 1);
        const epcList = [
          ...new Set(epcs.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)),
        ];
        if (epcList.length === 0) {
          setScanError('Please scan or enter RFID EPC(s) to Stock Out.');
          setSaving(false);
          epcInputRef.current?.focus();
          return;
        }
        if (epcList.length !== count) {
          setScanError(`Scanned EPC count (${epcList.length}) must match Quantity (${count}).`);
          setSaving(false);
          return;
        }
        await api.post('/inventory/stock-out', {
          productId: product._id,
          quantity: count,
          epcs: epcList,
          remarks: remarks.trim(),
        });
        setStockOp(null);
        await loadData();
        await Swal.fire({
          icon: 'success',
          title: 'Stock Out Successful!',
          text: `-${count} unit(s) removed from ${product.productName}.`,
          confirmButtonColor: '#5A010E',
          timer: 2500,
        });
      } else if (mode === 'move') {
        await api.put(`/products/${product._id}`, {
          floor: floor.trim(),
          rackLocation: rackLocation.trim(),
        });
        setStockOp(null);
        await loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.productName || '').toLowerCase().includes(q) ||
      (p.SKU || '').toLowerCase().includes(q) ||
      (p.floor || '').toLowerCase().includes(q) ||
      (p.rackLocation || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">Inventory &amp; Stock Location</h2>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="card p-3.5 sm:p-4 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Available</span>
              <strong className="text-xl sm:text-2xl font-extrabold text-emerald-700">{summary.totalUnits}</strong>
            </div>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Boxes className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="card p-3.5 sm:p-4 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Products</span>
              <strong className="text-xl sm:text-2xl font-extrabold text-slate-900">{summary.totalProducts}</strong>
            </div>
            <div className="h-9 w-9 rounded-xl bg-[#FAF6F0] text-[#5A010E] flex items-center justify-center shrink-0">
              <Package className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="card p-3.5 sm:p-4 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Sold</span>
              <strong className="text-xl sm:text-2xl font-extrabold text-blue-700">{summary.soldTotal || 0}</strong>
            </div>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <ShoppingBag className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="card p-3.5 sm:p-4 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Low Stock</span>
              <strong className="text-xl sm:text-2xl font-extrabold text-rose-600">{summary.lowStockCount}</strong>
            </div>
            <div className="h-9 w-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>
      )}

      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search item, SKU, floor, or rack..."
          className="input-field pl-10 py-2.5 text-xs rounded-full bg-white"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card divide-y divide-slate-100 overflow-hidden">
        {filtered.map((p) => (
          <div key={p._id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF6F0]/40 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-[#FAF6F0] border border-[#E6DCD0] text-[#5A010E] flex items-center justify-center shrink-0">
                <Boxes className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 truncate">{p.productName}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                    (p.totalQuantity || 0) > 0
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {p.totalQuantity} in stock
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono truncate">
                  {p.SKU} • {[p.floor, p.rackLocation].filter(Boolean).join(' › ') || 'Location unassigned'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pl-13 sm:pl-0">
              <button
                type="button"
                onClick={() => openModal('in', p)}
                className="rounded-xl bg-[#FAF6F0] border border-[#E6DCD0] hover:border-[#5A010E]/30 px-3 py-1.5 text-[11px] font-semibold text-[#5A010E] inline-flex items-center gap-1"
              >
                <ArrowDownLeft className="h-3.5 w-3.5" /> Stock In
              </button>
              <button
                type="button"
                disabled={(p.totalQuantity || 0) <= 0}
                onClick={() => openModal('out', p)}
                className="rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 px-3 py-1.5 text-[11px] font-semibold text-amber-800 inline-flex items-center gap-1 disabled:opacity-45"
              >
                <ArrowUpRight className="h-3.5 w-3.5" /> Stock Out
              </button>
              <button
                type="button"
                onClick={() => openModal('move', p)}
                className="rounded-xl bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
              >
                <Edit2 className="h-3.5 w-3.5" /> Location
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-500">No inventory items found.</div>
        )}
      </div>

      {stockOp &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setStockOp(null)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                    stockOp.mode === 'in' ? 'bg-[#5A010E] text-[#F2E6D4]' : stockOp.mode === 'out' ? 'bg-amber-600 text-white' : 'bg-[#5A010E] text-[#F2E6D4]'
                  }`}>
                    {stockOp.mode === 'in' ? <ArrowDownLeft className="h-4 w-4" /> : stockOp.mode === 'out' ? <ArrowUpRight className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {stockOp.mode === 'in'
                        ? 'Stock In'
                        : stockOp.mode === 'out'
                        ? 'Stock Out'
                        : 'Update Storage Location'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {stockOp.product.productName} ({stockOp.product.SKU})
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setStockOp(null)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
                {stockOp.mode !== 'move' && (
                  <div className="grid grid-cols-2 rounded-xl bg-[#FAF6F0] p-1 border border-[#E6DCD0]">
                    <button
                      type="button"
                      onClick={() => {
                        setStockOp({ ...stockOp, mode: 'in' });
                        setScanMsg('');
                        setScanError('');
                      }}
                      className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        stockOp.mode === 'in'
                          ? 'bg-[#5A010E] text-[#F2E6D4] shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Stock In
                    </button>
                    <button
                      type="button"
                      disabled={(stockOp.product.totalQuantity || 0) <= 0}
                      onClick={() => {
                        setStockOp({ ...stockOp, mode: 'out' });
                        setScanMsg('');
                        setScanError('');
                      }}
                      className={`py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-45 ${
                        stockOp.mode === 'out'
                          ? 'bg-[#5A010E] text-[#F2E6D4] shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Stock Out
                    </button>
                  </div>
                )}
                {stockOp.mode !== 'move' && (
                  <div className="rounded-xl bg-[#FAF6F0]/70 border border-[#E6DCD0] px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-600">Current Available Stock</span>
                    <strong className="text-[#5A010E] font-bold">{stockOp.product.totalQuantity} units</strong>
                  </div>
                )}

                {stockOp.mode === 'in' && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Quantity to Add *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        autoFocus
                        className="input-field mt-1 text-xs"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        New unique RFID EPC tags will be automatically generated and assigned.
                      </p>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Remarks (Optional)</label>
                      <input
                        placeholder="e.g., New vendor batch, restock..."
                        className="input-field mt-1 text-xs"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </>
                )}

                {stockOp.mode === 'out' && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Quantity to Remove *</label>
                      <input
                        type="number"
                        min="1"
                        max={Math.max(1, stockOp.product.totalQuantity || 1)}
                        required
                        className="input-field mt-1 text-xs"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                      />
                    </div>
                    <div className="rounded-2xl border-2 border-dashed border-[#5A010E]/30 bg-[#FAF6F0]/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#5A010E]">Scan / Enter RFID EPC(s) *</label>
                        <span className="text-[11px] font-semibold text-slate-500">
                          Scanned:{' '}
                          <span className="text-[#5A010E]">
                            {new Set(epcs.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)).size} / {Number(qty) || 0}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          ref={epcInputRef}
                          required
                          placeholder="Tap Scan or enter EPC(s)..."
                          className="input-field bg-white font-mono uppercase text-xs flex-1"
                          value={epcs}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEpcs(val);
                            setScanMsg('');
                            setScanError('');
                            const cnt = new Set(val.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)).size;
                            if (cnt > 0) setQty(cnt);
                          }}
                        />
                        <button
                          type="button"
                          disabled={scanning}
                          onClick={handleStockOutScan}
                          className="btn-primary px-3 py-2 text-xs inline-flex items-center gap-1 shrink-0"
                        >
                          <Radio className="h-3.5 w-3.5" /> {scanning ? '...' : 'Scan'}
                        </button>
                      </div>
                      {scanMsg && (
                        <p className="text-[11px] font-medium text-emerald-700">{scanMsg}</p>
                      )}
                      {scanError && (
                        <p className="text-[11px] font-medium text-rose-600">{scanError}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Remarks (Optional)</label>
                      <input
                        placeholder="e.g., Damaged, transfer, sample..."
                        className="input-field mt-1 text-xs"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </>
                )}

                {stockOp.mode === 'move' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Floor</label>
                      <input
                        placeholder="e.g., Floor 1"
                        className="input-field mt-1 text-xs"
                        value={floor}
                        onChange={(e) => setFloor(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Almera / Rack</label>
                      <input
                        placeholder="e.g., Almera 1 - Rack 2"
                        className="input-field mt-1 text-xs"
                        value={rackLocation}
                        onChange={(e) => setRackLocation(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setStockOp(null)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2 px-4 text-xs">
                    {saving ? 'Saving...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
