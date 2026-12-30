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
  Archive,
  MoreVertical,
} from 'lucide-react';

const CUSTOM_RACKS_STORAGE_KEY = 'viztags_custom_store_racks';
const CUSTOM_FLOORS_STORAGE_KEY = 'viztags_custom_store_floors';

const parseAlmeraAndRack = (rackRaw = '') => {
  const raw = String(rackRaw || '').trim();
  if (!raw) return { almera: 'Almera 1', rackTitle: 'Unassigned Rack' };
  const parts = raw.split(/\s*(?:>|\/|\||-|•)\s*/).filter(Boolean);
  if (parts.length >= 2 && /^(almera|almirah|alm\b|cabinet)/i.test(parts[0])) {
    return { almera: parts[0].trim(), rackTitle: parts.slice(1).join(' - ').trim() };
  }
  return { almera: 'Almera 1', rackTitle: raw };
};

export default function StoreLayoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isRackView = location.pathname.startsWith('/client/tools/rack');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Custom floors & racks created by user (even before products are assigned)
  const [customFloors, setCustomFloors] = useState(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_FLOORS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : ['Ground Floor', '1st Floor'];
    } catch {
      return ['Ground Floor', '1st Floor'];
    }
  });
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
  const [selectedFloor, setSelectedFloor] = useState('Ground Floor');
  const [selectedAlmera, setSelectedAlmera] = useState('');
  const [search, setSearch] = useState('');

  // Floor CRUD Modal
  const [showFloorModal, setShowFloorModal] = useState(false);
  const [editingFloorName, setEditingFloorName] = useState('');
  const [floorNameInput, setFloorNameInput] = useState('');

  // Almera / Rack CRUD Modal
  const [showRackModal, setShowRackModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null); // { oldFloor, oldRack, products }
  const [editingAlmera, setEditingAlmera] = useState(null); // { oldFloor, oldAlmera, racks }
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
  const [rackMenu, setRackMenu] = useState(null); // { grp, top, left }

  useEffect(() => {
    if (!rackMenu) return;
    const close = () => setRackMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [rackMenu]);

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

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_FLOORS_STORAGE_KEY, JSON.stringify(customFloors));
    } catch {
      // ignore storage errors
    }
  }, [customFloors]);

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

  // Unique floors across customFloors + products + customRacks
  const floorList = useMemo(() => {
    const set = new Set(customFloors.filter((f) => f && f.trim()));
    products.forEach((p) => {
      if (p.floor?.trim()) set.add(p.floor.trim());
    });
    customRacks.forEach((r) => {
      if (r.floor?.trim()) set.add(r.floor.trim());
    });
    if (set.size === 0) return ['Ground Floor', '1st Floor'];
    return Array.from(set);
  }, [customFloors, products, customRacks]);

  // Group products by Floor -> Almera -> Rack
  const rackGroups = useMemo(() => {
    const map = new Map();
    const addGroup = (floor, rack, meta = {}) => {
      const f = (floor || '').trim() || 'Ground Floor';
      const r = (rack || '').trim() || 'Unassigned Rack';
      const key = `${f.toLowerCase()}__${r.toLowerCase()}`;
      if (!map.has(key)) {
        const { almera, rackTitle } = parseAlmeraAndRack(r);
        map.set(key, {
          key,
          floor: f,
          rack: r,
          almera,
          rackTitle,
          categoryId: meta.categoryId || '',
          categoryName: meta.categoryName || '',
          products: [],
        });
      }
      return map.get(key);
    };

    customRacks.forEach((cr) => {
      if (cr.rackLocation?.trim()) {
        addGroup(cr.floor, cr.rackLocation, cr);
      }
    });

    products.forEach((p) => {
      const grp = addGroup(p.floor, p.rackLocation);
      grp.products.push(p);
    });

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((grp) => {
        if (!q) return true;
        return (
          grp.floor.toLowerCase().includes(q) ||
          grp.almera.toLowerCase().includes(q) ||
          grp.rack.toLowerCase().includes(q) ||
          grp.categoryName.toLowerCase().includes(q) ||
          grp.products.some(
            (p) =>
              (p.productName || '').toLowerCase().includes(q) ||
              (p.SKU || '').toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => a.floor.localeCompare(b.floor) || a.almera.localeCompare(b.almera) || a.rack.localeCompare(b.rack));
  }, [products, customRacks, search]);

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

  useEffect(() => {
    if (floorList.length > 0 && !floorList.includes(selectedFloor)) {
      setSelectedFloor(floorList[0]);
    }
  }, [floorList, selectedFloor]);

  const almerasOnFloor = useMemo(() => {
    const map = new Map();
    rackGroups
      .filter((g) => g.floor === selectedFloor)
      .forEach((g) => {
        if (!map.has(g.almera)) {
          map.set(g.almera, {
            almera: g.almera,
            categoryId: g.categoryId || '',
            categoryName: g.categoryName || '',
            racks: [],
            totalItems: 0,
          });
        }
        const entry = map.get(g.almera);
        if (!entry.categoryName && g.categoryName) {
          entry.categoryId = g.categoryId;
          entry.categoryName = g.categoryName;
        }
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

  // Floor CRUD handlers
  const openCreateFloorModal = () => {
    setEditingFloorName('');
    setFloorNameInput('');
    setShowFloorModal(true);
  };

  const openEditFloorModal = (floorName) => {
    setEditingFloorName(floorName);
    setFloorNameInput(floorName);
    setShowFloorModal(true);
  };

  const handleSaveFloor = async (e) => {
    e.preventDefault();
    const clean = floorNameInput.trim();
    if (!clean) return;
    setSaving(true);
    setError('');
    try {
      if (editingFloorName) {
        setCustomFloors((prev) =>
          Array.from(new Set(prev.map((f) => (f === editingFloorName ? clean : f))))
        );
        setCustomRacks((prev) =>
          prev.map((r) =>
            (r.floor || '').toLowerCase() === editingFloorName.toLowerCase()
              ? { ...r, floor: clean }
              : r
          )
        );
        const toUpdate = products.filter(
          (p) => (p.floor || '').trim().toLowerCase() === editingFloorName.toLowerCase()
        );
        if (toUpdate.length > 0) {
          await Promise.all(
            toUpdate.map((p) => api.put(`/products/${p._id}`, { floor: clean }))
          );
          await loadData();
        }
        if (selectedFloor === editingFloorName) setSelectedFloor(clean);
      } else {
        setCustomFloors((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
        setSelectedFloor(clean);
      }
      setShowFloorModal(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save floor');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFloor = async (floorName) => {
    const affectedProducts = products.filter(
      (p) => (p.floor || '').trim().toLowerCase() === floorName.toLowerCase()
    );
    const ok = await confirmAction({
      title: `Delete "${floorName}"?`,
      text:
        affectedProducts.length > 0
          ? `This will remove "${floorName}", its almeras/racks, and unassign ${affectedProducts.length} product(s).`
          : `This will remove "${floorName}" and all its empty almeras/racks.`,
      confirmText: 'Yes, Delete Floor',
    });
    if (!ok) return;
    setError('');
    try {
      setCustomFloors((prev) => prev.filter((f) => f !== floorName));
      setCustomRacks((prev) =>
        prev.filter((r) => (r.floor || '').toLowerCase() !== floorName.toLowerCase())
      );
      if (affectedProducts.length > 0) {
        await Promise.all(
          affectedProducts.map((p) => api.put(`/products/${p._id}`, { floor: '', rackLocation: '' }))
        );
        await loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete floor');
    }
  };

  // Almera & Rack CRUD handlers
  const openAssignModal = (preset = {}) => {
    setEditingGroup(null);
    setEditingAlmera(null);
    setShowQuickCat(false);
    setRackForm({
      floor: preset.floor || selectedFloor || 'Ground Floor',
      almera: preset.almera || nextAlmeraName,
      rackCount: preset.rackCount || 10,
      rackLocation: preset.rackLocation || '',
      categoryId: preset.categoryId || '',
    });
    setShowRackModal(true);
  };

  const openEditAlmeraModal = (alm) => {
    setEditingGroup(null);
    setEditingAlmera({ oldFloor: selectedFloor, oldAlmera: alm.almera, racks: alm.racks });
    setShowQuickCat(false);
    setRackForm({
      floor: selectedFloor,
      almera: alm.almera,
      rackCount: alm.racks.length,
      rackLocation: '',
      categoryId: alm.categoryId || '',
    });
    setShowRackModal(true);
  };

  const handleDeleteAlmera = async (alm) => {
    const affectedProducts = alm.racks.flatMap((r) => r.products);
    const ok = await confirmAction({
      title: `Delete "${alm.almera}"?`,
      text:
        affectedProducts.length > 0
          ? `Remove "${alm.almera}" (${alm.racks.length} racks) and unassign ${affectedProducts.length} product(s)?`
          : `Remove "${alm.almera}" and its ${alm.racks.length} rack(s)?`,
      confirmText: 'Yes, Delete Almera',
    });
    if (!ok) return;
    setError('');
    try {
      const rackSet = new Set(alm.racks.map((r) => r.rack.toLowerCase()));
      setCustomRacks((prev) =>
        prev.filter(
          (r) =>
            !(
              (r.floor || 'Ground Floor').toLowerCase() === selectedFloor.toLowerCase() &&
              rackSet.has((r.rackLocation || '').toLowerCase())
            )
        )
      );
      if (affectedProducts.length > 0) {
        await Promise.all(
          affectedProducts.map((p) => api.put(`/products/${p._id}`, { floor: '', rackLocation: '' }))
        );
        await loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete almera');
    }
  };

  const openEditGroupModal = (grp) => {
    const oldFloor = grp.floor === 'Unassigned Floor' ? '' : grp.floor;
    const oldRack = grp.rack === 'Unassigned Rack' ? '' : grp.rack;
    setEditingAlmera(null);
    setEditingGroup({ oldFloor, oldRack, products: grp.products });
    setShowQuickCat(false);
    setRackForm({
      floor: oldFloor,
      almera: grp.almera,
      rackCount: 1,
      rackLocation: grp.rackTitle,
      categoryId: grp.categoryId || '',
    });
    setShowRackModal(true);
  };

  const handleQuickAddRackToAlmera = () => {
    if (!activeAlmeraData) return;
    const nums = activeAlmeraData.racks
      .map((r) => Number((r.rackTitle.match(/(\d+)/) || [])[1] || 0))
      .filter(Boolean);
    const nextNum = (nums.length > 0 ? Math.max(...nums) : activeAlmeraData.racks.length) + 1;
    const rackLoc = `${activeAlmeraData.almera} - Rack ${nextNum}`;
    setCustomRacks((prev) => [
      ...prev,
      {
        floor: selectedFloor,
        rackLocation: rackLoc,
        categoryId: activeAlmeraData.categoryId || '',
        categoryName: activeAlmeraData.categoryName || '',
      },
    ]);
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
    const cleanFloor = rackForm.floor.trim() || 'Ground Floor';
    const cleanAlmera = rackForm.almera.trim();
    const catObj = categories.find((c) => String(c._id) === String(rackForm.categoryId));
    const categoryName = catObj?.categoryName || '';

    if (editingAlmera) {
      if (!cleanAlmera) {
        setError('Almera name is required');
        return;
      }
      const targetCount = Math.min(200, Math.max(1, parseInt(rackForm.rackCount, 10) || 1));
      setSaving(true);
      setError('');
      try {
        setCustomFloors((prev) => (prev.includes(cleanFloor) ? prev : [...prev, cleanFloor]));
        const racksToKeep = editingAlmera.racks.slice(0, targetCount);
        const racksToRemove = editingAlmera.racks.slice(targetCount);

        const keepMap = new Map();
        racksToKeep.forEach((r) => {
          keepMap.set(r.rack.toLowerCase(), `${cleanAlmera} - ${r.rackTitle}`);
        });
        const removeSet = new Set(racksToRemove.map((r) => r.rack.toLowerCase()));

        const extraRacks = [];
        if (targetCount > editingAlmera.racks.length) {
          const nums = editingAlmera.racks
            .map((r) => Number((r.rackTitle.match(/(\d+)/) || [])[1] || 0))
            .filter(Boolean);
          let nextNum = (nums.length > 0 ? Math.max(...nums) : editingAlmera.racks.length) + 1;
          const existingSet = new Set(editingAlmera.racks.map((r) => r.rackTitle.toLowerCase()));
          const needed = targetCount - editingAlmera.racks.length;
          for (let i = 0; i < needed; i++) {
            while (existingSet.has(`rack ${nextNum}`)) nextNum++;
            const title = `Rack ${nextNum}`;
            existingSet.add(`rack ${nextNum}`);
            extraRacks.push({
              floor: cleanFloor,
              rackLocation: `${cleanAlmera} - ${title}`,
              categoryId: rackForm.categoryId || '',
              categoryName,
            });
            nextNum++;
          }
        }

        setCustomRacks((prev) => {
          const updated = prev
            .filter((r) => {
              const fMatch = (r.floor || 'Ground Floor').toLowerCase() === editingAlmera.oldFloor.toLowerCase();
              return !(fMatch && removeSet.has((r.rackLocation || '').toLowerCase()));
            })
            .map((r) => {
              const fMatch = (r.floor || 'Ground Floor').toLowerCase() === editingAlmera.oldFloor.toLowerCase();
              const newLoc = keepMap.get((r.rackLocation || '').toLowerCase());
              if (fMatch && newLoc) {
                return {
                  floor: cleanFloor,
                  rackLocation: newLoc,
                  categoryId: rackForm.categoryId || '',
                  categoryName,
                };
              }
              return r;
            });
          return [...updated, ...extraRacks];
        });

        const keepUpdates = racksToKeep.flatMap((r) =>
          r.products.map((p) => ({ p, floor: cleanFloor, rackLocation: `${cleanAlmera} - ${r.rackTitle}` }))
        );
        const removeUpdates = racksToRemove.flatMap((r) =>
          r.products.map((p) => ({ p, floor: '', rackLocation: '' }))
        );
        const allUpdates = [...keepUpdates, ...removeUpdates];
        if (allUpdates.length > 0) {
          await Promise.all(
            allUpdates.map(({ p, floor, rackLocation }) =>
              api.put(`/products/${p._id}`, { floor, rackLocation })
            )
          );
          await loadData();
        }
        setSelectedFloor(cleanFloor);
        setSelectedAlmera(cleanAlmera);
        setShowRackModal(false);
        setEditingAlmera(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to update almera');
      } finally {
        setSaving(false);
      }
      return;
    }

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
        setCustomFloors((prev) => (prev.includes(cleanFloor) ? prev : [...prev, cleanFloor]));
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
          return exists
            ? filtered
            : [...filtered, { floor: cleanFloor, rackLocation: cleanRack, categoryId: rackForm.categoryId || '', categoryName }];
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

    setSaving(true);
    setError('');
    try {
      setCustomFloors((prev) => (prev.includes(cleanFloor) ? prev : [...prev, cleanFloor]));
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
      setSelectedFloor(cleanFloor);
      setSelectedAlmera(cleanAlmera);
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
          <Plus className="h-4 w-4" /> Create Almera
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

      {/* Step 1: Floors (CRUD) */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">1. Floors ({floorList.length})</h2>
            <p className="text-[11px] text-slate-500">Create floors and select a floor to manage its almeras</p>
          </div>
          <button type="button" onClick={openCreateFloorModal} className="btn-secondary py-1.5 px-3 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Floor
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {floorList.map((f, idx) => {
            const isSelected = selectedFloor === f;
            const fRacks = rackGroups.filter((g) => g.floor === f);
            const fAlmeras = new Set(fRacks.map((g) => g.almera)).size;
            return (
              <div
                key={f}
                onClick={() => setSelectedFloor(f)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#5A010E] text-white border-[#5A010E] shadow-md'
                    : 'bg-[#FAF6F0]/70 text-slate-800 border-[#E6DCD0] hover:border-[#5A010E]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${
                      isSelected ? 'bg-[#F5C542] text-[#5A010E]' : 'bg-white text-[#5A010E] border border-[#E6DCD0]'
                    }`}
                  >
                    F{idx + 1}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => openEditFloorModal(f)}
                      className={`p-1 rounded-md ${isSelected ? 'hover:bg-white/15 text-[#F2E6D4]' : 'hover:bg-white text-slate-500'}`}
                      title="Edit Floor"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                    {floorList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFloor(f)}
                        className={`p-1 rounded-md ${isSelected ? 'hover:bg-white/15 text-[#F2E6D4]' : 'hover:bg-rose-50 text-rose-500'}`}
                        title="Delete Floor"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold truncate">{f}</p>
                  <p className={`text-[10px] mt-0.5 ${isSelected ? 'text-[#F2E6D4]/80' : 'text-slate-500'}`}>
                    {fAlmeras} Almera • {fRacks.length} Racks
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 2: Almeras on Selected Floor (CRUD + Category) */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              2. Almeras on {selectedFloor} ({almerasOnFloor.length})
            </h2>
            <p className="text-[11px] text-slate-500">Assign almeras with rack count and product category</p>
          </div>
          <button
            type="button"
            onClick={() => openAssignModal({ floor: selectedFloor, almera: nextAlmeraName })}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Almera
          </button>
        </div>

        {almerasOnFloor.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {almerasOnFloor.map((alm) => {
              const isSelected = selectedAlmera === alm.almera;
              return (
                <div
                  key={alm.almera}
                  onClick={() => setSelectedAlmera(alm.almera)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#F2E6D4] text-[#5A010E] border-[#5A010E]/50 ring-2 ring-[#5A010E]/15 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-[#FAF6F0]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Archive className="h-4 w-4 text-[#5A010E] shrink-0" />
                      <span className="text-xs font-bold truncate">{alm.almera}</span>
                      <span className="rounded-full bg-[#5A010E] text-[#F2E6D4] px-2 py-0.5 text-[10px] font-bold">
                        {alm.racks.length} racks
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">
                      {alm.categoryName ? `Category: ${alm.categoryName}` : 'All Categories'} • {alm.totalItems} qty
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => openEditAlmeraModal(alm)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-[#5A010E]"
                      title="Edit Almera"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAlmera(alm)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600"
                      title="Delete Almera"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAF6F0]/40 p-6 text-center text-xs text-slate-500">
            No almeras assigned on {selectedFloor} yet. Click <strong>+ Add Almera</strong> to create one.
          </div>
        )}
      </div>

      {/* Step 3: Racks inside Selected Almera (CRUD Table) */}
      {activeAlmeraData && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-[#FAF6F0]/60 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Rack
              </h2>
            </div>
            <button
              type="button"
              onClick={handleQuickAddRackToAlmera}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Rack
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF6F0] text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Rack</th>
                  <th className="px-4 py-3 whitespace-nowrap">Category</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3 whitespace-nowrap text-center">Total Qty</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeAlmeraData.racks.map((grp) => {
                  const totalUnits = grp.products.reduce((sum, p) => sum + Number(p.totalQuantity || 0), 0);
                  return (
                    <tr key={grp.key} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A010E] text-[#F2E6D4] px-2.5 py-1 text-xs font-bold">
                          <Layers className="h-3.5 w-3.5" /> {grp.rackTitle}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-md bg-[#FAF6F0] border border-[#E6DCD0] px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {grp.categoryName || activeAlmeraData.categoryName || 'All'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {grp.products.length > 0 ? (
                          <div className="space-y-1.5">
                            {grp.products.map((p) => (
                              <div key={p._id} className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF6F0]/60 border border-slate-100 px-2.5 py-1.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <Package className="h-3.5 w-3.5 text-[#5A010E]/70 shrink-0" />
                                  <span className="font-semibold text-slate-900 truncate">{p.productName}</span>
                                  <span className="font-mono text-[10px] text-slate-400">{p.SKU}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-bold text-[#5A010E] bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px]">
                                    {p.totalQuantity} qty
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUnassignProduct(p)}
                                    className="p-1 rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                    title="Remove from Rack"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Empty rack</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center font-bold text-slate-900">
                        {totalUnits} qty
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (rackMenu?.grp?.key === grp.key) {
                              setRackMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            setRackMenu({
                              grp,
                              top: rect.bottom + 6,
                              left: Math.max(12, rect.right - 144),
                            });
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-[#FAF6F0] hover:text-[#5A010E]"
                          title="Actions"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Floor Modal */}
      {showFloorModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setShowFloorModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-sm overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingFloorName ? 'Edit Floor' : 'Add New Floor'}
                </h3>
                <button type="button" onClick={() => setShowFloorModal(false)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveFloor} className="p-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Floor Name *</label>
                  <input
                    required
                    autoFocus
                    placeholder="e.g., Ground Floor, 1st Floor, 2nd Floor"
                    className="input-field mt-1 text-xs"
                    value={floorNameInput}
                    onChange={(e) => setFloorNameInput(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setShowFloorModal(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2 px-4 text-xs">
                    {saving ? 'Saving...' : 'Save Floor'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {rackMenu &&
        createPortal(
          <div
            style={{ top: rackMenu.top, left: rackMenu.left }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 w-36 rounded-xl bg-white border border-slate-200 shadow-xl py-1 text-xs"
          >
            <button
              type="button"
              onClick={() => {
                const targetGrp = rackMenu.grp;
                setRackMenu(null);
                openEditGroupModal(targetGrp);
              }}
              className="w-full px-3 py-2 text-left font-medium text-slate-700 hover:bg-[#FAF6F0] hover:text-[#5A010E] flex items-center gap-2"
            >
              <Edit2 className="h-3.5 w-3.5" /> Edit Rack
            </button>
            <button
              type="button"
              onClick={() => {
                const targetGrp = rackMenu.grp;
                setRackMenu(null);
                handleDeleteRackGroup(targetGrp);
              }}
              className="w-full px-3 py-2 text-left font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Rack
            </button>
          </div>,
          document.body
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
                    {editingAlmera
                      ? 'Edit Almera & Category'
                      : editingGroup
                      ? 'Edit Rack'
                      : 'Assign Almera & Racks'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowRackModal(false);
                    setEditingGroup(null);
                    setEditingAlmera(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveRack} className="flex-1 overflow-y-auto p-5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Floor *</label>
                    <select
                      required
                      className="input-field mt-1 text-xs"
                      value={rackForm.floor}
                      onChange={(e) => setRackForm({ ...rackForm, floor: e.target.value })}
                    >
                      {floorList.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Almera Name *</label>
                    <input
                      required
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

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">Assign Category</label>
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
