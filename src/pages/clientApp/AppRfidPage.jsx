import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import {
  Tags,
  Search,
  Plus,
  Radio,
  X,
  CheckCircle2,
  Package,
} from 'lucide-react';

export default function AppRfidPage() {
  const [tags, setTags] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showAssign, setShowAssign] = useState(false);
  const [assignForm, setAssignForm] = useState({ EPC: '', productId: '', tagType: 'Passive UHF' });
  const [saving, setSaving] = useState(false);
  const [selectedTag, setSelectedTag] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [scannerReadyMsg, setScannerReadyMsg] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(50);
  const searchInputRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [tRes, pRes] = await Promise.all([
        api.get('/rfid-tags'),
        api.get('/products', { params: { status: 'active' } }),
      ]);
      setTags(tRes.data.tags || []);
      setProducts(pRes.data.products || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load RFID tags');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignForm.EPC.trim() || !assignForm.productId) {
      setError('EPC and Product are required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/rfid-tags/assign', {
        EPC: assignForm.EPC.trim().toUpperCase(),
        productId: assignForm.productId,
        tagType: assignForm.tagType,
      });
      setShowAssign(false);
      setAssignForm({ EPC: '', productId: '', tagType: 'Passive UHF' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign RFID tag');
    } finally {
      setSaving(false);
    }
  };

  const handleLookupScan = async () => {
    const clean = search.trim().toUpperCase();
    if (!clean) {
      setError('');
      setScannerReadyMsg('Scanner ready — point your RFID reader at the tag to scan EPC.');
      searchInputRef.current?.focus();
      return;
    }
    setLookingUp(true);
    setError('');
    setScannerReadyMsg('');
    try {
      const { data } = await api.get('/rfid-tags/lookup', { params: { epc: clean } });
      if (data?.tag) setSelectedTag(data.tag);
    } catch (err) {
      setError(err.response?.data?.message || `Tag "${clean}" not found`);
    } finally {
      setLookingUp(false);
    }
  };

  const handleStatusChange = async (tagId, newStatus) => {
    setError('');
    try {
      await api.patch(`/rfid-tags/${tagId}/status`, { status: newStatus });
      setSelectedTag(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update tag status');
    }
  };

  const filtered = tags.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (t.EPC || '').toLowerCase().includes(q) ||
      (t.productId?.productName || '').toLowerCase().includes(q) ||
      (t.productId?.SKU || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">RFID Tags ({filtered.length})</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setShowAssign(true);
          }}
          className="btn-primary py-2 px-3.5 text-xs"
        >
          <Plus className="h-4 w-4" /> Assign Tag
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="card p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search or scan EPC, product name, SKU..."
              className="input-field pl-9 py-2 text-xs"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setScannerReadyMsg('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim()) {
                  e.preventDefault();
                  handleLookupScan();
                }
              }}
            />
          </div>
          <button
            type="button"
            disabled={lookingUp}
            onClick={handleLookupScan}
            className="btn-primary px-3 py-2 text-xs inline-flex items-center gap-1 shrink-0"
          >
            <Radio className="h-3.5 w-3.5" /> {lookingUp ? 'Scanning...' : 'Scan EPC'}
          </button>
        </div>
        {scannerReadyMsg && (
          <p className="text-[11px] font-medium text-[#5A010E]">{scannerReadyMsg}</p>
        )}
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: `All (${tags.length})` },
            { id: 'active', label: 'Active' },
            { id: 'sold', label: 'Sold' },
            { id: 'retired', label: 'Inactive' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                  : 'bg-[#FAF6F0]/60 text-slate-600 border-[#E6DCD0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.slice(0, visibleLimit).map((t) => (
          <button
            key={t._id}
            type="button"
            onClick={() => setSelectedTag(t)}
            className="card p-3.5 w-full text-left flex items-center justify-between gap-3 hover:border-[#5A010E]/30 transition-colors"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Tags className="h-3.5 w-3.5 text-[#5A010E] shrink-0" />
                <span className="font-mono text-xs font-bold text-slate-900 truncate">{t.EPC}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Package className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {t.productId?.productName
                    ? `${t.productId.productName} (${t.productId.SKU})`
                    : 'Unassigned'}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0 space-y-1">
              <StatusBadge status={t.status || 'active'} />
              <span className="block text-[10px] text-slate-400">{t.tagType || 'Passive UHF'}</span>
            </div>
          </button>
        ))}
        {filtered.length > visibleLimit && (
          <button
            type="button"
            onClick={() => setVisibleLimit((n) => n + 50)}
            className="btn-secondary w-full py-2.5 text-xs justify-center"
          >
            Show More ({filtered.length - visibleLimit} remaining)
          </button>
        )}
        {filtered.length === 0 && (
          <div className="card p-8 text-center text-xs text-slate-500">No RFID tags found.</div>
        )}
      </div>

      {/* Assign Tag Modal */}
      {showAssign &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setShowAssign(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-[#5A010E]" />
                  <h3 className="text-sm font-bold text-slate-900">Assign RFID Tag</h3>
                </div>
                <button type="button" onClick={() => setShowAssign(false)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAssignSubmit} className="p-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700">RFID EPC Identifier *</label>
                  <input
                    required
                    autoFocus
                    placeholder="Scan or paste EPC..."
                    className="input-field mt-1 font-mono uppercase text-xs"
                    value={assignForm.EPC}
                    onChange={(e) => setAssignForm({ ...assignForm, EPC: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Assign to Product *</label>
                  <select
                    required
                    className="input-field mt-1 text-xs"
                    value={assignForm.productId}
                    onChange={(e) => setAssignForm({ ...assignForm, productId: e.target.value })}
                  >
                    <option value="">Select product...</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.productName} ({p.SKU})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Tag Type</label>
                  <select
                    className="input-field mt-1 text-xs"
                    value={assignForm.tagType}
                    onChange={(e) => setAssignForm({ ...assignForm, tagType: e.target.value })}
                  >
                    <option value="Passive UHF">Passive UHF</option>
                    <option value="HF">HF / NFC</option>
                    <option value="LF">LF</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setShowAssign(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2 px-4 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {saving ? 'Assigning...' : 'Assign Tag'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Tag Detail Modal */}
      {selectedTag &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setSelectedTag(null)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">RFID Tag Details</h3>
                <button type="button" onClick={() => setSelectedTag(null)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div className="rounded-xl bg-[#FAF6F0]/70 p-3">
                  <span className="text-[10px] text-slate-400 uppercase block">EPC Identifier</span>
                  <strong className="font-mono text-slate-900 break-all">{selectedTag.EPC}</strong>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#FAF6F0]/70 p-3">
                    <span className="text-[10px] text-slate-400 uppercase block">Status</span>
                    <StatusBadge status={selectedTag.status || 'active'} />
                  </div>
                  <div className="rounded-xl bg-[#FAF6F0]/70 p-3">
                    <span className="text-[10px] text-slate-400 uppercase block">Tag Type</span>
                    <strong>{selectedTag.tagType || 'Passive UHF'}</strong>
                  </div>
                </div>
                <div className="rounded-xl bg-[#FAF6F0]/70 p-3">
                  <span className="text-[10px] text-slate-400 uppercase block">Assigned Product</span>
                  <strong>
                    {selectedTag.productId?.productName
                      ? `${selectedTag.productId.productName} (${selectedTag.productId.SKU})`
                      : 'Unassigned'}
                  </strong>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {selectedTag.status !== 'active' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(selectedTag._id, 'active')}
                      className="btn-secondary py-1.5 px-3 text-xs flex-1 justify-center"
                    >
                      Mark Active
                    </button>
                  )}
                  {selectedTag.status !== 'retired' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(selectedTag._id, 'retired')}
                      className="btn-secondary py-1.5 px-3 text-xs flex-1 justify-center text-rose-600"
                    >
                      Mark Inactive
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
