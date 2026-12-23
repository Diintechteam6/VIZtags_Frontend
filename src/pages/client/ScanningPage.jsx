import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { Play, Square, Plus, Radio, Send } from 'lucide-react';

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

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">RFID Scanner & Sessions</h1>
          <p className="text-sm text-slate-500">
            Connect RFID readers, capture tag reads with duplicate filtering, and detect unknown tags
          </p>
        </div>
        <button onClick={() => setShowReaderModal(true)} className="btn-secondary">
          <Plus className="h-4 w-4" /> Register Reader
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Active Session or Start Control */}
      <div className="card p-5">
        {!activeSession ? (
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs font-medium text-slate-700">Select RFID Reader</label>
              <select
                className="input-field mt-1"
                value={selectedReader}
                onChange={(e) => setSelectedReader(e.target.value)}
              >
                {readers.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.readerName} ({r.model} • {r.connectionType})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Session Type</label>
              <select
                className="input-field mt-1"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
              >
                <option value="verification">Inventory Verification</option>
                <option value="stock_in">Stock In</option>
                <option value="stock_out">Stock Out</option>
                <option value="quick_scan">Quick Scan</option>
              </select>
            </div>
            <button onClick={handleStartSession} disabled={!selectedReader} className="btn-primary">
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

            <form onSubmit={handleSubmitEpc} className="flex gap-2">
              <input
                placeholder="Enter or stream EPC hex (comma-separated for batch)..."
                className="input-field font-mono uppercase"
                value={epcInput}
                onChange={(e) => setEpcInput(e.target.value)}
              />
              <button type="submit" className="btn-primary shrink-0">
                <Send className="h-4 w-4" /> Submit Read
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">EPC</th>
                    <th className="px-3 py-2">Product</th>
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
                      <td className="px-3 py-2">{rec.readCount}</td>
                      <td className="px-3 py-2">
                        <StatusBadge status={rec.isUnknown ? 'missing' : 'matched'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Session History */}
      <div className="card overflow-x-auto">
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
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <tr key={s._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-600">{new Date(s.startedAt).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{s.readerId?.readerName}</td>
                <td className="px-4 py-3 capitalize text-slate-600">{s.sessionType.replace('_', ' ')}</td>
                <td className="px-4 py-3">{s.uniqueTagsCount}</td>
                <td className="px-4 py-3">{s.totalTagsRead}</td>
                <td className="px-4 py-3 text-rose-600 font-medium">{s.unknownTagsCount}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showReaderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Register RFID Reader</h2>
            <form onSubmit={handleRegisterReader} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Reader Name *</label>
                <input
                  required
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
        </div>
      )}
    </div>
  );
}
