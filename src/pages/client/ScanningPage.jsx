import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Play, Square, Plus, Radio, Send, Trash2, Search } from 'lucide-react';

export default function ScanningPage() {
  const [readers, setReaders] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [tags, setTags] = useState([]);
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
      const [rRes, sRes, tRes] = await Promise.all([
        api.get('/readers'),
        api.get('/scan-sessions'),
        api.get('/rfid-tags?status=active'),
      ]);
      setReaders(rRes.data.readers);
      setSessions(sRes.data.sessions);
      setTags(tRes.data.tags);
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

  const handleScanAllKnownTags = async () => {
    if (!activeSession || tags.length === 0) return;
    try {
      const reads = tags.map((t) => ({ EPC: t.EPC, antennaId: 'ANT-1', rssi: -45 }));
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
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">RFID Scanner & Sessions</h1>
        </div>
        <button
          onClick={() => setShowReaderModal(true)}
          className="btn-secondary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Register Reader
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Active Session or Start Control */}
      <div className="card p-4 sm:p-5">
        {!activeSession ? (
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3 sm:gap-4">
            <div className="flex-1 min-w-0 sm:min-w-[200px]">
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
            <button onClick={handleStartSession} disabled={!selectedReader} className="btn-primary w-full sm:w-auto justify-center">
              <Play className="h-4 w-4" /> Start Scan Session
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-slate-900">
                  Live Scan Session ({activeSession.sessionType})
                </span>
                <span className="text-xs text-slate-500">
                  Unique: {activeSession.uniqueTagsCount} • Total Reads: {activeSession.totalTagsRead} • Unknown:{' '}
                  {activeSession.unknownTagsCount}
                </span>
              </div>
              <div className="flex gap-2">
                {tags.length > 0 && (
                  <button onClick={handleScanAllKnownTags} className="btn-secondary text-xs">
                    <Radio className="h-3.5 w-3.5" /> Read Active Tags ({tags.length})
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
                        {rec.productId?.rackLocation || '—'}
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
          </div>
        )}
      </div>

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
        <select
          value={sessionStatusFilter}
          onChange={(e) => {
            setSessionStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-40"
        >
          <option value="all">All Status ({sessions.length})</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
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
