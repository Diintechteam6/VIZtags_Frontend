import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import {
  Layers,
  MapPin,
  Search,
  Plus,
  Package,
  ScanLine,
  Edit2,
  Trash2,
  X,
  Building2,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

const CUSTOM_RACKS_STORAGE_KEY = 'viztags_custom_store_racks';

export default function StoreLayoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isRackView = location.pathname.startsWith('/client/tools/rack');
  const [products, setProducts] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Custom racks created by user (even before products are assigned)
  const [customRacks, setCustomRacks] = useState(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_RACKS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Finder state (Select product or scan EPC)
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const [epcQuery, setEpcQuery] = useState('');
  const [floorFilter, setFloorFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Create / Edit Rack or Assign Product Modal
  const [showRackModal, setShowRackModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null); // { oldFloor, oldRack, products } when renaming/moving an entire rack
  const [rackForm, setRackForm] = useState({
    floor: '',
    rackLocation: '',
    productId: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, tRes] = await Promise.all([
        api.get('/products', { params: { status: 'active' } }),
        api.get('/rfid-tags', { params: { status: 'active' } }),
      ]);
      setProducts(pRes.data.products || []);
      setTags(tRes.data.tags || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load store layout data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_RACKS_STORAGE_KEY, JSON.stringify(customRacks));
    } catch {
      // ignore storage errors
    }
  }, [customRacks]);

  const handleEpcFind = (e) => {
    e.preventDefault();
    const clean = epcQuery.trim().toUpperCase();
    if (!clean) return;
    const matchedTag = tags.find((t) => (t.EPC || '').toUpperCase() === clean);
    if (matchedTag?.productId?._id) {
      setSelectedProductId(matchedTag.productId._id);
      setError('');
    } else if (matchedTag?.productId) {
      setSelectedProductId(String(matchedTag.productId));
      setError('');
    } else {
      setError(`No active product found for RFID Tag: ${clean}`);
    }
  };

  const foundProduct = useMemo(
    () => products.find((p) => p._id === selectedProductId) || null,
    [products, selectedProductId]
  );

  // Unique floors across products + customRacks
  const floorList = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.floor?.trim()) set.add(p.floor.trim());
    });
    customRacks.forEach((r) => {
      if (r.floor?.trim()) set.add(r.floor.trim());
    });
    return Array.from(set).sort();
  }, [products, customRacks]);

  // Group products by Floor -> Rack
  const rackGroups = useMemo(() => {
    const map = new Map();
    const addGroup = (floor, rack) => {
      const f = (floor || '').trim() || 'Unassigned Floor';
      const r = (rack || '').trim() || 'Unassigned Rack';
      const key = `${f}__${r}`;
      if (!map.has(key)) {
        map.set(key, { key, floor: f, rack: r, products: [] });
      }
      return map.get(key);
    };

    customRacks.forEach((cr) => {
      if (cr.rackLocation?.trim()) {
        addGroup(cr.floor, cr.rackLocation);
      }
    });

    products.forEach((p) => {
      const grp = addGroup(p.floor, p.rackLocation);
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
          grp.products.some(
            (p) =>
              (p.productName || '').toLowerCase().includes(q) ||
              (p.SKU || '').toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => {
        if (a.floor === 'Unassigned Floor' && b.floor !== 'Unassigned Floor') return 1;
        if (b.floor === 'Unassigned Floor' && a.floor !== 'Unassigned Floor') return -1;
        const fCmp = a.floor.localeCompare(b.floor);
        return fCmp !== 0 ? fCmp : a.rack.localeCompare(b.rack);
      });
  }, [products, customRacks, floorFilter, search]);

  const openAssignModal = (preset = {}) => {
    setEditingGroup(null);
    setRackForm({
      floor: preset.floor || '',
      rackLocation: preset.rackLocation || '',
      productId: preset.productId || '',
    });
    setShowRackModal(true);
  };

  const openEditGroupModal = (grp) => {
    const oldFloor = grp.floor === 'Unassigned Floor' ? '' : grp.floor;
    const oldRack = grp.rack === 'Unassigned Rack' ? '' : grp.rack;
    setEditingGroup({ oldFloor, oldRack, products: grp.products });
    setRackForm({
      floor: oldFloor,
      rackLocation: oldRack,
      productId: '',
    });
    setShowRackModal(true);
  };

  const handleSaveRack = async (e) => {
    e.preventDefault();
    const cleanFloor = rackForm.floor.trim();
    const cleanRack = rackForm.rackLocation.trim();

    if (!cleanRack) {
      setError('Rack name is required');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (editingGroup) {
        // Rename / move entire rack group & its products
        setCustomRacks((prev) => {
          const filtered = prev.filter(
            (r) =>
              !(
                (r.floor || '').toLowerCase() === editingGroup.oldFloor.toLowerCase() &&
                (r.rackLocation || '').toLowerCase() === editingGroup.oldRack.toLowerCase()
              )
          );
          const exists = filtered.some(
            (r) =>
              (r.floor || '').toLowerCase() === cleanFloor.toLowerCase() &&
              (r.rackLocation || '').toLowerCase() === cleanRack.toLowerCase()
          );
          return exists ? filtered : [...filtered, { floor: cleanFloor, rackLocation: cleanRack }];
        });

        if (editingGroup.products.length > 0) {
          await Promise.all(
            editingGroup.products.map((p) =>
              api.put(`/products/${p._id}`, {
                floor: cleanFloor,
                rackLocation: cleanRack,
              })
            )
          );
          await loadData();
        }
      } else {
        // Create rack definition locally so even empty racks stay visible
        setCustomRacks((prev) => {
          const exists = prev.some(
            (r) =>
              (r.floor || '').toLowerCase() === cleanFloor.toLowerCase() &&
              (r.rackLocation || '').toLowerCase() === cleanRack.toLowerCase()
          );
          if (exists) return prev;
          return [...prev, { floor: cleanFloor, rackLocation: cleanRack }];
        });

        // If a product was selected, update its floor & rackLocation in backend
        if (rackForm.productId) {
          await api.put(`/products/${rackForm.productId}`, {
            floor: cleanFloor,
            rackLocation: cleanRack,
          });
          await loadData();
        }
      }

      setShowRackModal(false);
      setEditingGroup(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save rack location');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRackGroup = async (grp) => {
    const ok = await confirmAction({
      title: `Delete "${grp.rack}"?`,
      text:
        grp.products.length > 0
          ? `This will remove "${grp.rack}" and unassign ${grp.products.length} product(s) from this rack/floor.`
          : `This will remove "${grp.rack}" from Store Layout.`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;

    setError('');
    try {
      const oldFloor = grp.floor === 'Unassigned Floor' ? '' : grp.floor;
      const oldRack = grp.rack === 'Unassigned Rack' ? '' : grp.rack;

      setCustomRacks((prev) =>
        prev.filter(
          (r) =>
            !(
              (r.floor || '').toLowerCase() === oldFloor.toLowerCase() &&
              (r.rackLocation || '').toLowerCase() === oldRack.toLowerCase()
            )
        )
      );

      if (grp.products.length > 0) {
        await Promise.all(
          grp.products.map((p) =>
            api.put(`/products/${p._id}`, {
              floor: '',
              rackLocation: '',
            })
          )
        );
        await loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete rack');
    }
  };

  const handleUnassignProduct = async (p) => {
    const ok = await confirmAction({
      title: `Remove "${p.productName}" from Rack?`,
      text: 'The product will remain in inventory with unassigned floor/rack.',
      confirmText: 'Yes, Remove',
    });
    if (!ok) return;

    setError('');
    try {
      await api.put(`/products/${p._id}`, { floor: '', rackLocation: '' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove product from rack');
    }
  };

  if (loading) return <LoadingSpinner />;

  if (!isRackView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Tools</h1>
          <p className="text-xs text-slate-500">Select a tool below to manage your store operations.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => navigate('/client/tools/rack')}
            className="card p-5 text-left hover:border-[#5A010E]/35 hover:shadow-md transition-all group flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center shrink-0">
                <Layers className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#FAF6F0] border border-[#5A010E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                {rackGroups.length} Rack(s)
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-[#5A010E] transition-colors">
                Rack
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Store Layout — manage floors & racks, locate any product, or scan RFID tags to find their rack.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-[#5A010E]">
              <span>Open Rack Manager</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/client/tools')}
            className="btn-secondary py-1.5 px-3 text-xs shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Tools — Store Layout (Rack)</h1>
            <p className="text-xs text-slate-500">
              Rack & Floor management — create, edit, delete racks and check where each product is placed.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openAssignModal()}
          className="btn-primary text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" /> Create Rack
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Product Location Finder (Select Product OR Scan RFID EPC) */}
      <div className="card p-4 sm:p-5 space-y-4 bg-[#FAF6F0]/60 border-[#5A010E]/15">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#5A010E]" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Find Product Location (Select Product or Scan Tag)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <label className="text-xs font-semibold text-slate-700">Select / Search Product</label>
            <div className="relative mt-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search product by name or SKU..."
                className="input-field pl-9 pr-8 bg-white"
                value={productSearchQuery}
                onFocus={() => setProductDropdownOpen(true)}
                onChange={(e) => {
                  setProductSearchQuery(e.target.value);
                  setProductDropdownOpen(true);
                  if (!e.target.value.trim()) setSelectedProductId('');
                }}
              />
              {(productSearchQuery || selectedProductId) && (
                <button
                  type="button"
                  onClick={() => {
                    setProductSearchQuery('');
                    setSelectedProductId('');
                    setProductDropdownOpen(false);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  title="Clear"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {productDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setProductDropdownOpen(false)}
                />
                <div className="absolute left-0 right-0 mt-1 z-20 rounded-xl border border-slate-200 bg-white shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {products
                    .filter((p) => {
                      const q = productSearchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (p.productName || '').toLowerCase().includes(q) ||
                        (p.SKU || '').toLowerCase().includes(q) ||
                        (p.rackLocation || '').toLowerCase().includes(q) ||
                        (p.floor || '').toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 50)
                    .map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => {
                          setSelectedProductId(p._id);
                          setProductSearchQuery(`${p.productName} (${p.SKU})`);
                          setProductDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-[#FAF6F0] transition-colors ${
                          selectedProductId === p._id ? 'bg-[#FAF6F0]' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.productName}
                              className="h-8 w-8 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Package className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{p.productName}</p>
                            <p className="font-mono text-[10px] text-slate-500">{p.SKU}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-[#5A010E] bg-[#F2E6D4]/70 px-2 py-0.5 rounded shrink-0">
                          {[p.floor, p.rackLocation].filter(Boolean).join(' • ') || 'Unassigned'}
                        </span>
                      </button>
                    ))}
                  {products.filter((p) => {
                    const q = productSearchQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (p.productName || '').toLowerCase().includes(q) ||
                      (p.SKU || '').toLowerCase().includes(q)
                    );
                  }).length === 0 && (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No matching product found.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <form onSubmit={handleEpcFind}>
            <label className="text-xs font-semibold text-slate-700">Or Scan / Paste RFID Tag EPC</label>
            <div className="flex gap-2 mt-1">
              <div className="relative flex-1">
                <ScanLine className="h-4 w-4 text-[#5A010E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Scan or paste EPC..."
                  className="input-field pl-9 font-mono uppercase bg-white"
                  value={epcQuery}
                  onChange={(e) => setEpcQuery(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary px-4 text-xs shrink-0">
                Locate
              </button>
            </div>
          </form>
        </div>

        {foundProduct && (
          <div className="rounded-xl border border-emerald-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5 min-w-0">
              {foundProduct.image ? (
                <img
                  src={foundProduct.image}
                  alt={foundProduct.productName}
                  className="h-14 w-14 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-xl bg-[#FAF6F0] border border-slate-200 flex items-center justify-center text-[#5A010E]/60 shrink-0">
                  <Package className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{foundProduct.productName}</p>
                  <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    {foundProduct.SKU}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    {foundProduct.totalQuantity} units in stock
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#F2E6D4] px-2.5 py-1 font-bold text-[#5A010E]">
                    <Building2 className="h-3.5 w-3.5" />
                    Floor: {foundProduct.floor || 'Not assigned'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 font-bold text-indigo-800">
                    <Layers className="h-3.5 w-3.5" />
                    Rack: {foundProduct.rackLocation || 'Not assigned'}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                openAssignModal({
                  productId: foundProduct._id,
                  floor: foundProduct.floor || '',
                  rackLocation: foundProduct.rackLocation || '',
                })
              }
              className="btn-secondary py-1.5 px-3 text-xs shrink-0"
            >
              <Edit2 className="h-3.5 w-3.5" /> Change Location
            </button>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="card p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by floor, rack, product, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <select
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
          className="input-field sm:w-48"
        >
          <option value="All">All Floors ({floorList.length})</option>
          {floorList.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
          <option value="Unassigned Floor">Unassigned Floor</option>
        </select>
      </div>

      {/* Store Layout Rack Cards */}
      {rackGroups.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rackGroups.map((grp) => {
            const totalUnits = grp.products.reduce((sum, p) => sum + Number(p.totalQuantity || 0), 0);
            const isUnassigned = grp.rack === 'Unassigned Rack' && grp.floor === 'Unassigned Floor';
            return (
              <div key={grp.key} className="card overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-slate-100 bg-[#FAF6F0]/75 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#5A010E] text-[#F2E6D4] px-2.5 py-1 text-xs font-bold">
                      <Layers className="h-3.5 w-3.5" /> {grp.rack}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      <Building2 className="h-3 w-3 text-[#5A010E]" /> {grp.floor}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] text-slate-500 font-semibold mr-1">
                      {grp.products.length} item(s) • <strong className="text-[#5A010E]">{totalUnits} qty</strong>
                    </span>
                    {!isUnassigned && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditGroupModal(grp)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#5A010E]"
                          title="Edit Rack / Floor"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRackGroup(grp)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-rose-600"
                          title="Delete Rack"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {grp.products.length > 0 ? (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {grp.products.map((p) => (
                      <div
                        key={p._id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.productName}
                              className="h-10 w-10 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Package className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{p.productName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{p.SKU}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md mr-1">
                            {p.totalQuantity} qty
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              openAssignModal({
                                productId: p._id,
                                floor: p.floor || '',
                                rackLocation: p.rackLocation || '',
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#5A010E]"
                            title="Edit Product Rack / Floor"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          {!isUnassigned && (
                            <button
                              type="button"
                              onClick={() => handleUnassignProduct(p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Remove from Rack"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-2">
                    <p>No products assigned to this rack yet.</p>
                    <button
                      type="button"
                      onClick={() =>
                        openAssignModal({
                          floor: grp.floor === 'Unassigned Floor' ? '' : grp.floor,
                          rackLocation: grp.rack === 'Unassigned Rack' ? '' : grp.rack,
                        })
                      }
                      className="btn-secondary py-1 px-3 text-[11px] mx-auto"
                    >
                      <Plus className="h-3 w-3" /> Assign Product
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card p-10 text-center text-sm text-slate-500">
          No racks or products found matching your filter.
        </div>
      )}

      {/* Create / Edit Rack & Assign Product Modal */}
      {showRackModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => {
              setShowRackModal(false);
              setEditingGroup(null);
            }}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#5A010E]" />
                  <h2 className="text-base font-bold text-slate-900">
                    {editingGroup ? 'Edit Rack & Floor' : 'Create Rack Product'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowRackModal(false);
                    setEditingGroup(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveRack} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Floor</label>
                  <input
                    placeholder="e.g., Ground Floor, 1st Floor, 2nd Floor"
                    className="input-field mt-1"
                    value={rackForm.floor}
                    onChange={(e) => setRackForm({ ...rackForm, floor: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Rack Name *</label>
                  <input
                    required
                    placeholder="e.g., Rack A-1, Saree Rack 2"
                    className="input-field mt-1"
                    value={rackForm.rackLocation}
                    onChange={(e) => setRackForm({ ...rackForm, rackLocation: e.target.value })}
                  />
                </div>
                {!editingGroup && (
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Assign Product (optional)</label>
                    <select
                      className="input-field mt-1"
                      value={rackForm.productId}
                      onChange={(e) => setRackForm({ ...rackForm, productId: e.target.value })}
                    >
                      <option value="">-- Create empty rack only --</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.productName} ({p.SKU})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setShowRackModal(false);
                      setEditingGroup(null);
                    }}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2 px-5 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Location'}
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
