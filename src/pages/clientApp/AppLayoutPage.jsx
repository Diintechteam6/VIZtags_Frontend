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
} from 'lucide-react';

const CUSTOM_RACKS_KEY = 'viztags_custom_store_racks';

export default function AppLayoutPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState('All');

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

  const floorList = useMemo(() => {
    const set = new Set();
    products.forEach((p) => p.floor?.trim() && set.add(p.floor.trim()));
    customRacks.forEach((r) => r.floor?.trim() && set.add(r.floor.trim()));
    return Array.from(set).sort();
  }, [products, customRacks]);

  const rackGroups = useMemo(() => {
    const map = new Map();
    const ensure = (floorRaw, rackRaw, meta = {}) => {
      const floor = floorRaw?.trim() || 'Unassigned Floor';
      const rack = rackRaw?.trim() || 'Unassigned Rack';
      const key = `${floor.toLowerCase()}__${rack.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, { key, floor, rack, categoryName: meta.categoryName || '', products: [] });
      }
      return map.get(key);
    };

    customRacks.forEach((r) => ensure(r.floor, r.rackLocation, r));
    products.forEach((p) => {
      const grp = ensure(p.floor, p.rackLocation);
      grp.products.push(p);
    });

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((grp) => {
        if (floorFilter !== 'All' && grp.floor !== floorFilter) return false;
        if (!q) return true;
        return (
          grp.floor.toLowerCase().includes(q) ||
          grp.rack.toLowerCase().includes(q) ||
          grp.categoryName.toLowerCase().includes(q) ||
          grp.products.some(
            (p) =>
              (p.productName || '').toLowerCase().includes(q) ||
              (p.SKU || '').toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => a.floor.localeCompare(b.floor) || a.rack.localeCompare(b.rack));
  }, [products, customRacks, search, floorFilter]);

  const openCreateModal = () => {
    setEditingGroup(null);
    setForm({ floor: '', almera: '', rackCount: 5, rackLocation: '', categoryId: '' });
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Store Layout</h2>
          <p className="text-xs text-slate-500">Manage floors, almeras, racks &amp; storage locations</p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary py-2 px-3.5 text-xs">
          <Plus className="h-4 w-4" /> Add Almera / Racks
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Search + Floor Filter */}
      <div className="card p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search floor, almera, rack, product..."
            className="input-field pl-9 py-2 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field sm:w-44 py-2 text-xs"
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
        >
          <option value="All">All Floors ({floorList.length})</option>
          {floorList.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
          <option value="Unassigned Floor">Unassigned Floor</option>
        </select>
      </div>

      {/* Layout List */}
      {rackGroups.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {rackGroups.map((grp) => {
            const totalUnits = grp.products.reduce((s, p) => s + Number(p.totalQuantity || 0), 0);
            const isUnassigned = grp.rack === 'Unassigned Rack' && grp.floor === 'Unassigned Floor';
            return (
              <div key={grp.key} className="card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#5A010E] text-[#F2E6D4] px-2.5 py-1 text-xs font-bold">
                        <Layers className="h-3 w-3" /> {grp.rack}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF6F0] border border-[#E6DCD0] px-2 py-1 text-[11px] font-semibold text-slate-700">
                        <Building2 className="h-3 w-3 text-[#5A010E]" /> {grp.floor}
                      </span>
                    </div>
                    {grp.categoryName && (
                      <p className="text-[11px] text-slate-500">Category: {grp.categoryName}</p>
                    )}
                  </div>
                  {!isUnassigned && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(grp)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#5A010E]"
                        title="Edit"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGroup(grp)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {grp.products.length > 0 ? (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    {grp.products.map((p) => (
                      <div key={p._id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Package className="h-3.5 w-3.5 text-[#5A010E]/70 shrink-0" />
                          <span className="font-medium text-slate-800 truncate">{p.productName}</span>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">{p.SKU}</span>
                        </div>
                        <span className="font-bold text-[#5A010E] shrink-0">{p.totalQuantity} qty</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic pt-2 border-t border-slate-100">
                    Empty rack — {totalUnits} units
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card p-8 text-center text-xs text-slate-500 space-y-2">
          <MapPin className="h-7 w-7 mx-auto text-slate-300" />
          <p>No layout locations found. Tap &quot;Add Almera / Racks&quot; to create one.</p>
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
                    {editingGroup ? 'Edit Floor, Almera & Rack' : 'Add Almera & Racks'}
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
