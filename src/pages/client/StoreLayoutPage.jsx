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
  const [categories, setCategories] = useState([]);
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
    almera: '',
    rackCount: 10,
    rackLocation: '',
    categoryId: '',
  });
  const [showQuickCat, setShowQuickCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatSaving, setQuickCatSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, tRes, cRes] = await Promise.all([
        api.get('/products', { params: { status: 'active' } }),
        api.get('/rfid-tags', { params: { status: 'active' } }),
        api.get('/categories'),
      ]);
      setProducts(pRes.data.products || []);
      setTags(tRes.data.tags || []);
      setCategories(cRes.data.categories || []);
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
    setShowQuickCat(false);
    setRackForm({
      floor: preset.floor || '',
      almera: preset.almera || '',
      rackCount: preset.rackCount || 10,
      rackLocation: preset.rackLocation || '',
      categoryId: preset.categoryId || '',
    });
    setShowRackModal(true);
  };

  const openEditGroupModal = (grp) => {
    const oldFloor = grp.floor === 'Unassigned Floor' ? '' : grp.floor;
    const oldRack = grp.rack === 'Unassigned Rack' ? '' : grp.rack;
    const parts = oldRack.split(/\s*-\s*/);
    const parsedAlmera = parts.length >= 2 && /^(almera|almirah|alm\b|cabinet)/i.test(parts[0]) ? parts[0].trim() : '';
    const parsedRack = parsedAlmera ? parts.slice(1).join(' - ').trim() : oldRack;
    setEditingGroup({ oldFloor, oldRack, products: grp.products });
    setShowQuickCat(false);
    setRackForm({
      floor: oldFloor,
      almera: parsedAlmera,
      rackCount: 1,
      rackLocation: parsedRack,
      categoryId: '',
    });
    setShowRackModal(true);
  };

  const handleQuickAddCategory = async () => {
    const name = quickCatName.trim();
    if (!name) return;
    setQuickCatSaving(true);
    setError('');
    try {
      const { data } = await api.post('/categories', { categoryName: name });
      const created = data.category;
      await loadData();
      if (created?._id) setRackForm((prev) => ({ ...prev, categoryId: created._id }));
      setQuickCatName('');
      setShowQuickCat(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add category');
    } finally {
      setQuickCatSaving(false);
    }
  };

  const handleSaveRack = async (e) => {
    e.preventDefault();
    const cleanFloor = rackForm.floor.trim();
    const cleanAlmera = rackForm.almera.trim();

    if (editingGroup) {
      const rawRack = rackForm.rackLocation.trim();
      const cleanRack = cleanAlmera && rawRack ? `${cleanAlmera} - ${rawRack}` : rawRack;
      if (!cleanRack) {
        setError('Rack name is required');
        return;
      }

      setSaving(true);
      setError('');
      try {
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
        setShowRackModal(false);
        setEditingGroup(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to save rack location');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!cleanAlmera) {
      setError('Almera name is required');
      return;
    }
    const totalRacks = Math.min(200, Math.max(1, Number(rackForm.rackCount) || 1));
    const catObj = categories.find((c) => String(c._id) === String(rackForm.categoryId));
    const categoryName = catObj?.categoryName || '';

    setSaving(true);
    setError('');
    try {
      setCustomRacks((prev) => {
        const next = [...prev];
        for (let i = 1; i <= totalRacks; i += 1) {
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
              categoryId: rackForm.categoryId || '',
              categoryName,
            });
          }
        }
        return next;
      });
      setShowRackModal(false);
      setEditingGroup(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save almera & racks');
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

      {/* Store Layout Table */}
      {rackGroups.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF6F0] text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Rack / Almera</th>
                  <th className="px-4 py-3 whitespace-nowrap">Floor</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3 whitespace-nowrap text-center">Total Qty</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rackGroups.map((grp) => {
                  const totalUnits = grp.products.reduce((sum, p) => sum + Number(p.totalQuantity || 0), 0);
                  const isUnassigned = grp.rack === 'Unassigned Rack' && grp.floor === 'Unassigned Floor';
                  return (
                    <tr key={grp.key} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A010E] text-[#F2E6D4] px-2.5 py-1 text-xs font-bold">
                          <Layers className="h-3.5 w-3.5" /> {grp.rack}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                          <Building2 className="h-3 w-3 text-[#5A010E]" /> {grp.floor}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {grp.products.length > 0 ? (
                          <div className="space-y-1.5">
                            {grp.products.map((p) => (
                              <div key={p._id} className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF6F0]/60 border border-slate-100 px-2.5 py-1.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  {p.image ? (
                                    <img
                                      src={p.image}
                                      alt={p.productName}
                                      className="h-7 w-7 rounded-md object-cover border border-slate-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="h-7 w-7 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                                      <Package className="h-3.5 w-3.5" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 truncate">{p.productName}</p>
                                    <p className="font-mono text-[10px] text-slate-400">{p.SKU}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-bold text-[#5A010E] bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px]">
                                    {p.totalQuantity} qty
                                  </span>
                                  {!isUnassigned && (
                                    <button
                                      type="button"
                                      onClick={() => handleUnassignProduct(p)}
                                      className="p-1 rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
                          <span className="text-slate-400 italic">Empty rack (no products assigned)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <span className="font-bold text-slate-900 block">{totalUnits} qty</span>
                        <span className="text-[10px] text-slate-400">{grp.products.length} item(s)</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        {!isUnassigned ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditGroupModal(grp)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-[#FAF6F0] hover:text-[#5A010E]"
                              title="Edit Rack / Floor"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRackGroup(grp)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Rack"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#5A010E]" />
                  <h2 className="text-base font-bold text-slate-900">
                    {editingGroup ? 'Edit Floor, Almera & Rack' : 'Assign Almera & Racks'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowRackModal(false);
                    setEditingGroup(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveRack} className="flex-1 overflow-y-auto p-5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Floor</label>
                    <input
                      placeholder="e.g., Floor 1, Ground"
                      className="input-field mt-1 text-xs"
                      value={rackForm.floor}
                      onChange={(e) => setRackForm({ ...rackForm, floor: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Almera Name *</label>
                    <input
                      required={!editingGroup}
                      placeholder="e.g., Almera 1, A1"
                      className="input-field mt-1 text-xs"
                      value={rackForm.almera}
                      onChange={(e) => setRackForm({ ...rackForm, almera: e.target.value })}
                    />
                  </div>
                  {editingGroup ? (
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Rack Name *</label>
                      <input
                        required
                        placeholder="e.g., Rack 1, Rack 2"
                        className="input-field mt-1 text-xs"
                        value={rackForm.rackLocation}
                        onChange={(e) => setRackForm({ ...rackForm, rackLocation: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Total Racks *</label>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        required
                        placeholder="e.g., 10 or 50"
                        className="input-field mt-1 text-xs"
                        value={rackForm.rackCount}
                        onChange={(e) => setRackForm({ ...rackForm, rackCount: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                {!editingGroup && (
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">Product Category (Optional)</label>
                      <button
                        type="button"
                        onClick={() => setShowQuickCat((v) => !v)}
                        className="text-[11px] font-semibold text-[#5A010E] hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" /> Add Category
                      </button>
                    </div>
                    <select
                      className="input-field mt-1 text-xs"
                      value={rackForm.categoryId}
                      onChange={(e) => setRackForm({ ...rackForm, categoryId: e.target.value })}
                    >
                      <option value="">All Categories ({categories.length})</option>
                      {categories
                        .filter((c) => !c.parentCategoryId)
                        .map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.categoryName}
                          </option>
                        ))}
                    </select>

                    {showQuickCat && (
                      <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#E6DCD0] bg-[#FAF6F0]/70 p-2.5">
                        <input
                          type="text"
                          placeholder="New category name..."
                          className="input-field bg-white py-1.5 text-xs flex-1"
                          value={quickCatName}
                          onChange={(e) => setQuickCatName(e.target.value)}
                        />
                        <button
                          type="button"
                          disabled={quickCatSaving || !quickCatName.trim()}
                          onClick={handleQuickAddCategory}
                          className="btn-primary py-1.5 px-3 text-xs shrink-0"
                        >
                          {quickCatSaving ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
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
                    <CheckCircle2 className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Almera & Racks'}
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
