import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import {
  ShieldCheck,
  Play,
  Square,
  Send,
  Radio,
  MapPin,
  ArrowRightLeft,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';

const AUDIT_LABELS = {
  morning_check: 'Morning Audit',
  evening_check: 'Evening / Current Audit',
  verification: 'Full Audit',
};

export default function AuditPage() {
  const [readers, setReaders] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTags, setActiveTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedReader, setSelectedReader] = useState('');
  const [auditShift, setAuditShift] = useState('morning_check');
  const [floorFilter, setFloorFilter] = useState('All');
  const [activeSession, setActiveSession] = useState(null);
  const [activeRecords, setActiveRecords] = useState([]);
  const [epcInput, setEpcInput] = useState('');

  // Comparison state: Baseline (Morning / Previous) vs Current (Evening / Latest)
  const [baselineId, setBaselineId] = useState('');
  const [currentId, setCurrentId] = useState('');
  const [baselineRecords, setBaselineRecords] = useState([]);
  const [currentRecords, setCurrentRecords] = useState([]);
  const [comparing, setComparing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rRes, sRes, pRes, tRes] = await Promise.all([
        api.get('/readers'),
        api.get('/scan-sessions'),
        api.get('/products'),
        api.get('/rfid-tags?status=active'),
      ]);
      const readersList = rRes.data.readers || [];
      const allSessions = (sRes.data.sessions || []).filter((s) =>
        ['morning_check', 'evening_check', 'verification'].includes(s.sessionType)
      );
      setReaders(readersList);
      setSessions(allSessions);
      setProducts(pRes.data.products || []);
      setActiveTags(tRes.data.tags || []);

      if (readersList.length > 0 && !selectedReader) {
        setSelectedReader(readersList[0]._id);
      }

      const running = allSessions.find((s) => s.status === 'active');
      if (running) {
        const detail = await api.get(`/scan-sessions/${running._id}`);
        setActiveSession(detail.data.session);
        setActiveRecords(detail.data.records || []);
      }

      const completedAudits = allSessions.filter((s) => s.status === 'completed');
      if (completedAudits.length >= 1 && !currentId) {
        setCurrentId(completedAudits[0]._id);
      }
      if (completedAudits.length >= 2 && !baselineId) {
        const morning =
          completedAudits.find((s, i) => i > 0 && s.sessionType === 'morning_check') ||
          completedAudits[1];
        setBaselineId(morning._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load audit module');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!baselineId && !currentId) return;
    let active = true;
    const fetchCompare = async () => {
      setComparing(true);
      try {
        const [bRes, cRes] = await Promise.all([
          baselineId ? api.get(`/scan-sessions/${baselineId}`) : Promise.resolve(null),
          currentId ? api.get(`/scan-sessions/${currentId}`) : Promise.resolve(null),
        ]);
        if (!active) return;
        setBaselineRecords(bRes?.data?.records || []);
        setCurrentRecords(cRes?.data?.records || []);
      } catch {
        // ignore
      } finally {
        if (active) setComparing(false);
      }
    };
    fetchCompare();
    return () => {
      active = false;
    };
  }, [baselineId, currentId]);

  const floorOptions = [
    'All',
    ...Array.from(
      new Set(
        products
          .map((p) => (p.rackLocation || '').trim())
          .filter(Boolean)
      )
    ),
  ];

  const scopedTags = activeTags.filter((t) => {
    if (floorFilter === 'All') return true;
    const rack = (t.productId?.rackLocation || '').toLowerCase();
    return rack.includes(floorFilter.toLowerCase());
  });

  const activeEpcSet = new Set(activeRecords.map((r) => String(r.EPC || '').toUpperCase()));
  const missingInActive = scopedTags.filter(
    (t) => !activeEpcSet.has(String(t.EPC || '').toUpperCase())
  );

  const handleStartAudit = async () => {
    if (!selectedReader) return;
    setError('');
    try {
      const { data } = await api.post('/scan-sessions', {
        readerId: selectedReader,
        sessionType: auditShift,
      });
      setActiveSession(data.session);
      setActiveRecords([]);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start audit session');
    }
  };

  const handleSubmitAuditRead = async (e) => {
    e.preventDefault();
    if (!epcInput.trim() || !activeSession) return;
    setError('');
    try {
      const reads = epcInput
        .split(/[\n,\s]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
        .map((EPC) => ({ EPC, antennaId: 'ANT-1', rssi: -46 }));
      const { data } = await api.post(`/scan-sessions/${activeSession._id}/records`, { reads });
      setActiveSession(data.session);
      setActiveRecords(data.records || []);
      setEpcInput('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record audit scan');
    }
  };

  const handleScanFloorTags = async () => {
    if (!activeSession || scopedTags.length === 0) return;
    setError('');
    try {
      const reads = scopedTags.map((t) => ({ EPC: t.EPC, antennaId: 'ANT-1', rssi: -44 }));
      const { data } = await api.post(`/scan-sessions/${activeSession._id}/records`, { reads });
      setActiveSession(data.session);
      setActiveRecords(data.records || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to scan floor tags');
    }
  };

  const handleCompleteAudit = async () => {
    if (!activeSession) return;
    try {
      await api.post(`/scan-sessions/${activeSession._id}/complete`);
      setActiveSession(null);
      setActiveRecords([]);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete audit');
    }
  };

  // Morning vs Current Audit diff
  const baseSet = new Set(baselineRecords.map((r) => String(r.EPC || '').toUpperCase()));
  const currSet = new Set(currentRecords.map((r) => String(r.EPC || '').toUpperCase()));
  const missingSinceMorning = baselineRecords.filter(
    (r) => !currSet.has(String(r.EPC || '').toUpperCase())
  );
  const newlyFoundSinceMorning = currentRecords.filter(
    (r) => !baseSet.has(String(r.EPC || '').toUpperCase())
  );
  const matchedInBoth = currentRecords.filter((r) =>
    baseSet.has(String(r.EPC || '').toUpperCase())
  );

  const exportComparisonCsv = () => {
    const rows = [['Status', 'EPC', 'Product', 'Rack/Location']];
    missingSinceMorning.forEach((r) =>
      rows.push([
        'Missing Since Morning Audit',
        r.EPC,
        r.productId?.productName || 'Unknown',
        r.productId?.rackLocation || '',
      ])
    );
    newlyFoundSinceMorning.forEach((r) =>
      rows.push([
        'Newly Found in Current Audit',
        r.EPC,
        r.productId?.productName || 'Unknown',
        r.productId?.rackLocation || '',
      ])
    );
    matchedInBoth.forEach((r) =>
      rows.push([
        'Matched in Both Audits',
        r.EPC,
        r.productId?.productName || 'Unknown',
        r.productId?.rackLocation || '',
      ])
    );
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viztags-audit-comparison-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Audit</h1>
        </div>
        {(baselineId || currentId) && (
          <button type="button" onClick={exportComparisonCsv} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Export Audit Report (CSV)
          </button>
        )}
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Floor / Zone Audit Scanner */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#5A010E]" />
            <h2 className="text-base font-bold text-slate-900">Floor / Rack RFID Audit</h2>
          </div>
          <span className="text-xs text-slate-500">
            Expected on <strong>{floorFilter}</strong>:{' '}
            <strong className="text-[#5A010E]">{scopedTags.length} tag(s)</strong>
          </span>
        </div>

        {!activeSession ? (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-700 block">Select RFID Reader</label>
              <select
                className="input-field mt-1 w-full"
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
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block">Audit Shift</label>
              <select
                className="input-field mt-1 w-full"
                value={auditShift}
                onChange={(e) => setAuditShift(e.target.value)}
              >
                <option value="morning_check">Morning Audit</option>
                <option value="evening_check">Evening / Current Audit</option>
                <option value="verification">Full Shop Audit</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block">Floor / Rack / Zone</label>
              <select
                className="input-field mt-1 w-full"
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value)}
              >
                {floorOptions.map((fl) => (
                  <option key={fl} value={fl}>
                    {fl === 'All' ? 'All Floors / Racks' : fl}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleStartAudit}
              disabled={!selectedReader}
              className="btn-primary w-full justify-center"
            >
              <Play className="h-4 w-4" /> Start Audit
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-bold text-sm text-slate-900">
                  Live {AUDIT_LABELS[activeSession.sessionType] || 'Audit'}
                </span>
                <span className="text-xs text-slate-500">
                  • Found: <strong className="text-emerald-700">{activeRecords.length}</strong> • Missing:{' '}
                  <strong className="text-rose-600">{missingInActive.length}</strong>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {scopedTags.length > 0 && (
                  <button type="button" onClick={handleScanFloorTags} className="btn-secondary text-xs">
                    <Radio className="h-3.5 w-3.5" /> Scan {floorFilter === 'All' ? 'All' : floorFilter} ({scopedTags.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCompleteAudit}
                  className="btn-primary bg-rose-600 hover:bg-rose-700 text-xs"
                >
                  <Square className="h-3.5 w-3.5" /> Complete Audit
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitAuditRead} className="flex flex-col sm:flex-row gap-2">
              <input
                placeholder="Scan EPCs on this floor (comma/space separated)..."
                className="input-field font-mono uppercase flex-1"
                value={epcInput}
                onChange={(e) => setEpcInput(e.target.value)}
              />
              <button type="submit" className="btn-primary shrink-0">
                <Send className="h-4 w-4" /> Submit Scan
              </button>
            </form>

            {missingInActive.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-2">
                <p className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  Missing on {floorFilter} ({missingInActive.length})
                </p>
                <div className="max-h-36 overflow-y-auto divide-y divide-rose-100 bg-white rounded-lg border border-rose-100 text-xs">
                  {missingInActive.map((t) => (
                    <div key={t._id || t.EPC} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 truncate">
                        {t.productId?.productName} <span className="font-mono text-slate-500">({t.EPC})</span>
                      </span>
                      <span className="text-[11px] text-[#5A010E] font-medium shrink-0">
                        {t.productId?.rackLocation || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Morning vs Current Audit Comparison */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-[#5A010E]" /> Morning vs Current Audit Comparison
          </h2>
          <span className="text-xs text-slate-500">Compare any two audits (e.g. Morning vs Now)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-slate-700 block">
              Morning / Previous Audit
            </label>
            <select
              className="input-field mt-1 w-full"
              value={baselineId}
              onChange={(e) => setBaselineId(e.target.value)}
            >
              <option value="">Select previous audit...</option>
              {sessions
                .filter((s) => s.status === 'completed')
                .map((s) => (
                  <option key={s._id} value={s._id}>
                    {new Date(s.startedAt).toLocaleString()} — {AUDIT_LABELS[s.sessionType] || s.sessionType} ({s.uniqueTagsCount} tags)
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700 block">
              Current / Latest Audit
            </label>
            <select
              className="input-field mt-1 w-full"
              value={currentId}
              onChange={(e) => setCurrentId(e.target.value)}
            >
              <option value="">Select current audit...</option>
              {sessions
                .filter((s) => s.status === 'completed')
                .map((s) => (
                  <option key={s._id} value={s._id}>
                    {new Date(s.startedAt).toLocaleString()} — {AUDIT_LABELS[s.sessionType] || s.sessionType} ({s.uniqueTagsCount} tags)
                  </option>
                ))}
            </select>
          </div>
        </div>

        {comparing ? (
          <LoadingSpinner text="Comparing audits..." />
        ) : baselineId && currentId ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <p className="text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Matched in Both
                </p>
                <p className="text-2xl font-extrabold text-emerald-800 mt-1">{matchedInBoth.length}</p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                <p className="text-xs font-semibold text-rose-700 flex items-center justify-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Missing Since Morning
                </p>
                <p className="text-2xl font-extrabold text-rose-800 mt-1">{missingSinceMorning.length}</p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
                <p className="text-xs font-semibold text-blue-700 flex items-center justify-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Newly Found Now
                </p>
                <p className="text-2xl font-extrabold text-blue-800 mt-1">{newlyFoundSinceMorning.length}</p>
              </div>
            </div>

            {missingSinceMorning.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 space-y-2">
                <p className="text-xs font-bold text-rose-800">
                  Tags Present in Morning Audit but Missing Now ({missingSinceMorning.length}):
                </p>
                <div className="max-h-40 overflow-y-auto divide-y divide-rose-100 bg-white rounded-lg border border-rose-100 text-xs">
                  {missingSinceMorning.map((r) => (
                    <div key={r._id || r.EPC} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900">
                          {r.productId?.productName || 'Unknown Product'}
                        </span>
                        <span className="font-mono text-slate-500 ml-2">{r.EPC}</span>
                      </div>
                      <span className="text-[11px] text-[#5A010E] flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {r.productId?.rackLocation || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">
            Complete at least 2 audits (e.g., Morning Audit and Evening Audit) to compare what changed.
          </p>
        )}
      </div>

      {/* Audit History */}
      <div className="card p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Audit History ({sessions.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Date & Time</th>
                <th className="px-3 py-2">Audit Type</th>
                <th className="px-3 py-2">Reader</th>
                <th className="px-3 py-2">Tags Found</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50">
                  <td className="px-3 py-2">{new Date(s.startedAt).toLocaleString()}</td>
                  <td className="px-3 py-2 font-semibold text-[#5A010E]">
                    {AUDIT_LABELS[s.sessionType] || s.sessionType}
                  </td>
                  <td className="px-3 py-2">{s.readerId?.readerName || 'Reader'}</td>
                  <td className="px-3 py-2 font-bold">{s.uniqueTagsCount}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={s.status} />
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                    No audits recorded yet. Start your first Morning or Floor Audit above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
