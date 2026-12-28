import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { RefreshCw, History, Search, Trash2, AlertTriangle, MoreVertical, Copy, Check } from 'lucide-react';

export default function RfidTagsPage() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replaceModal, setReplaceModal] = useState(null);
  const [replaceForm, setReplaceForm] = useState({ newEPC: '', reason: '' });
  const [historyModal, setHistoryModal] = useState(null);
  const [detailTag, setDetailTag] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [copiedEpc, setCopiedEpc] = useState('');
  const [search, setSearch] = useState('');

  const handleCopyEpc = async (epc) => {
    try {
      await navigator.clipboard.writeText(epc);
    } catch {
      const el = document.createElement('textarea');
      el.value = epc;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedEpc(epc);
    setTimeout(() => setCopiedEpc((prev) => (prev === epc ? '' : prev)), 1500);
  };
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const loadData = async () => {
    setLoading(true);
    try {
      const tRes = await api.get('/rfid-tags');
      setTags(tRes.data.tags);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load RFID tags');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const generateEpcHex = () => {
    const bytes = new Uint8Array(10);
    window.crypto.getRandomValues(bytes);
    return 'E280' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const openReplaceModal = (tag) => {
    setReplaceModal(tag);
    setReplaceForm({ newEPC: generateEpcHex(), reason: '' });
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

  const handleMarkStatus = async (tag, status) => {
    setError('');
    try {
      await api.patch(`/rfid-tags/${tag._id}/status`, { status });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update tag status');
    }
  };

  const handleDeleteTag = async (tag) => {
    const ok = await confirmAction({
      title: 'Delete RFID Tag?',
      text: `Delete RFID tag ${tag.EPC}?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    setError('');
    try {
      await api.delete(`/rfid-tags/${tag._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete tag');
    }
  };

  const filteredTags = tags.filter((t) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (t.EPC || '').toLowerCase().includes(q) ||
      (t.productId?.productName || '').toLowerCase().includes(q) ||
      (t.productId?.SKU || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredTags.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedTags = filteredTags.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">RFID Tags</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Search & Status Filter */}
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by EPC, product name, or SKU..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="all">All Statuses ({tags.length})</option>
          <option value="available">Available</option>
          <option value="active">Active</option>
          <option value="retired">Sold / Retired</option>
          <option value="damaged">Damaged</option>
          <option value="missing">Missing</option>
          <option value="replaced">Replaced</option>
        </select>
      </div>

      {/* Mobile Tags Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {paginatedTags.map((t) => (
          <div
            key={t._id}
            onClick={() => setDetailTag(t)}
            className="card p-4 space-y-3 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] uppercase text-slate-400 block">EPC Identifier</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="font-mono text-xs font-semibold text-slate-900 break-all">{t.EPC}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyEpc(t.EPC);
                    }}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#5A010E] shrink-0"
                    title="Copy EPC"
                  >
                    {copiedEpc === t.EPC ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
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

            <div className="pt-2 border-t border-slate-100 flex justify-end relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenActionId((prev) => (prev === t._id ? null : t._id))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                title="Actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {openActionId === t._id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                  <div className="absolute right-0 bottom-10 z-20 w-40 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                    {t.status === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            openReplaceModal(t);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleMarkStatus(t, 'damaged');
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" /> Mark Damaged
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        viewHistory(t._id);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <History className="h-3.5 w-3.5" /> History
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        handleDeleteTag(t);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Tags Table */}
      <div className="hidden md:block card overflow-visible">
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
            {paginatedTags.map((t, idx) => (
              <tr
                key={t._id}
                onClick={() => setDetailTag(t)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                  <div className="inline-flex items-center gap-2">
                    <span>{t.EPC}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyEpc(t.EPC);
                      }}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#5A010E] transition-colors"
                      title="Copy EPC"
                    >
                      {copiedEpc === t.EPC ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </td>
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
                <td className="px-4 py-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setOpenActionId((prev) => (prev === t._id ? null : t._id))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                    title="Actions"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {openActionId === t._id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                      <div
                        className={`absolute right-4 z-20 w-40 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left ${
                          idx >= paginatedTags.length - 2 && paginatedTags.length > 2 ? 'bottom-11' : 'top-11'
                        }`}
                      >
                        {t.status === 'active' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenActionId(null);
                                openReplaceModal(t);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Replace
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenActionId(null);
                                handleMarkStatus(t, 'damaged');
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" /> Mark Damaged
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            viewHistory(t._id);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <History className="h-3.5 w-3.5" /> History
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleDeleteTag(t);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredTags.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {/* Replace Tag Modal */}
      {replaceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Replace RFID Tag</h2>
            <p className="text-xs text-slate-500 mb-4 font-mono">Old EPC: {replaceModal.EPC}</p>
            <form onSubmit={handleReplace} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">New EPC (Auto-Generated)</label>
                <input
                  readOnly
                  className="input-field mt-1 font-mono uppercase bg-slate-100 text-slate-600 cursor-not-allowed"
                  value={replaceForm.newEPC}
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
