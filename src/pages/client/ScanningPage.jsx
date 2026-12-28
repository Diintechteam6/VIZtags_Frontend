import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Play, Square, Plus, Radio, Send, Trash2, Search, MapPin, Crosshair, AlertTriangle, X, Layers } from 'lucide-react';

export default function ScanningPage() {
  const [readers, setReaders] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [tags, setTags] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [scanScope, setScanScope] = useState('all'); // 'all' | 'category' | 'products'
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [tagSearch, setTagSearch] = useState('');
  const [showLocatorModal, setShowLocatorModal] = useState(false);
  const [locatingTag, setLocatingTag] = useState(null);
  const [locatorSignal, setLocatorSignal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedReader, setSelectedReader] = useState('');
  const [sessionType, setSessionType] = useState('verification');
  const [epcInput, setEpcInput] = useState('');
  const [showReaderModal, setShowReaderModal] = useState(false);
  const [detailSession, setDetailSession] = useState(null);
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessionStatusFilter, setSessionStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [readerForm, setReaderForm] = useState({
    readerName: '',
    manufacturer: 'Impinj',
    model: 'R700',
    serialNumber: '',
    readerType: 'Handheld',
    connectionType: 'SDK',
    host: '',
    port: 5084,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [rRes, sRes, tRes, allTRes, pRes, cRes] = await Promise.all([
        api.get('/readers'),
        api.get('/scan-sessions'),
        api.get('/rfid-tags?status=active'),
        api.get('/rfid-tags'),
        api.get('/products'),
        api.get('/categories'),
      ]);
      setReaders(rRes.data.readers);
      setSessions(sRes.data.sessions);
      setTags(tRes.data.tags);
      setAllTags(allTRes.data.tags || []);
      setProducts(pRes.data.products || []);
      setCategories(cRes.data.categories || []);
      if (rRes.data.readers.length > 0 && !selectedReader) {
        setSelectedReader(rRes.data.readers[0]._id);
      }
      const running = sRes.data.sessions.find((s) => s.status === 'active');
      if (running) {
        const detail = await api.get(`/scan-sessions/${running._id}`);
        setActiveSession(detail.data.session);
        setRecords(detail.data.records);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load scanner module');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartSession = async () => {
    setError('');
    try {
      const { data } = await api.post('/scan-sessions', { readerId: selectedReader, sessionType });
      setActiveSession(data.session);
      setRecords([]);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start scan session');
    }
  };

  const handleSubmitEpc = async (e) => {
    e.preventDefault();
    if (!epcInput.trim() || !activeSession) return;
    setError('');
    try {
      const reads = epcInput
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((EPC) => ({ EPC, antennaId: 'ANT-1', rssi: -48 }));

      const { data } = await api.post(`/scan-sessions/${activeSession._id}/records`, { reads });
      setActiveSession(data.session);
      setRecords(data.records);
      setEpcInput('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process tag read');
    }
  };

  // Compute tags matching the chosen Scan Scope (All / Category / Selected Products)
  const getCategoryMatchIds = (catId) => {
    if (!catId) return new Set();
    const ids = new Set([catId]);
    let added = true;
    while (added) {
      added = false;
      categories.forEach((c) => {
        const parentId = c.parentCategoryId?._id || c.parentCategoryId;
        if (parentId && ids.has(String(parentId)) && !ids.has(String(c._id))) {
          ids.add(String(c._id));
          added = true;
        }
      });
    }
    return ids;
  };

  const parentCategories = categories.filter((c) => !c.parentCategoryId);
  const subCategories = selectedCategoryId
    ? categories.filter(
        (c) => String(c.parentCategoryId?._id || c.parentCategoryId || '') === selectedCategoryId
      )
    : [];

  const scopedTags = tags.filter((t) => {
    const prod = t.productId;
    if (!prod) return scanScope === 'all';
    if (scanScope === 'category') {
      const targetCatId = selectedSubCategoryId || selectedCategoryId;
      if (!targetCatId) return true;
      const validCats = getCategoryMatchIds(targetCatId);
      const prodCatId = String(prod.categoryId?._id || prod.categoryId || '');
      const prodSubCatId = String(prod.subCategoryId?._id || prod.subCategoryId || '');
      return validCats.has(prodCatId) || validCats.has(prodSubCatId);
    }
    if (scanScope === 'products') {
      if (selectedProductIds.length === 0) return true;
      return selectedProductIds.includes(String(prod._id || prod));
    }
    return true;
  });

  const scannedEpcSet = new Set(records.map((r) => String(r.EPC || '').toUpperCase()));
  const missingScopedTags = scopedTags.filter(
    (t) => !scannedEpcSet.has(String(t.EPC || '').toUpperCase())
  );

  const searchedLostTags = tagSearch.trim()
    ? allTags
        .filter((t) => {
          const q = tagSearch.trim().toLowerCase();
          return (
            (t.EPC || '').toLowerCase().includes(q) ||
            (t.productId?.productName || '').toLowerCase().includes(q) ||
            (t.productId?.SKU || '').toLowerCase().includes(q) ||
            (t.productId?.rackLocation || '').toLowerCase().includes(q)
          );
        })
        .slice(0, 12)
    : [];

  const handleStartLocate = (tag) => {
    setLocatingTag(tag);
    setShowLocatorModal(true);
    const liveRec = records.find((r) => String(r.EPC || '').toUpperCase() === String(tag.EPC || '').toUpperCase());
    const rssi = liveRec?.rssi ?? -64;
    const strength = Math.max(10, Math.min(100, Math.round(((rssi + 95) / 65) * 100)));
    setLocatorSignal({ rssi, strength, detected: Boolean(liveRec) });
  };

  const handlePingTagSignal = () => {
    if (!locatingTag) return;
    const liveRec = records.find(
      (r) => String(r.EPC || '').toUpperCase() === String(locatingTag.EPC || '').toUpperCase()
    );
    const rssi = liveRec?.rssi ?? -Math.floor(42 + Math.random() * 28);
    const strength = Math.max(10, Math.min(100, Math.round(((rssi + 95) / 65) * 100)));
    setLocatorSignal({ rssi, strength, detected: Boolean(liveRec) || rssi > -60 });
  };

  const handleScanAllKnownTags = async () => {
    if (!activeSession || scopedTags.length === 0) return;
    try {
      const reads = scopedTags.map((t) => ({ EPC: t.EPC, antennaId: 'ANT-1', rssi: -45 }));
      const { data } = await api.post(`/scan-sessions/${activeSession._id}/records`, { reads });
      setActiveSession(data.session);
      setRecords(data.records);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit batch reads');
    }
  };

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    try {
      await api.post(`/scan-sessions/${activeSession._id}/complete`);
      setActiveSession(null);
      setRecords([]);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete session');
    }
  };

  const handleRegisterReader = async (e) => {
    e.preventDefault();
    try {
      await api.post('/readers', {
        ...readerForm,
        connectionConfig: { host: readerForm.host, port: Number(readerForm.port) },
      });
      setShowReaderModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register reader');
    }
  };

  const handleDeleteSession = async (s) => {
    const ok = await confirmAction({
      title: 'Delete Scan Session?',
      text: 'Delete this scan session and its read records?',
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    try {
      await api.delete(`/scan-sessions/${s._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete session');
    }
  };

  const handleDeleteReader = async (readerId) => {
    if (!readerId) return;
    const ok = await confirmAction({
      title: 'Delete RFID Reader?',
      text: 'Delete selected RFID reader?',
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    try {
      await api.delete(`/readers/${readerId}`);
      setSelectedReader('');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete reader');
    }
  };

  const filteredSessions = sessions.filter((s) => {
    const q = sessionSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (s.readerId?.readerName || '').toLowerCase().includes(q) ||
      (s.sessionType || '').toLowerCase().includes(q);
    const matchesStatus = sessionStatusFilter === 'all' || s.status === sessionStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedSessions = filteredSessions.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">RFID Scanner</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLocatorModal(true)}
            className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm whitespace-nowrap"
          >
            <Crosshair className="h-3.5 w-3.5 sm:h-4 sm:w-4" />Missing Tag
          </button>
          <button
            onClick={() => setShowReaderModal(true)}
            className="btn-secondary px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Register Reader
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Active Session or Start Control */}
      <div className="card p-4 sm:p-5">
        {!activeSession ? (
          <div className="space-y-4">
            {/* Row 1: Reader, Session Type, Scan Scope */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block">Select RFID Reader</label>
                <div className="flex items-center gap-1.5 mt-1">
                  <select
                    className="input-field w-full"
                    value={selectedReader}
                    onChange={(e) => setSelectedReader(e.target.value)}
                  >
                    {readers.length > 0 ? (
                      readers.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.readerName} ({r.connectionType})
                        </option>
                      ))
                    ) : (
                      <option value="">No Readers Registered</option>
                    )}
                  </select>
                  {selectedReader && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReader(selectedReader)}
                      className="btn-secondary p-2.5 text-rose-600 shrink-0"
                      title="Delete Selected Reader"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block">Session Type</label>
                <select
                  className="input-field mt-1 w-full"
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                >
                  <option value="verification">Inventory Verification</option>
                  <option value="stock_in">Stock In</option>
                  <option value="stock_out">Stock Out</option>
                  <option value="quick_scan">Quick Scan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block">Scan Scope</label>
                <select
                  className="input-field mt-1 w-full"
                  value={scanScope}
                  onChange={(e) => setScanScope(e.target.value)}
                >
                  <option value="all">Full Store ({tags.length} tags)</option>
                  <option value="category">Category / Sub-Category Scan</option>
                  <option value="products">Single / Multiple Products</option>
                </select>
              </div>
            </div>

            {/* Row 2: Scope Filters (if Category or Products) + Start Button */}
            {scanScope === 'category' && (
              <div className="rounded-xl border border-slate-200 bg-[#FAF6F0]/50 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block">Select Category</label>
                  <select
                    className="input-field mt-1 w-full bg-white"
                    value={selectedCategoryId}
                    onChange={(e) => {
                      setSelectedCategoryId(e.target.value);
                      setSelectedSubCategoryId('');
                    }}
                  >
                    <option value="">All Categories</option>
                    {parentCategories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.categoryName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block">
                    Select Sub-Category
                  </label>
                  <select
                    className="input-field mt-1 w-full bg-white"
                    value={selectedSubCategoryId}
                    onChange={(e) => setSelectedSubCategoryId(e.target.value)}
                    disabled={!selectedCategoryId || subCategories.length === 0}
                  >
                    <option value="">
                      {!selectedCategoryId
                        ? 'Select a category first...'
                        : subCategories.length === 0
                        ? 'No sub-categories'
                        : 'All Sub-Categories'}
                    </option>
                    {subCategories.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.categoryName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {scanScope === 'products' && (
              <div className="rounded-xl border border-slate-200 bg-[#FAF6F0]/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">
                    Select Single or Multiple Products ({selectedProductIds.length} selected)
                  </span>
                  {selectedProductIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedProductIds([])}
                      className="text-[#5A010E] font-semibold hover:underline"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {products.map((p) => {
                    const pid = String(p._id);
                    const checked = selectedProductIds.includes(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() =>
                          setSelectedProductIds((prev) =>
                            checked ? prev.filter((id) => id !== pid) : [...prev, pid]
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          checked
                            ? 'bg-[#5A010E] border-[#5A010E] text-[#F2E6D4]'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p.productName} ({p.SKU})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500">
                Target Tags Ready: <strong className="text-[#5A010E]">{scopedTags.length} tag(s)</strong>
              </span>
              <button
                onClick={handleStartSession}
                disabled={!selectedReader}
                className="btn-primary w-full sm:w-auto justify-center px-6"
              >
                <Play className="h-4 w-4" /> Start Scan Session
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-slate-900">
                  Live Scan Session ({activeSession.sessionType})
                </span>
                <span className="text-xs text-slate-500">
                  Expected: {scopedTags.length} • Scanned: {activeSession.uniqueTagsCount} • Missing:{' '}
                  <strong className="text-rose-600">{missingScopedTags.length}</strong> • Unknown:{' '}
                  {activeSession.unknownTagsCount}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {scopedTags.length > 0 && (
                  <button onClick={handleScanAllKnownTags} className="btn-secondary text-xs">
                    <Radio className="h-3.5 w-3.5" /> Read Target Tags ({scopedTags.length})
                  </button>
                )}
                <button onClick={handleCompleteSession} className="btn-primary bg-rose-600 hover:bg-rose-700 text-xs">
                  <Square className="h-3.5 w-3.5" /> Complete Session
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitEpc} className="flex flex-col sm:flex-row gap-2">
              <input
                placeholder="Enter or stream EPC hex (comma-separated for batch)..."
                className="input-field font-mono uppercase w-full"
                value={epcInput}
                onChange={(e) => setEpcInput(e.target.value)}
              />
              <button type="submit" className="btn-primary w-full sm:w-auto justify-center shrink-0">
                <Send className="h-4 w-4" /> Submit Read
              </button>
            </form>

            {/* Mobile Active Reads */}
            <div className="md:hidden space-y-2.5">
              {records.map((rec) => (
                <div key={rec._id} className="rounded-xl border border-slate-200 p-3 space-y-1.5 bg-slate-50/50">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-xs font-semibold text-slate-900 break-all">{rec.EPC}</p>
                    <StatusBadge
                      status={
                        rec.isUnknown
                          ? 'unknown'
                          : rec.tagStatus && rec.tagStatus !== 'active'
                          ? 'disabled'
                          : 'matched'
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    {rec.productId ? (
                      <span className="font-medium text-slate-800 truncate">
                        {rec.productId.productName} ({rec.productId.SKU})
                        {rec.productId.floor ? ` • ${rec.productId.floor}` : ''}
                        {rec.productId.rackLocation ? ` • ${rec.productId.rackLocation}` : ''}
                      </span>
                    ) : (
                      <span className="text-rose-600 font-medium">Unregistered / Unknown Tag</span>
                    )}
                    <span className="text-slate-500 shrink-0 ml-2">Reads: {rec.readCount}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Active Reads */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">EPC</th>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2">Rack / Box</th>
                    <th className="px-3 py-2">Read Count</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec) => (
                    <tr key={rec._id}>
                      <td className="px-3 py-2 font-mono text-xs">{rec.EPC}</td>
                      <td className="px-3 py-2">
                        {rec.productId ? (
                          <span className="font-medium text-slate-900">
                            {rec.productId.productName} ({rec.productId.SKU})
                          </span>
                        ) : (
                          <span className="text-rose-600 font-medium">Unregistered / Unknown Tag</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-600">
                        {[rec.productId?.floor, rec.productId?.rackLocation]
                          .filter(Boolean)
                          .join(' • ') || '—'}
                      </td>
                      <td className="px-3 py-2">{rec.readCount}</td>
                      <td className="px-3 py-2">
                        <StatusBadge
                          status={
                            rec.isUnknown
                              ? 'unknown'
                              : rec.tagStatus && rec.tagStatus !== 'active'
                              ? 'disabled'
                              : 'matched'
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Missing / Not Found in Scan */}
            {missingScopedTags.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                    Not Found in Scan / Missing Tags ({missingScopedTags.length})
                  </span>
                </div>
                <div className="max-h-44 overflow-y-auto divide-y divide-rose-100 bg-white rounded-lg border border-rose-100">
                  {missingScopedTags.map((mt) => (
                    <div key={mt._id || mt.EPC} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {mt.productId?.productName || 'Product'}{' '}
                          <span className="font-mono text-[11px] text-slate-500">({mt.EPC})</span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Rack/Box: <strong className="text-[#5A010E]">{mt.productId?.rackLocation || 'Not assigned'}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartLocate(mt)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#5A010E] text-[#F2E6D4] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#47010B] shrink-0"
                      >
                        <Crosshair className="h-3 w-3" /> Locate Tag
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Find Lost / Missing Tag Modal (opens on button click) */}
      {showLocatorModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setShowLocatorModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-[#FAF6F0]/75 shrink-0">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Crosshair className="h-4 w-4 text-[#5A010E]" />Missing Tag
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Search any lost RFID tag by EPC, product name, SKU, or rack to see its location & proximity signal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLocatorModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="relative">
                  <Search className="h-4 w-4 text-[#5A010E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Search lost tag by EPC, product name, SKU, or Rack..."
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    className="input-field pl-9 pr-9 w-full"
                  />
                  {tagSearch && (
                    <button
                      type="button"
                      onClick={() => setTagSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {tagSearch.trim() ? (
                  searchedLostTags.length > 0 ? (
                    <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white max-h-60 overflow-y-auto">
                      {searchedLostTags.map((t) => (
                        <div
                          key={t._id || t.EPC}
                          className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-[#FAF6F0]/40"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold text-[#5A010E]">{t.EPC}</span>
                              <StatusBadge status={t.status || 'active'} />
                            </div>
                            <p className="font-semibold text-slate-800">
                              {t.productId?.productName || 'Unlinked Product'}{' '}
                              {t.productId?.SKU ? `(${t.productId.SKU})` : ''}
                            </p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#5A010E]" />
                              Rack / Box:{' '}
                              <strong className="text-slate-800">
                                {t.productId?.rackLocation || 'Not assigned'}
                              </strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleStartLocate(t)}
                            className="btn-primary py-1.5 px-3 text-xs shrink-0"
                          >
                            <Crosshair className="h-3.5 w-3.5" /> Locate & Reach
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic text-center py-4">
                      No matching RFID tags found for &quot;{tagSearch}&quot;.
                    </p>
                  )
                ) : (
                  !locatingTag && (
                    <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                      Type an EPC, product name, SKU, or rack location above to locate a tag.
                    </div>
                  )
                )}

                {locatingTag && locatorSignal && (
                  <div className="rounded-xl border border-[#5A010E]/25 bg-[#FAF6F0]/70 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#5A010E]">
                          Locating RFID Tag
                        </p>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">
                          {locatingTag.productId?.productName || 'Product'} •{' '}
                          <span className="font-mono text-xs text-[#5A010E]">{locatingTag.EPC}</span>
                        </p>
                        <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3.5 w-3.5 text-[#5A010E]" />
                          Go to Rack / Location:{' '}
                          <strong className="text-slate-900">
                            {locatingTag.productId?.rackLocation || 'Main Store Area'}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLocatingTag(null)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-700">
                          Proximity Signal ({locatorSignal.rssi} dBm)
                        </span>
                        <span
                          className={
                            locatorSignal.strength >= 70
                              ? 'text-emerald-700'
                              : locatorSignal.strength >= 45
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }
                        >
                          {locatorSignal.strength >= 70
                            ? `Very Close (${locatorSignal.strength}%)`
                            : locatorSignal.strength >= 45
                            ? `Nearby (${locatorSignal.strength}%)`
                            : `Far (${locatorSignal.strength}%)`}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-white border border-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            locatorSignal.strength >= 70
                              ? 'bg-emerald-500'
                              : locatorSignal.strength >= 45
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${locatorSignal.strength}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button type="button" onClick={handlePingTagSignal} className="btn-primary py-1.5 px-4 text-xs">
                        <Radio className="h-3.5 w-3.5" />Refresh Signal
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-3 border-t border-slate-100 flex justify-end bg-slate-50/70 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowLocatorModal(false)}
                  className="btn-secondary py-1.5 px-4 text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Search & Filter Scan Sessions */}
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search scan sessions by reader or type..."
            value={sessionSearch}
            onChange={(e) => {
              setSessionSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {[
            { key: 'all', label: 'All Status', count: sessions.length },
            { key: 'active', label: 'Active', count: sessions.filter((s) => s.status === 'active').length },
            { key: 'completed', label: 'Completed', count: sessions.filter((s) => s.status === 'completed').length },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSessionStatusFilter(tab.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                sessionStatusFilter === tab.key
                  ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  sessionStatusFilter === tab.key
                    ? 'bg-white/20 text-[#F2E6D4]'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Session History (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        <h2 className="text-base font-semibold text-slate-900 px-1">Scan Session History</h2>
        {paginatedSessions.map((s) => (
          <div
            key={s._id}
            onClick={() => setDetailSession(s)}
            className="card p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{s.readerId?.readerName || 'RFID Reader'}</p>
                <p className="text-[11px] text-slate-400">{new Date(s.startedAt).toLocaleString()}</p>
              </div>
              <StatusBadge status={s.status} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Type</span>
                <span className="font-medium capitalize text-slate-800">{s.sessionType.replace('_', ' ')}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Unique Tags</span>
                <span className="font-semibold text-slate-800">{s.uniqueTagsCount}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Total Reads</span>
                <span className="font-medium text-slate-800">{s.totalTagsRead}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Unknown</span>
                <span className="font-semibold text-rose-600">{s.unknownTagsCount}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-end" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => handleDeleteSession(s)}
                className="btn-secondary py-1 px-2 text-xs text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Session History */}
      <div className="hidden md:block card overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Scan Session History</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Reader</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Unique Tags</th>
              <th className="px-4 py-3">Total Reads</th>
              <th className="px-4 py-3">Unknown</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedSessions.map((s) => (
              <tr
                key={s._id}
                onClick={() => setDetailSession(s)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 text-xs text-slate-600">{new Date(s.startedAt).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{s.readerId?.readerName}</td>
                <td className="px-4 py-3 capitalize text-slate-600">{s.sessionType.replace('_', ' ')}</td>
                <td className="px-4 py-3">{s.uniqueTagsCount}</td>
                <td className="px-4 py-3">{s.totalTagsRead}</td>
                <td className="px-4 py-3 text-rose-600 font-medium">{s.unknownTagsCount}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => handleDeleteSession(s)}
                    className="btn-secondary py-1 px-2 text-xs text-rose-600"
                    title="Delete Session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredSessions.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {showReaderModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setShowReaderModal(false)}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-bold text-slate-900 mb-4">Register RFID Reader</h2>
              <form onSubmit={handleRegisterReader} className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Reader Name *</label>
                  <input
                    required
                    placeholder="e.g., Counter Reader 1"
                    className="input-field mt-1"
                    value={readerForm.readerName}
                    onChange={(e) => setReaderForm({ ...readerForm, readerName: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700">Serial Number *</label>
                    <input
                      required
                      placeholder="e.g., SN-1042"
                      className="input-field mt-1"
                      value={readerForm.serialNumber}
                      onChange={(e) => setReaderForm({ ...readerForm, serialNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">Type</label>
                    <select
                      className="input-field mt-1"
                      value={readerForm.readerType}
                      onChange={(e) => setReaderForm({ ...readerForm, readerType: e.target.value })}
                    >
                      <option>Handheld</option>
                      <option>Fixed</option>
                      <option>Desktop</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Connection Type</label>
                  <select
                    className="input-field mt-1"
                    value={readerForm.connectionType}
                    onChange={(e) => setReaderForm({ ...readerForm, connectionType: e.target.value })}
                  >
                    <option value="SDK">SDK / Device Service</option>
                    <option value="USB">USB</option>
                    <option value="Serial">Serial</option>
                    <option value="TCP/IP">TCP/IP</option>
                    <option value="LLRP">LLRP (RAIN RFID)</option>
                    <option value="Bluetooth">Bluetooth</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-3">
                  <button type="button" onClick={() => setShowReaderModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Register Reader
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      <DetailModal
        open={Boolean(detailSession)}
        title={detailSession?.readerId?.readerName || 'Scan Session Details'}
        subtitle={detailSession ? new Date(detailSession.startedAt).toLocaleString() : ''}
        onClose={() => setDetailSession(null)}
        fields={
          detailSession
            ? [
                { label: 'RFID Reader', value: detailSession.readerId?.readerName || '—' },
                { label: 'Session Type', value: detailSession.sessionType?.replace('_', ' ') },
                { label: 'Status', value: detailSession.status },
                { label: 'Unique Tags', value: detailSession.uniqueTagsCount },
                { label: 'Total Reads', value: detailSession.totalTagsRead },
                { label: 'Unknown Tags', value: detailSession.unknownTagsCount },
                {
                  label: 'Started At',
                  value: detailSession.startedAt ? new Date(detailSession.startedAt).toLocaleString() : '—',
                },
                {
                  label: 'Ended At',
                  value: detailSession.endedAt ? new Date(detailSession.endedAt).toLocaleString() : 'In Progress',
                },
              ]
            : []
        }
      />
    </div>
  );
}
