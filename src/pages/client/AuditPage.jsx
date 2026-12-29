import React, { useEffect, useMemo, useState } from 'react';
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
  ClipboardCheck,
  Layers,
  Building2,
  Package,
  Archive,
  Search,
} from 'lucide-react';

const CUSTOM_RACKS_STORAGE_KEY = 'viztags_custom_store_racks';

const parseAlmeraAndRack = (rackLocation = '') => {
  const raw = String(rackLocation || '').trim();
  if (!raw) return { almera: 'Almera 1', rack: 'Unassigned Rack' };
  const sepMatch = raw.split(/\s*(?:>|\/|\||-|•)\s*/).filter(Boolean);
  if (sepMatch.length >= 2 && /^(almera|almirah|alm\b|cabinet)/i.test(sepMatch[0])) {
    return { almera: sepMatch[0].trim(), rack: sepMatch.slice(1).join(' - ').trim() };
  }
  return { almera: 'Almera 1', rack: raw };
};

const AUDIT_LABELS = {
  morning_check: 'Morning Audit',
  evening_check: 'Evening / Current Audit',
  verification: 'Full Audit',
};

export default function AuditPage({ embedded = false }) {
  const [readers, setReaders] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTags, setActiveTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedReader, setSelectedReader] = useState('');
  const [auditShift, setAuditShift] = useState('morning_check');
  const [auditScopeMode, setAuditScopeMode] = useState('all'); // 'all' | 'floor' | 'almera' | 'rack'
  const [selectedFloor, setSelectedFloor] = useState('All');
  const [selectedAlmera, setSelectedAlmera] = useState('All');
  const [selectedRack, setSelectedRack] = useState('All');
  const [rackSearch, setRackSearch] = useState('');
  const [activeSession, setActiveSession] = useState(null);
  const [activeRecords, setActiveRecords] = useState([]);
  const [epcInput, setEpcInput] = useState('');

  // Comparison state: Baseline (Morning / Previous) vs Current (Evening / Latest)
  const [baselineId, setBaselineId] = useState('');
  const [currentId, setCurrentId] = useState('');
  const [baselineRecords, setBaselineRecords] = useState([]);
  const [currentRecords, setCurrentRecords] = useState([]);
  const [comparing, setComparing] = useState(false);

  // RFID Inventory Verification state
  const [allScanSessions, setAllScanSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [verifyScope, setVerifyScope] = useState('scanned'); // 'scanned' | 'all'
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifySuccessMsg, setVerifySuccessMsg] = useState('');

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
      const rawSessions = sRes.data.sessions || [];
      const allSessions = rawSessions.filter((s) =>
        ['morning_check', 'evening_check', 'verification'].includes(s.sessionType)
      );
      setReaders(readersList);
      setSessions(allSessions);
      setAllScanSessions(rawSessions);
      if (rawSessions.length > 0 && !selectedSessionId) {
        setSelectedSessionId(rawSessions[0]._id);
      }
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

  // Build 3-level hierarchy: Floor -> Almera -> Rack -> { products, tags, totalQty }
  const layoutTree = useMemo(() => {
    const customRacks = (() => {
      try {
        const raw = localStorage.getItem(CUSTOM_RACKS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    })();

    const floorsMap = new Map();
    const ensureNode = (floorName, almeraName, rackName) => {
      const f = floorName || 'Floor 1';
      const a = almeraName || 'Main Almera';
      const r = rackName || 'Unassigned Rack';
      if (!floorsMap.has(f)) floorsMap.set(f, new Map());
      const almerasMap = floorsMap.get(f);
      if (!almerasMap.has(a)) almerasMap.set(a, new Map());
      const racksMap = almerasMap.get(a);
      if (!racksMap.has(r)) racksMap.set(r, { products: [], tagCount: 0, itemCount: 0 });
      return racksMap.get(r);
    };

    customRacks.forEach((cr) => {
      const { almera, rack } = parseAlmeraAndRack(cr.rackLocation);
      ensureNode(cr.floor?.trim() || 'Floor 1', almera, rack);
    });

    const tagCountByProduct = new Map();
    activeTags.forEach((t) => {
      const pid = String(t.productId?._id || t.productId || '');
      if (!pid) return;
      tagCountByProduct.set(pid, (tagCountByProduct.get(pid) || 0) + 1);
    });

    products.forEach((p) => {
      const floorName = p.floor?.trim() || 'Floor 1';
      const { almera, rack } = parseAlmeraAndRack(p.rackLocation);
      const node = ensureNode(floorName, almera, rack);
      node.products.push(p);
      node.itemCount += Number(p.totalQuantity || 0);
      node.tagCount += tagCountByProduct.get(String(p._id)) || 0;
    });

    return Array.from(floorsMap.entries()).map(([floorName, almerasMap]) => {
      const almeras = Array.from(almerasMap.entries()).map(([almeraName, racksMap]) => {
        const racks = Array.from(racksMap.entries()).map(([rackName, info]) => ({
          rackName,
          ...info,
        }));
        return {
          almeraName,
          racks,
          totalRacks: racks.length,
          totalItems: racks.reduce((s, r) => s + r.itemCount, 0),
          totalTags: racks.reduce((s, r) => s + r.tagCount, 0),
        };
      });
      return {
        floorName,
        almeras,
        totalAlmeras: almeras.length,
        totalRacks: almeras.reduce((s, a) => s + a.totalRacks, 0),
        totalItems: almeras.reduce((s, a) => s + a.totalItems, 0),
        totalTags: almeras.reduce((s, a) => s + a.totalTags, 0),
      };
    });
  }, [products, activeTags]);

  const floorNames = useMemo(() => layoutTree.map((f) => f.floorName), [layoutTree]);
  const almeraNames = useMemo(() => {
    const fNode = layoutTree.find((f) => f.floorName === selectedFloor);
    if (fNode) return fNode.almeras.map((a) => a.almeraName);
    return Array.from(new Set(layoutTree.flatMap((f) => f.almeras.map((a) => a.almeraName))));
  }, [layoutTree, selectedFloor]);

  const rackNames = useMemo(() => {
    const floors = selectedFloor === 'All' ? layoutTree : layoutTree.filter((f) => f.floorName === selectedFloor);
    const almeras = floors.flatMap((f) => f.almeras).filter((a) => selectedAlmera === 'All' || a.almeraName === selectedAlmera);
    return Array.from(new Set(almeras.flatMap((a) => a.racks.map((r) => r.rackName))));
  }, [layoutTree, selectedFloor, selectedAlmera]);

  const scopedTags = activeTags.filter((t) => {
    if (auditScopeMode === 'all' || (selectedFloor === 'All' && selectedAlmera === 'All' && selectedRack === 'All')) {
      return true;
    }
    const pFloor = t.productId?.floor?.trim() || 'Floor 1';
    const { almera, rack } = parseAlmeraAndRack(t.productId?.rackLocation);
    if (selectedFloor !== 'All' && pFloor !== selectedFloor) return false;
    if ((auditScopeMode === 'almera' || auditScopeMode === 'rack') && selectedAlmera !== 'All' && almera !== selectedAlmera) {
      return false;
    }
    if (auditScopeMode === 'rack' && selectedRack !== 'All' && rack !== selectedRack) {
      return false;
    }
    return true;
  });

  const selectedAreaLabel = useMemo(() => {
    if (auditScopeMode === 'all' || selectedFloor === 'All') return 'All Floors & Racks';
    const parts = [selectedFloor];
    if ((auditScopeMode === 'almera' || auditScopeMode === 'rack') && selectedAlmera !== 'All') parts.push(selectedAlmera);
    if (auditScopeMode === 'rack' && selectedRack !== 'All') parts.push(selectedRack);
    return parts.join(' › ');
  }, [auditScopeMode, selectedFloor, selectedAlmera, selectedRack]);

  const activeEpcSet = new Set(activeRecords.map((r) => String(r.EPC || '').toUpperCase()));
  const foundInScope = scopedTags.filter((t) => activeEpcSet.has(String(t.EPC || '').toUpperCase()));
  const missingInActive = scopedTags.filter(
    (t) => !activeEpcSet.has(String(t.EPC || '').toUpperCase())
  );
  const accuracyPct = scopedTags.length > 0 ? Math.round((foundInScope.length / scopedTags.length) * 100) : 0;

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

  const handleVerify = async (confirmAdjustments = false, overrideScope) => {
    if (!selectedSessionId) return;
    setError('');
    setVerifySuccessMsg('');
    try {
      const { data } = await api.post('/inventory/verification', {
        scanSessionId: selectedSessionId,
        confirmAdjustments,
        scope: overrideScope || verifyScope,
      });
      setVerificationResult(data);
      if (confirmAdjustments) {
        setVerifySuccessMsg('Discrepancies confirmed and inventory quantities adjusted.');
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      {(!embedded || baselineId || currentId) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!embedded ? (
            <div>
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Audit</h1>
            </div>
          ) : (
            <div />
          )}
          {(baselineId || currentId) && (
            <button type="button" onClick={exportComparisonCsv} className="btn-secondary text-xs">
              <Download className="h-4 w-4" /> Export Audit Report (CSV)
            </button>
          )}
        </div>
      )}

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Floor -> Almera -> Rack RFID Audit */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Floor, Almera & Rack RFID Audit</h2>
              <p className="text-[11px] text-slate-500">
                Select Floor, Almera, or specific Rack to see item counts and run a targeted RFID audit
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search rack or product..."
              value={rackSearch}
              onChange={(e) => setRackSearch(e.target.value)}
              className="input-field pl-8 py-1.5 text-xs w-full"
            />
          </div>
        </div>

        {/* Floor Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setAuditScopeMode('all');
              setSelectedFloor('All');
              setSelectedAlmera('All');
              setSelectedRack('All');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              selectedFloor === 'All'
                ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-[#FAF6F0]'
            }`}
          >
            All Floors ({layoutTree.length})
          </button>
          {layoutTree.map((fl) => (
            <button
              key={fl.floorName}
              type="button"
              onClick={() => {
                setSelectedFloor(fl.floorName);
                setSelectedAlmera('All');
                setSelectedRack('All');
                if (auditScopeMode === 'all') setAuditScopeMode('floor');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                selectedFloor === fl.floorName
                  ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-[#FAF6F0]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              {fl.floorName}
              <span className="opacity-75 text-[10px]">({fl.totalAlmeras} Almera • {fl.totalTags} tags)</span>
            </button>
          ))}
        </div>

        {/* Main 2-column Interactive Layout + Live Audit Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Floor -> Almera -> Rack Visual Map */}
          <div className="lg:col-span-7 space-y-3">
            {(selectedFloor === 'All' ? layoutTree : layoutTree.filter((f) => f.floorName === selectedFloor)).map((fl) => (
              <div key={fl.floorName} className="rounded-xl border border-[#E6DCD0] bg-[#FAF6F0]/55 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#5A010E]" />
                    <span className="text-xs font-bold text-slate-900">{fl.floorName}</span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {fl.totalAlmeras} Almera(s) • {fl.totalRacks} Rack(s) • {fl.totalItems} Items ({fl.totalTags} Tags)
                  </span>
                </div>

                <div className="space-y-3">
                  {fl.almeras.map((alm) => {
                    const isAlmeraSelected =
                      auditScopeMode === 'almera' &&
                      selectedFloor === fl.floorName &&
                      selectedAlmera === alm.almeraName;
                    const q = rackSearch.trim().toLowerCase();
                    const visibleRacks = q
                      ? alm.racks.filter(
                          (rk) =>
                            rk.rackName.toLowerCase().includes(q) ||
                            rk.products.some((p) => (p.productName || '').toLowerCase().includes(q))
                        )
                      : alm.racks;
                    return (
                      <div
                        key={alm.almeraName}
                        className={`rounded-xl border bg-white p-3 space-y-2.5 transition-all ${
                          isAlmeraSelected
                            ? 'border-[#5A010E] ring-2 ring-[#5A010E]/15'
                            : 'border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setAuditScopeMode('almera');
                            setSelectedFloor(fl.floorName);
                            setSelectedAlmera(alm.almeraName);
                            setSelectedRack('All');
                          }}
                          className="w-full flex items-center justify-between gap-2 text-left pb-2 border-b border-slate-100"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Archive className="h-3.5 w-3.5 text-[#5A010E] shrink-0" />
                            <span className="text-xs font-bold text-slate-900 truncate">{alm.almeraName}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-[#5A010E] bg-[#FAF6F0] px-2 py-0.5 rounded-full shrink-0">
                            {alm.totalRacks} Racks • {alm.totalItems} Items • {alm.totalTags} Tags
                          </span>
                        </button>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
                          {visibleRacks.map((rk) => {
                            const isRackSelected =
                              auditScopeMode === 'rack' &&
                              selectedFloor === fl.floorName &&
                              selectedAlmera === alm.almeraName &&
                              selectedRack === rk.rackName;
                            return (
                              <button
                                key={rk.rackName}
                                type="button"
                                onClick={() => {
                                  setAuditScopeMode('rack');
                                  setSelectedFloor(fl.floorName);
                                  setSelectedAlmera(alm.almeraName);
                                  setSelectedRack(rk.rackName);
                                }}
                                title={rk.products.map((p) => `${p.productName} (${p.totalQuantity})`).join(', ') || 'Empty rack'}
                                className={`rounded-lg border px-2.5 py-2 text-left transition-all flex flex-col justify-between gap-1 ${
                                  isRackSelected
                                    ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E] shadow-xs'
                                    : 'bg-[#FAF6F0]/60 hover:bg-[#F2E6D4]/50 text-slate-800 border-slate-200/80'
                                }`}
                              >
                                <div className="flex items-center gap-1 min-w-0">
                                  <Layers className="h-3 w-3 shrink-0 opacity-80" />
                                  <span className="text-[11px] font-bold truncate">{rk.rackName}</span>
                                </div>
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-semibold">{rk.itemCount} pcs</span>
                                  <span className={isRackSelected ? 'text-[#F2E6D4]/80' : 'text-slate-400'}>
                                    {rk.tagCount} tags
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                          {visibleRacks.length === 0 && (
                            <p className="col-span-full text-[11px] text-slate-400 py-2 text-center">
                              No racks match "{rackSearch}"
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {layoutTree.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                No floors or racks configured yet. Assign Floor & Rack in Products or Tools → Rack.
              </div>
            )}
          </div>

          {/* Right: Live Audit & Control Panel */}
          <div className="lg:col-span-5 rounded-xl border border-[#5A010E]/15 bg-[#FAF6F0]/45 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E6DCD0]">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Selected Audit Area</span>
                <p className="text-xs font-bold text-[#5A010E] truncate">{selectedAreaLabel}</p>
              </div>
              <span className="rounded-full bg-white border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E] shrink-0">
                {scopedTags.length} Expected
              </span>
            </div>

            {!activeSession ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block">RFID Reader</label>
                    <select
                      className="input-field mt-1 w-full bg-white text-xs"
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
                        <option value="">No Readers</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block">Audit Shift</label>
                    <select
                      className="input-field mt-1 w-full bg-white text-xs"
                      value={auditShift}
                      onChange={(e) => setAuditShift(e.target.value)}
                    >
                      <option value="morning_check">Morning Audit</option>
                      <option value="evening_check">Evening / Current Audit</option>
                      <option value="verification">Full Shop Audit</option>
                    </select>
                  </div>
                </div>

                {auditScopeMode !== 'all' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block">Almera</label>
                      <select
                        className="input-field mt-1 w-full bg-white text-xs"
                        value={selectedAlmera}
                        onChange={(e) => {
                          setSelectedAlmera(e.target.value);
                          setSelectedRack('All');
                          if (e.target.value !== 'All' && auditScopeMode === 'floor') setAuditScopeMode('almera');
                        }}
                      >
                        <option value="All">All Almeras</option>
                        {almeraNames.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block">Rack</label>
                      <select
                        className="input-field mt-1 w-full bg-white text-xs"
                        value={selectedRack}
                        onChange={(e) => {
                          setSelectedRack(e.target.value);
                          if (e.target.value !== 'All') setAuditScopeMode('rack');
                        }}
                      >
                        <option value="All">All Racks</option>
                        {rackNames.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleStartAudit}
                  disabled={!selectedReader}
                  className="btn-primary w-full justify-center py-2.5 text-xs"
                >
                  <Play className="h-4 w-4" /> Start Audit ({selectedAreaLabel})
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-bold text-xs text-slate-900">
                      Live {AUDIT_LABELS[activeSession.sessionType] || 'Audit'}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-[#5A010E]">{accuracyPct}% Found</span>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full rounded-full bg-white border border-[#E6DCD0] overflow-hidden">
                  <div
                    className="h-full bg-[#5A010E] transition-all duration-300"
                    style={{ width: `${accuracyPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-white border border-slate-200 p-2">
                    <span className="text-[10px] text-slate-400 block">Expected</span>
                    <strong className="text-sm font-extrabold text-slate-900">{scopedTags.length}</strong>
                  </div>
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
                    <span className="text-[10px] text-emerald-700 block">Found</span>
                    <strong className="text-sm font-extrabold text-emerald-700">{foundInScope.length}</strong>
                  </div>
                  <div className="rounded-lg bg-rose-50 border border-rose-200 p-2">
                    <span className="text-[10px] text-rose-700 block">Missing</span>
                    <strong className="text-sm font-extrabold text-rose-700">{missingInActive.length}</strong>
                  </div>
                </div>

                <form onSubmit={handleSubmitAuditRead} className="flex gap-2">
                  <input
                    placeholder="Scan EPCs (comma/space separated)..."
                    className="input-field font-mono uppercase flex-1 bg-white text-xs"
                    value={epcInput}
                    onChange={(e) => setEpcInput(e.target.value)}
                  />
                  <button type="submit" className="btn-primary px-3 py-2 text-xs shrink-0">
                    <Send className="h-3.5 w-3.5" /> Scan
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  {scopedTags.length > 0 && (
                    <button type="button" onClick={handleScanFloorTags} className="btn-secondary flex-1 justify-center text-xs py-2">
                      <Radio className="h-3.5 w-3.5" /> Scan Area ({scopedTags.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCompleteAudit}
                    className="btn-primary bg-rose-600 hover:bg-rose-700 flex-1 justify-center text-xs py-2"
                  >
                    <Square className="h-3.5 w-3.5" /> Stop Audit
                  </button>
                </div>

                {missingInActive.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-rose-800 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                      Missing in {selectedAreaLabel} ({missingInActive.length})
                    </p>
                    <div className="max-h-32 overflow-y-auto divide-y divide-rose-100 bg-white rounded-lg border border-rose-100 text-[11px]">
                      {missingInActive.map((t) => (
                        <div key={t._id || t.EPC} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 truncate">
                            {t.productId?.productName} <span className="font-mono text-slate-400">({t.EPC})</span>
                          </span>
                          <span className="text-[10px] text-[#5A010E] font-medium shrink-0">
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
        </div>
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

      {/* RFID Inventory Verification */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">RFID Inventory Verification</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare expected system stock against tags detected in an RFID scan session.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={() => {
                setVerifyScope('scanned');
                if (selectedSessionId && verificationResult) handleVerify(false, 'scanned');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                verifyScope === 'scanned'
                  ? 'bg-[#5A010E] text-[#F2E6D4]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Scanned Only
            </button>
            <button
              type="button"
              onClick={() => {
                setVerifyScope('all');
                if (selectedSessionId && verificationResult) handleVerify(false, 'all');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                verifyScope === 'all'
                  ? 'bg-[#5A010E] text-[#F2E6D4]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Full Shop
            </button>
          </div>
        </div>

        {verifySuccessMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
            {verifySuccessMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <select
            className="input-field min-w-0 flex-1 text-xs sm:text-sm truncate"
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
          >
            <option value="">Select scan session...</option>
            {allScanSessions.map((s) => {
              const names = s.productNames || [];
              const prodLabel =
                names.length > 0
                  ? ` • ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`
                  : '';
              const dateShort = new Date(s.startedAt).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <option key={s._id} value={s._id}>
                  {dateShort} — {s.uniqueTagsCount} tag(s){prodLabel}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => handleVerify(false)}
            disabled={!selectedSessionId}
            className="btn-primary w-full sm:w-auto justify-center shrink-0"
          >
            <ClipboardCheck className="h-4 w-4" /> Verify
          </button>
        </div>

        {verificationResult && (
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
                <span className="block text-[11px] font-medium text-slate-500">Expected</span>
                <span className="text-lg font-extrabold text-slate-900">
                  {verificationResult.summary.expectedTotal}
                </span>
              </div>
              <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-2.5">
                <span className="block text-[11px] font-medium text-emerald-700">Scanned</span>
                <span className="text-lg font-extrabold text-emerald-700">
                  {verificationResult.summary.scannedTotal}
                </span>
              </div>
              <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-2.5">
                <span className="block text-[11px] font-medium text-rose-700">Missing</span>
                <span className="text-lg font-extrabold text-rose-700">
                  {verificationResult.summary.missingTotal}
                </span>
              </div>
              <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-2.5">
                <span className="block text-[11px] font-medium text-amber-700">Unknown</span>
                <span className="text-lg font-extrabold text-amber-700">
                  {verificationResult.summary.unknownTagsCount}
                </span>
              </div>
            </div>

            <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-xs bg-white">
              {verificationResult.comparison.map((c) => (
                <div key={c.productId} className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/70">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{c.productName}</p>
                    {c.SKU && <p className="text-[10px] font-mono text-slate-400">{c.SKU}</p>}
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono font-semibold text-slate-700">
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
                className="btn-primary bg-amber-600 hover:bg-amber-700 w-full text-xs justify-center py-2.5"
              >
                Confirm & Apply Stock Adjustments
              </button>
            )}
          </div>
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
