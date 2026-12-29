import React, { useEffect, useState } from 'react';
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
  };

  const handleStockOutScan = async () => {
    if (!stockOp?.product) return;
    const epcList = [
      ...new Set(epcs.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)),
    ];
    if (epcList.length === 0) {
      setScanMsg('Enter or scan EPC(s) first, then tap Scan.');
      return;
    }
    setScanning(true);
    setError('');
    setScanMsg('');
    try {
      const { data } = await api.post('/inventory/stock-out/scan', {
        productId: stockOp.product._id,
        epcs: epcList,
      });
      setScanMsg(`Verified ${data.count} active tag(s) ready for Stock Out.`);
    } catch (err) {
      setError(err.response?.data?.message || 'RFID scan verification failed');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stockOp?.product) return;
    setSaving(true);
    setError('');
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
          title: 'Stock Added!',
          text: `+${count} unit(s) added to ${product.productName}.`,
          confirmButtonColor: '#5A010E',
          timer: 2200,
        });
      } else if (mode === 'out') {
        const epcList = [
          ...new Set(epcs.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)),
        ];
        if (epcList.length === 0) {
          setError('Please scan or enter RFID EPC(s) to Stock Out.');
          setSaving(false);
          return;
        }
        await api.post('/inventory/stock-out', {
          productId: product._id,
          quantity: epcList.length,
          epcs: epcList,
          remarks: remarks.trim(),
        });
        setStockOp(null);
        await loadData();
        await Swal.fire({
          icon: 'success',
          title: 'Stock Out Complete!',
          text: `-${epcList.length} unit(s) removed from ${product.productName}.`,
          confirmButtonColor: '#5A010E',
          timer: 2200,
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
        <p className="text-xs text-slate-500">Track stock counts &amp; physical storage placement</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="card p-3.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Available Units</span>
            <strong className="text-xl font-extrabold text-emerald-700">{summary.totalUnits}</strong>
          </div>
          <div className="card p-3.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Active Products</span>
            <strong className="text-xl font-extrabold text-slate-900">{summary.totalProducts}</strong>
          </div>
          <div className="card p-3.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Sold Units</span>
            <strong className="text-xl font-extrabold text-blue-700">{summary.soldTotal || 0}</strong>
          </div>
          <div className="card p-3.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Low Stock</span>
            <strong className="text-xl font-extrabold text-rose-600">{summary.lowStockCount}</strong>
          </div>
        </div>
      )}

      <div className="card p-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search product, SKU, floor, or rack..."
            className="input-field pl-9 py-2 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((p) => (
          <div key={p._id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Boxes className="h-4 w-4 text-[#5A010E] shrink-0" />
                <p className="text-sm font-bold text-slate-900 truncate">{p.productName}</p>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">{p.SKU}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-emerald-700">
                  Stock: {p.totalQuantity} units
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF6F0] border border-[#E6DCD0] px-2 py-0.5 font-semibold text-slate-700">
                  <MapPin className="h-3 w-3 text-[#5A010E]" />
                  {[p.floor, p.rackLocation].filter(Boolean).join(' • ') || 'Location unassigned'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openModal('in', p)}
                className="btn-secondary py-1.5 px-2.5 text-[11px] inline-flex items-center gap-1"
              >
                <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-700" /> Stock In
              </button>
              <button
                type="button"
                disabled={(p.totalQuantity || 0) <= 0}
                onClick={() => openModal('out', p)}
                className="btn-secondary py-1.5 px-2.5 text-[11px] inline-flex items-center gap-1 disabled:opacity-45"
              >
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-700" /> Stock Out
              </button>
              <button
                type="button"
                onClick={() => openModal('move', p)}
                className="btn-secondary py-1.5 px-2.5 text-[11px] inline-flex items-center gap-1"
              >
                <Edit2 className="h-3.5 w-3.5 text-[#5A010E]" /> Location
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="card p-8 text-center text-xs text-slate-500">No inventory items found.</div>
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
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {stockOp.mode === 'in'
                      ? 'Stock In'
                      : stockOp.mode === 'out'
                      ? 'Stock Out (RFID)'
                      : 'Update Storage Location'}
                  </h3>
                  <p className="text-[11px] text-slate-500">{stockOp.product.productName}</p>
                </div>
                <button type="button" onClick={() => setStockOp(null)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
                {stockOp.mode === 'in' && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Quantity to Add *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        className="input-field mt-1 text-xs"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Remarks (Optional)</label>
                      <input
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
                      <label className="text-xs font-semibold text-slate-700">Scan / Enter RFID EPC(s) *</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          required
                          placeholder="Scan EPC(s) separated by comma..."
                          className="input-field font-mono uppercase text-xs flex-1"
                          value={epcs}
                          onChange={(e) => {
                            setEpcs(e.target.value);
                            setScanMsg('');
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
                        <p className="text-[11px] font-medium text-emerald-700 mt-1">{scanMsg}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Remarks (Optional)</label>
                      <input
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
