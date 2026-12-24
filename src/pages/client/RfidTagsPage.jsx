import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal } from '../../components/Common';
import { Sparkles, Link2, RefreshCw, History } from 'lucide-react';

export default function RfidTagsPage() {
  const [tags, setTags] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assignForm, setAssignForm] = useState({ productId: '', EPC: '', tagType: 'Passive UHF' });
  const [genCount, setGenCount] = useState(5);
  const [replaceModal, setReplaceModal] = useState(null);
  const [replaceForm, setReplaceForm] = useState({ newEPC: '', reason: '' });
  const [historyModal, setHistoryModal] = useState(null);
  const [detailTag, setDetailTag] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, pRes] = await Promise.all([api.get('/rfid-tags'), api.get('/products')]);
      setTags(tRes.data.tags);
      setProducts(pRes.data.products);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load RFID tags');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async () => {
    setError('');
    try {
      await api.post('/rfid-tags/generate', { count: genCount, tagType: assignForm.tagType });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate tags');
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/rfid-tags/assign', assignForm);
      setAssignForm({ ...assignForm, EPC: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign tag');
    }
  };

  const handleReplace = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.patch(`/rfid-tags/${replaceModal._id}/replace`, replaceForm);
      setReplaceModal(null);
      setReplaceForm({ newEPC: '', reason: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to replace tag');
    }
  };

  const viewHistory = async (tagId) => {
    try {
      const { data } = await api.get(`/rfid-tags/${tagId}/history`);
      setHistoryModal(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch tag history');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">RFID Tag Management</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Generate EPCs */}
        <div className="card p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Generate Unique EPC Identifiers</h2>
          <p className="text-xs text-slate-500">Create GS1-compatible 96-bit UHF Gen2 hex EPCs ready for assignment or encoding</p>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-3 pt-1">
            <div>
              <label className="text-xs font-medium text-slate-700 block">Quantity</label>
              <input
                type="number"
                min={1}
                max={100}
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
                className="input-field mt-1 w-full sm:w-24"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block">Tag Type</label>
              <select
                value={assignForm.tagType}
                onChange={(e) => setAssignForm({ ...assignForm, tagType: e.target.value })}
                className="input-field mt-1 w-full"
              >
                <option>Passive UHF</option>
                <option>HF</option>
                <option>LF</option>
                <option>Active</option>
                <option>Semi-passive</option>
              </select>
            </div>
            <button onClick={handleGenerate} className="btn-primary col-span-2 w-full sm:w-auto justify-center">
              <Sparkles className="h-4 w-4" /> Generate Tags
            </button>
          </div>
        </div>

        {/* Assign Tag */}
        <div className="card p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Assign RFID Tag to Product</h2>
          <form onSubmit={handleAssign} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-700 block">Product *</label>
              <select
                required
                className="input-field mt-1 w-full"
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
              <label className="text-xs font-medium text-slate-700 block">EPC Hex *</label>
              <input
                required
                placeholder="E280..."
                className="input-field mt-1 w-full font-mono uppercase"
                value={assignForm.EPC}
                onChange={(e) => setAssignForm({ ...assignForm, EPC: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary w-full sm:w-auto justify-center">
              <Link2 className="h-4 w-4" /> Assign Tag
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Tags Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {tags.map((t) => (
          <div
            key={t._id}
            onClick={() => setDetailTag(t)}
            className="card p-4 space-y-3 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] uppercase text-slate-400 block">EPC Identifier</span>
                <p className="font-mono text-xs font-semibold text-slate-900 break-all">{t.EPC}</p>
              </div>
              <StatusBadge status={t.status} />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Type</span>
                <span className="font-medium text-slate-800">{t.tagType}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Assigned At</span>
                <span className="text-slate-600">{t.assignedAt ? new Date(t.assignedAt).toLocaleDateString() : '—'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] uppercase text-slate-400 block">Assigned Product</span>
                {t.productId ? (
                  <span className="font-medium text-slate-800">
                    {t.productId.productName} <span className="text-slate-400 font-mono">({t.productId.SKU})</span>
                  </span>
                ) : (
                  <span className="text-slate-400">Unassigned</span>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
              {t.status === 'active' && (
                <button
                  onClick={() => setReplaceModal(t)}
                  className="btn-secondary py-1 px-2.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Replace
                </button>
              )}
              <button onClick={() => viewHistory(t._id)} className="btn-secondary py-1 px-2.5 text-xs">
                <History className="h-3.5 w-3.5" /> History
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Tags Table */}
      <div className="hidden md:block card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">EPC Identifier</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Assigned Product</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assigned At</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tags.map((t) => (
              <tr
                key={t._id}
                onClick={() => setDetailTag(t)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{t.EPC}</td>
                <td className="px-4 py-3 text-slate-600">{t.tagType}</td>
                <td className="px-4 py-3">
                  {t.productId ? (
                    <div>
                      <p className="font-medium text-slate-900">{t.productId.productName}</p>
                      <p className="text-xs text-slate-500">{t.productId.SKU}</p>
                    </div>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {t.assignedAt ? new Date(t.assignedAt).toLocaleString() : '—'}
                </td>
                <td className="px-4 py-3 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                  {t.status === 'active' && (
                    <button
                      onClick={() => setReplaceModal(t)}
                      className="btn-secondary py-1 px-2.5 text-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Replace
                    </button>
                  )}
                  <button onClick={() => viewHistory(t._id)} className="btn-secondary py-1 px-2.5 text-xs">
                    <History className="h-3.5 w-3.5" /> History
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Replace Tag Modal */}
      {replaceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Replace RFID Tag</h2>
            <p className="text-xs text-slate-500 mb-4 font-mono">Old EPC: {replaceModal.EPC}</p>
            <form onSubmit={handleReplace} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">New EPC (leave blank to auto-generate)</label>
                <input
                  className="input-field mt-1 font-mono uppercase"
                  value={replaceForm.newEPC}
                  onChange={(e) => setReplaceForm({ ...replaceForm, newEPC: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Replacement Reason *</label>
                <input
                  required
                  placeholder="Damaged label, unreadable chip..."
                  className="input-field mt-1"
                  value={replaceForm.reason}
                  onChange={(e) => setReplaceForm({ ...replaceForm, reason: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setReplaceModal(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Confirm Replacement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Tag History</h2>
            <p className="text-xs font-mono text-slate-500 mb-4">{historyModal.EPC}</p>
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {historyModal.history.map((h, i) => (
                <div key={i} className="py-2.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>{h.action}</span>
                    <span className="text-slate-400">{new Date(h.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{h.notes}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-4">
              <button onClick={() => setHistoryModal(null)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <DetailModal
        open={Boolean(detailTag)}
        title="RFID Tag Details"
        subtitle={detailTag?.EPC}
        onClose={() => setDetailTag(null)}
        fields={
          detailTag
            ? [
                { label: 'EPC Identifier', value: detailTag.EPC, mono: true, fullWidth: true },
                { label: 'Tag Type', value: detailTag.tagType },
                { label: 'Status', value: detailTag.status },
                {
                  label: 'Assigned Product',
                  value: detailTag.productId
                    ? `${detailTag.productId.productName} (${detailTag.productId.SKU})`
                    : 'Unassigned',
                },
                {
                  label: 'Assigned At',
                  value: detailTag.assignedAt ? new Date(detailTag.assignedAt).toLocaleString() : '—',
                },
              ]
            : []
        }
      />
    </div>
  );
}
