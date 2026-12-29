import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import {
  Layers,
  Building2,
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Archive,
  MapPin,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';

const CUSTOM_RACKS_KEY = 'viztags_custom_store_racks';

export default function AppLayoutPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFloor, setSelectedFloor] = useState('Ground Floor');
  const [selectedAlmera, setSelectedAlmera] = useState('');

  const [customRacks, setCustomRacks] = useState(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_RACKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [showModal, setShowModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    floor: '',
    almera: '',
    rackCount: 5,
    rackLocation: '',
    categoryId: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, cRes] = await Promise.all([
        api.get('/products', { params: { status: 'active' } }),
        api.get('/categories'),
      ]);
      setProducts(pRes.data.products || []);
      setCategories(cRes.data.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load store layout');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_RACKS_KEY, JSON.stringify(customRacks));
    } catch {
      // ignore storage errors
    }
  }, [customRacks]);

  const parseAlmeraRack = (rackRaw = '') => {
    const raw = String(rackRaw || '').trim();
    if (!raw) return { almera: 'Almera 1', rackTitle: 'Unassigned Rack' };
    const parts = raw.split(/\s*(?:>|\/|\||-|•)\s*/).filter(Boolean);
    if (parts.length >= 2 && /^(almera|almirah|alm\b|cabinet)/i.test(parts[0])) {
      return { almera: parts[0].trim(), rackTitle: parts.slice(1).join(' - ').trim() };
    }
    return { almera: 'Almera 1', rackTitle: raw };
  };

  const rackGroups = useMemo(() => {
    const map = new Map();
    const ensure = (floorRaw, rackRaw, meta = {}) => {
      const floor = floorRaw?.trim() || 'Ground Floor';
      const rack = rackRaw?.trim() || 'Unassigned Rack';
      const key = `${floor.toLowerCase()}__${rack.toLowerCase()}`;
      if (!map.has(key)) {
        const { almera, rackTitle } = parseAlmeraRack(rack);
        map.set(key, { key, floor, rack, almera, rackTitle, categoryName: meta.categoryName || '', products: [] });
      }
      return map.get(key);
    };

    customRacks.forEach((r) => ensure(r.floor, r.rackLocation, r));
    products.forEach((p) => {
      const grp = ensure(p.floor, p.rackLocation);
      grp.products.push(p);
    });

    return Array.from(map.values()).sort(
      (a, b) => a.floor.localeCompare(b.floor) || a.almera.localeCompare(b.almera) || a.rack.localeCompare(b.rack)
    );
  }, [products, customRacks]);

  const floorList = useMemo(() => {
    const base = ['Ground Floor', '1st Floor'];
    const extra = new Set();
    rackGroups.forEach((g) => {
      if (g.floor && !base.includes(g.floor)) extra.add(g.floor);
    });
    return [...base, ...Array.from(extra).sort()];
  }, [rackGroups]);

  // Next global Almera number across all floors (e.g. Ground Floor 1..20 -> 1st Floor starts at Almera 21)
  const nextAlmeraName = useMemo(() => {
    const nums = [];
    const seen = new Set();
    rackGroups.forEach((g) => {
      if (seen.has(g.almera)) return;
      seen.add(g.almera);
      const m = g.almera.match(/(\d+)/);
      if (m) nums.push(Number(m[1]));
    });
    const maxNum = nums.length > 0 ? Math.max(...nums) : seen.size;
    return `Almera ${maxNum + 1}`;
  }, [rackGroups]);

  const almerasOnFloor = useMemo(() => {
    const map = new Map();
    rackGroups
      .filter((g) => g.floor === selectedFloor)
      .forEach((g) => {
        if (!map.has(g.almera)) {
          map.set(g.almera, { almera: g.almera, racks: [], totalItems: 0 });
        }
        const entry = map.get(g.almera);
        entry.racks.push(g);
        entry.totalItems += g.products.reduce((s, p) => s + Number(p.totalQuantity || 0), 0);
      });
    return Array.from(map.values()).sort((a, b) => {
      const na = Number((a.almera.match(/(\d+)/) || [])[1] || 0);
      const nb = Number((b.almera.match(/(\d+)/) || [])[1] || 0);
      return na !== nb ? na - nb : a.almera.localeCompare(b.almera);
    });
  }, [rackGroups, selectedFloor]);

  useEffect(() => {
    if (almerasOnFloor.length === 0) {
      setSelectedAlmera('');
    } else if (!almerasOnFloor.some((a) => a.almera === selectedAlmera)) {
      setSelectedAlmera(almerasOnFloor[0].almera);
    }
  }, [almerasOnFloor, selectedAlmera]);

  const activeAlmeraData = useMemo(
    () => almerasOnFloor.find((a) => a.almera === selectedAlmera) || null,
    [almerasOnFloor, selectedAlmera]
  );

  const openCreateModal = (presetFloor) => {
    setEditingGroup(null);
    setForm({
      floor: typeof presetFloor === 'string' ? presetFloor : selectedFloor,
      almera: nextAlmeraName,
      rackCount: 5,
      rackLocation: '',
      categoryId: '',
    });
    setShowModal(true);
  };

  const openEditModal = (grp) => {
    const oldFloor = grp.floor === 'Unassigned Floor' ? '' : grp.floor;
    const oldRack = grp.rack === 'Unassigned Rack' ? '' : grp.rack;
    const parts = oldRack.split(/\s*-\s*/);
    const hasAlmera = parts.length >= 2 && /^(almera|almirah|alm\b|cabinet)/i.test(parts[0]);
    setEditingGroup({ oldFloor, oldRack, products: grp.products });
    setForm({
      floor: oldFloor,
      almera: hasAlmera ? parts[0].trim() : '',
      rackCount: 1,
      rackLocation: hasAlmera ? parts.slice(1).join(' - ').trim() : oldRack,
      categoryId: '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanFloor = form.floor.trim();
    const cleanAlmera = form.almera.trim();
    setSaving(true);
    setError('');
    try {
      if (editingGroup) {
        const rawRack = form.rackLocation.trim();
        const cleanRack = cleanAlmera && rawRack ? `${cleanAlmera} - ${rawRack}` : rawRack;
        if (!cleanRack) {
          setError('Rack / Shelf name is required');
          setSaving(false);
          return;
        }
        setCustomRacks((prev) => {
          const filtered = prev.filter(
            (r) =>
              !(
                (r.floor || '').toLowerCase() === editingGroup.oldFloor.toLowerCase() &&
                (r.rackLocation || '').toLowerCase() === editingGroup.oldRack.toLowerCase()
              )
          );
          return [...filtered, { floor: cleanFloor, rackLocation: cleanRack }];
        });
        if (editingGroup.products.length > 0) {
          await Promise.all(
            editingGroup.products.map((p) =>
              api.put(`/products/${p._id}`, { floor: cleanFloor, rackLocation: cleanRack })
            )
          );
          await loadData();
        }
      } else {
        if (!cleanAlmera) {
          setError('Almera / Section name is required');
          setSaving(false);
          return;
        }
        const total = Math.min(200, Math.max(1, Number(form.rackCount) || 1));
        const cat = categories.find((c) => String(c._id) === String(form.categoryId));
        setCustomRacks((prev) => {
          const next = [...prev];
          for (let i = 1; i <= total; i += 1) {
            const rackLoc = `${cleanAlmera} - Rack ${i}`;
            const exists = next.some(
              (r) =>
                (r.floor || '').toLowerCase() === cleanFloor.toLowerCase() &&
                (r.rackLocation || '').toLowerCase() === rackLoc.toLowerCase()
            );
            if (!exists) {
              next.push({
                floor: cleanFloor,
                rackLocation: rackLoc,
                categoryId: form.categoryId || '',
                categoryName: cat?.categoryName || '',
              });
            }
          }
          return next;
        });
      }
      setShowModal(false);
      setEditingGroup(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save layout');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGroup = async (grp) => {
    const ok = await confirmAction({
      title: 'Delete Rack Location?',
      text: `Remove "${grp.rack}" on "${grp.floor}"?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    try {
      setCustomRacks((prev) =>
        prev.filter(
          (r) =>
            !(
              (r.floor || '').toLowerCase() === (grp.floor === 'Unassigned Floor' ? '' : grp.floor).toLowerCase() &&
              (r.rackLocation || '').toLowerCase() === (grp.rack === 'Unassigned Rack' ? '' : grp.rack).toLowerCase()
            )
        )
      );
      if (grp.products.length > 0) {
        await Promise.all(
          grp.products.map((p) => api.put(`/products/${p._id}`, { floor: '', rackLocation: '' }))
        );
        await loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete rack');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Store Layout</h2>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary py-2 px-4 text-xs">
          <Plus className="h-4 w-4" /> Add Almera
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Maroon Store Hero Banner (VizTags Theme) */}
      <div className="rounded-2xl bg-gradient-to-br from-[#5A010E] via-[#6B0616] to-[#42010A] text-[#F2E6D4] p-4 sm:p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#F5C542]">
              Store Workspace
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
              Floor &amp; Almera Map
            </h3>
          </div>
          <div className="h-10 w-10 rounded-xl bg-white/10 text-[#F5C542] flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
          <div className="rounded-xl bg-white/10 py-1.5 px-2">
            <strong className="block text-sm font-extrabold text-white">{floorList.length}</strong>
            <span className="text-[10px] text-[#F2E6D4]/80">Floors</span>
          </div>
          <div className="rounded-xl bg-white/10 py-1.5 px-2">
            <strong className="block text-sm font-extrabold text-[#F5C542]">{rackGroups.length}</strong>
            <span className="text-[10px] text-[#F2E6D4]/80">Racks</span>
          </div>
          <div className="rounded-xl bg-white/10 py-1.5 px-2">
            <strong className="block text-sm font-extrabold text-white">{products.length}</strong>
            <span className="text-[10px] text-[#F2E6D4]/80">Products</span>
          </div>
        </div>
      </div>

      {/* Floor Selector Card */}
      <div className="card p-3.5 sm:p-4 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
          Select Floor
        </span>
        <div className="grid grid-cols-2 gap-3">
          {floorList.map((f, idx) => {
            const isSelected = selectedFloor === f;
            const floorRackCount = rackGroups.filter((g) => g.floor === f).length;
            const floorAlmeraCount = new Set(
              rackGroups.filter((g) => g.floor === f).map((g) => g.almera)
            ).size;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFloor(f)}
                className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#5A010E] text-white border-[#5A010E] shadow-md'
                    : 'bg-[#FAF6F0]/70 text-slate-800 border-[#E6DCD0] hover:border-[#5A010E]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${
                      isSelected ? 'bg-[#F5C542] text-[#5A010E]' : 'bg-white text-[#5A010E] border border-[#E6DCD0]'
                    }`}
                  >
                    F{idx + 1}
                  </span>
                  <Building2 className={`h-4 w-4 ${isSelected ? 'text-[#F5C542]' : 'text-[#5A010E]/60'}`} />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold truncate">{f}</p>
                  <p className={`text-[10px] mt-0.5 ${isSelected ? 'text-[#F2E6D4]/80' : 'text-slate-500'}`}>
                    {floorAlmeraCount} Almera • {floorRackCount} Racks
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Separate Almera Selector Card */}
      <div className="card p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Almeras on {selectedFloor}
          </span>
          <span className="text-[10px] font-semibold text-slate-400">
            {almerasOnFloor.length} total
          </span>
        </div>
        {almerasOnFloor.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {almerasOnFloor.map((alm) => {
              const isSelected = selectedAlmera === alm.almera;
              return (
                <button
                  key={alm.almera}
                  type="button"
                  onClick={() => setSelectedAlmera(alm.almera)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#F2E6D4] text-[#5A010E] border-[#5A010E]/45 ring-2 ring-[#5A010E]/15 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-[#FAF6F0]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Archive className="h-3.5 w-3.5 shrink-0 text-[#5A010E]" />
                    <span className="truncate">{alm.almera}</span>
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                      isSelected ? 'bg-[#5A010E] text-[#F2E6D4]' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {alm.racks.length}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAF6F0]/40 p-4 text-center text-xs text-slate-500 space-y-2">
            <p>No almeras assigned on {selectedFloor} yet.</p>
            <button
              type="button"
              onClick={() => openCreateModal(selectedFloor)}
              className="btn-primary py-1.5 px-3.5 text-xs mx-auto"
            >
              <Plus className="h-3.5 w-3.5" /> Add Almera on {selectedFloor}
            </button>
          </div>
        )}
      </div>

      {/* Step 3: Racks & Products inside Selected Almera */}
      {activeAlmeraData && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {selectedFloor} › {activeAlmeraData.almera}
            </p>
            <span className="text-[11px] font-semibold text-[#5A010E]">
              {activeAlmeraData.racks.length} Racks • {activeAlmeraData.totalItems} qty
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeAlmeraData.racks.map((grp) => {
              const isUnassigned = grp.rack === 'Unassigned Rack' && grp.floor === 'Unassigned Floor';
              const totalUnits = grp.products.reduce((s, p) => s + Number(p.totalQuantity || 0), 0);
              return (
                <div key={grp.key} className="card overflow-hidden flex flex-col justify-between">
                  <div className="px-3.5 py-2.5 bg-[#FAF6F0]/80 border-b border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-lg bg-white border border-[#E6DCD0] text-[#5A010E] flex items-center justify-center shrink-0">
                        <Layers className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{grp.rackTitle}</p>
                        <p className="text-[10px] text-slate-500">
                          {grp.products.length} item(s) • <strong className="text-[#5A010E]">{totalUnits} qty</strong>
                        </p>
                      </div>
                    </div>
                    {!isUnassigned && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(grp)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-[#5A010E]"
                          title="Edit"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(grp)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-3">
                    {grp.products.length > 0 ? (
                      <div className="space-y-1.5">
                        {grp.products.map((p) => (
                          <div
                            key={p._id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF6F0]/55 border border-slate-100 px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Package className="h-3.5 w-3.5 text-[#5A010E]/70 shrink-0" />
                              <span className="font-medium text-slate-800 truncate">{p.productName}</span>
                              <span className="font-mono text-[10px] text-slate-400 shrink-0">{p.SKU}</span>
                            </div>
                            <span className="font-bold text-[#5A010E] shrink-0">{p.totalQuantity} qty</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic text-center py-1">
                        Empty rack
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setShowModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Archive className="h-4 w-4 text-[#5A010E]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingGroup ? 'Edit Floor, Almera & Rack' : 'Add Almera'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Floor</label>
                    <input
                      placeholder="e.g., Floor 1, Ground"
                      className="input-field mt-1 text-xs"
                      value={form.floor}
                      onChange={(e) => setForm({ ...form, floor: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Almera / Section *</label>
                    <input
                      required={!editingGroup}
                      placeholder="e.g., Almera 1"
                      className="input-field mt-1 text-xs"
                      value={form.almera}
                      onChange={(e) => setForm({ ...form, almera: e.target.value })}
                    />
                  </div>
                </div>
                {editingGroup ? (
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Rack / Shelf Name *</label>
                    <input
                      required
                      placeholder="e.g., Rack 1"
                      className="input-field mt-1 text-xs"
                      value={form.rackLocation}
                      onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Total Racks *</label>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        required
                        className="input-field mt-1 text-xs"
                        value={form.rackCount}
                        onChange={(e) => setForm({ ...form, rackCount: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Category (Optional)</label>
                      <select
                        className="input-field mt-1 text-xs"
                        value={form.categoryId}
                        onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                      >
                        <option value="">All Categories</option>
                        {categories
                          .filter((c) => !c.parentCategoryId)
                          .map((c) => (
                            <option key={c._id} value={c._id}>{c.categoryName}</option>
                          ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setShowModal(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2 px-4 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save'}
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
