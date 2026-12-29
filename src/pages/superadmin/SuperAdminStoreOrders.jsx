import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, StatCard } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import {
  Store,
  Search,
  CheckCircle2,
  XCircle,
  PackageCheck,
  Clock,
  MapPin,
  Phone,
  User,
  Plus,
  Edit2,
  Trash2,
  Package,
  ImagePlus,
  X,
  ChevronDown,
  Truck,
} from 'lucide-react';

const STORE_CATEGORY_OPTIONS = [
  { name: 'RFID Tags', image: '/store/tag-hang.jpg' },
  { name: 'UHF Hang Tags', image: '/store/tag-hang.jpg' },
  { name: 'Thermal Sticker Labels', image: '/store/tag-roll.jpg' },
  { name: 'Jewellery Tags', image: '/store/tag-hang.jpg' },
  { name: 'Wash Care / Fabric Tags', image: '/store/tag-hang.jpg' },
  { name: 'Metal / Hard Tags', image: '/store/tag-roll.jpg' },
  { name: 'HF / NFC Tags', image: '/store/tag-hang.jpg' },
  { name: 'RFID Printers', image: '/store/printer-desktop.jpg' },
  { name: 'RFID Scanners', image: '/store/scanner-handheld.jpg' },
  { name: 'Ribbons & Consumables', image: '/store/acc-ribbon.jpg' },
  { name: 'Tagging Guns & Fasteners', image: '/store/acc-tagging-gun.jpg' },
  { name: 'Accessories', image: '/store/acc-tagging-gun.jpg' },
];
const STORE_CATEGORIES = STORE_CATEGORY_OPTIONS.map((c) => c.name);

const STORE_CATEGORY_TREE = {
  'RFID Tags': [
    'RFID Tags',
    'UHF Hang Tags',
    'Thermal Sticker Labels',
    'Jewellery Tags',
    'Wash Care / Fabric Tags',
    'Metal / Hard Tags',
    'HF / NFC Tags',
  ],
  'RFID Printers': ['RFID Printers'],
  'RFID Scanners': ['RFID Scanners'],
  Accessories: ['Ribbons & Consumables', 'Tagging Guns & Fasteners', 'Accessories'],
};

const MAIN_CATEGORIES = ['All', ...Object.keys(STORE_CATEGORY_TREE)];

function fileToCompressedStoreImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxSize = 480;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function SuperAdminStoreOrders() {
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [storeProducts, setStoreProducts] = useState([]);
  const [storeCategories, setStoreCategories] = useState(STORE_CATEGORY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);

  // Store Catalog state
  const [catSearch, setCatSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [subCatFilter, setSubCatFilter] = useState('All');
  const [showProdModal, setShowProdModal] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [editingProd, setEditingProd] = useState(null);
  const [savingProd, setSavingProd] = useState(false);
  const [prodForm, setProdForm] = useState({
    name: '',
    category: 'RFID Tags',
    unitLabel: 'Pack of 500 Tags',
    price: '',
    mrp: '',
    specs: '',
    image: '',
    isActive: true,
  });

  // Store Categories CRUD state
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingStoreCat, setEditingStoreCat] = useState(null);
  const [savingStoreCat, setSavingStoreCat] = useState(false);
  const [storeCatForm, setStoreCatForm] = useState({ name: '', image: '/store/tag-hang.jpg' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, prodRes, catRes] = await Promise.all([
        api.get('/superadmin/store-orders'),
        api.get('/superadmin/store-products'),
        api.get('/superadmin/store-categories'),
      ]);
      setOrders(ordRes.data.orders || []);
      setStoreProducts(prodRes.data.products || []);
      if (Array.isArray(catRes.data?.categories) && catRes.data.categories.length > 0) {
        setStoreCategories(catRes.data.categories);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load store data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (order, nextStatus) => {
    let adminNote = '';
    let extraPayload = {};
    if (nextStatus === 'rejected') {
      const res = await Swal.fire({
        title: `Reject Order ${order.orderNumber}?`,
        input: 'text',
        inputLabel: 'Reason / Note (optional)',
        inputPlaceholder: 'e.g., Out of stock...',
        showCancelButton: true,
        confirmButtonText: 'Reject Order',
        confirmButtonColor: '#e11d48',
      });
      if (!res.isConfirmed) return;
      adminNote = res.value || '';
    } else if (nextStatus === 'shipped') {
      const defaultEst = order.estimatedDelivery
        ? new Date(order.estimatedDelivery).toISOString().slice(0, 10)
        : new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const res = await Swal.fire({
        title: `Ship / Dispatch ${order.orderNumber}`,
        html: `
          <div style="text-align:left;display:flex;flex-direction:column;gap:10px;font-size:13px;">
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Courier / Logistics Partner</label>
              <input id="swal-courier" class="swal2-input" style="margin:0;width:100%;" placeholder="e.g., Delhivery, BlueDart, DTDC" value="${order.courierName || ''}" />
            </div>
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Tracking Number / AWB (min 10 digits)</label>
              <input id="swal-tracking" class="swal2-input" style="margin:0;width:100%;" placeholder="e.g., 1234567890" value="${order.trackingNumber || ''}" />
            </div>
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Expected Delivery Date</label>
              <input id="swal-est-date" type="date" class="swal2-input" style="margin:0;width:100%;" value="${defaultEst}" />
            </div>
            <div>
              <label style="display:block;font-weight:600;margin-bottom:4px;">Dispatch Note (optional)</label>
              <input id="swal-ship-note" class="swal2-input" style="margin:0;width:100%;" placeholder="e.g., Dispatched from Lucknow warehouse" />
            </div>
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Mark Shipped',
        confirmButtonColor: '#5A010E',
        preConfirm: () => {
          const rawTracking = document.getElementById('swal-tracking')?.value?.trim() || '';
          if (rawTracking && rawTracking.length < 10) {
            Swal.showValidationMessage('Tracking ID minimum 10 digits/characters ki honi chahiye');
            return false;
          }
          return {
            courierName: document.getElementById('swal-courier')?.value?.trim() || '',
            trackingNumber: rawTracking || String(Date.now()).slice(-10),
            estimatedDelivery: document.getElementById('swal-est-date')?.value || '',
            adminNote: document.getElementById('swal-ship-note')?.value?.trim() || '',
          };
        },
      });
      if (!res.isConfirmed) return;
      adminNote = res.value?.adminNote || '';
      extraPayload = {
        courierName: res.value?.courierName || '',
        trackingNumber: res.value?.trackingNumber || '',
        estimatedDelivery: res.value?.estimatedDelivery || undefined,
      };
    } else {
      const label = nextStatus === 'accepted' ? 'Accept' : 'Delivered';
      const res = await Swal.fire({
        title: `${label} Order ${order.orderNumber}?`,
        text: `${order.businessName || order.clientId?.businessName} — ₹${Number(order.totalAmount || 0).toLocaleString('en-IN')} (${order.paymentMethod || 'COD'})`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: label,
        confirmButtonColor: '#5A010E',
      });
      if (!res.isConfirmed) return;
    }

    setUpdatingId(order._id);
    setError('');
    try {
      await api.patch(`/superadmin/store-orders/${order._id}/status`, {
        status: nextStatus,
        adminNote,
        ...extraPayload,
      });
      window.dispatchEvent(new Event('viztags-store-orders-updated'));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  const openAddProduct = () => {
    setEditingProd(null);
    setProdForm({
      name: '',
      category: 'RFID Tags',
      unitLabel: 'Pack of 500 Tags',
      price: '',
      mrp: '',
      specs: '',
      image: '',
      isActive: true,
    });
    setShowProdModal(true);
  };

  const openEditProduct = (p) => {
    setEditingProd(p);
    setProdForm({
      name: p.name || '',
      category: p.category || 'RFID Tags',
      unitLabel: p.unitLabel || '',
      price: p.price ?? '',
      mrp: p.mrp ?? '',
      specs: p.specs || '',
      image: p.image || '',
      isActive: p.isActive !== false,
    });
    setShowProdModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProd(true);
    setError('');
    try {
      if (editingProd) {
        await api.put(`/superadmin/store-products/${editingProd._id}`, prodForm);
      } else {
        await api.post('/superadmin/store-products', prodForm);
      }
      setShowProdModal(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save store product');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (p) => {
    const ok = await confirmAction({
      title: 'Delete Store Product?',
      text: `Delete "${p.name}" from VizTags Store?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    setError('');
    try {
      await api.delete(`/superadmin/store-products/${p._id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete store product');
    }
  };

  const handleSaveStoreCategory = async (e) => {
    e.preventDefault();
    if (!storeCatForm.name.trim()) return;
    setSavingStoreCat(true);
    setError('');
    try {
      if (editingStoreCat) {
        await api.put(`/superadmin/store-categories/${editingStoreCat._id}`, storeCatForm);
      } else {
        await api.post('/superadmin/store-categories', storeCatForm);
      }
      setEditingStoreCat(null);
      setStoreCatForm({ name: '', image: '/store/tag-hang.jpg' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save store category');
    } finally {
      setSavingStoreCat(false);
    }
  };

  const handleDeleteStoreCategory = async (cat) => {
    const ok = await confirmAction({
      title: 'Delete Store Category?',
      text: `Delete "${cat.name}"?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    setError('');
    try {
      await api.delete(`/superadmin/store-categories/${cat._id}`);
      if (catFilter === cat.name) setCatFilter('All');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete store category');
    }
  };

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (o.orderNumber || '').toLowerCase().includes(q) ||
      (o.businessName || o.clientId?.businessName || '').toLowerCase().includes(q) ||
      (o.clientId?.ownerName || '').toLowerCase().includes(q) ||
      (o.clientId?.city || '').toLowerCase().includes(q) ||
      (o.clientId?.state || '').toLowerCase().includes(q) ||
      (o.items || []).some((it) => (it.name || '').toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const allCatNames = storeCategories.map((c) => c.name);
  const subCatOptions =
    catFilter === 'All'
      ? ['All', ...allCatNames]
      : [
          'All',
          ...(STORE_CATEGORY_TREE[catFilter] || [catFilter]).filter((sub) =>
            allCatNames.includes(sub)
          ),
        ];

  const filteredCatalog = storeProducts.filter((p) => {
    const allowedCats =
      catFilter === 'All' ? null : STORE_CATEGORY_TREE[catFilter] || [catFilter];
    const matchesCat = !allowedCats || allowedCats.includes(p.category);
    const matchesSubCat = subCatFilter === 'All' || p.category === subCatFilter;
    const q = catSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.specs || '').toLowerCase().includes(q);
    return matchesCat && matchesSubCat && matchesQ;
  });

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const acceptedCount = orders.filter((o) => o.status === 'accepted').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Orders</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={activeTab === 'orders' ? 'btn-primary text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
          >
            <Store className="h-4 w-4" /> Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={activeTab === 'catalog' ? 'btn-primary text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
          >
            <Package className="h-4 w-4" /> Store Catalog ({storeProducts.length})
          </button>
          {activeTab === 'catalog' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingStoreCat(null);
                  setStoreCatForm({ name: '', image: '/store/tag-hang.jpg' });
                  setShowCatModal(true);
                }}
                className="btn-secondary text-xs sm:text-sm"
              >
                Manage Categories ({storeCategories.length})
              </button>
              <button type="button" onClick={openAddProduct} className="btn-primary text-xs sm:text-sm">
                <Plus className="h-4 w-4" /> Add Store Product
              </button>
            </>
          )}
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {activeTab === 'orders' ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard title="Total Orders" value={orders.length} icon={Store} color="oxblood" />
            <StatCard title="Pending" value={pendingCount} icon={Clock} color="amber" />
            <StatCard title="Accepted" value={acceptedCount} icon={CheckCircle2} color="indigo" />
            <StatCard title="Delivered" value={completedCount} icon={PackageCheck} color="emerald" />
          </div>

          <div className="card p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by order #, shop, city, owner, item..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field sm:w-44"
            >
              <option value="all">All Status ({orders.length})</option>
              <option value="pending">Pending ({pendingCount})</option>
              <option value="accepted">Accepted ({acceptedCount})</option>
              <option value="shipped">Shipped ({orders.filter((o) => o.status === 'shipped').length})</option>
              <option value="completed">Delivered ({completedCount})</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="space-y-3">
            {filtered.map((ord) => (
              <div key={ord._id} className="card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#5A010E]">{ord.orderNumber}</span>
                    <StatusBadge status={ord.status === 'completed' ? 'delivered' : ord.status} />
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      {ord.paymentMethod}
                    </span>
                    {ord.clientId?.city && (
                      <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-[10px] font-bold text-[#5A010E]">
                        {ord.clientId.city}
                        {ord.clientId.state ? `, ${ord.clientId.state}` : ''}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">{new Date(ord.createdAt).toLocaleString()}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAF6F0]/70 rounded-xl p-3 border border-slate-100">
                  <div className="space-y-1">
                    <p className="font-bold text-sm text-slate-900">
                      {ord.clientId?.businessName || ord.businessName}
                      {ord.clientId?.ownerName ? ` — Owner: ${ord.clientId.ownerName}` : ''}
                    </p>
                    <p className="text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#5A010E]" /> {ord.deliveryAddress}
                      </span>
                      {ord.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-[#5A010E]" /> {ord.phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-[#5A010E]" /> Area Admin:{' '}
                        <strong>{ord.clientId?.assignedAdminId?.name || 'Unassigned'}</strong>
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase text-slate-400 block">Order Total</span>
                    <span className="text-base font-bold text-[#5A010E]">
                      ₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {(ord.items || []).map((it, idx) => (
                    <div key={idx} className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-800">{it.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {it.category} • Qty: {it.quantity}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900">
                        ₹{Number(it.subtotal || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {(ord.notes || ord.adminNote) && (
                  <div className="text-xs text-slate-600 space-y-0.5">
                    {ord.notes && (
                      <p>
                        <strong>Client Note:</strong> {ord.notes}
                      </p>
                    )}
                    {ord.adminNote && (
                      <p>
                        <strong>Note:</strong> {ord.adminNote}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {ord.processedBy?.name ? `Processed by ${ord.processedBy.name}` : 'Awaiting action'}
                  </span>
                  <div className="flex items-center gap-2">
                    {ord.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={updatingId === ord._id}
                          onClick={() => handleUpdateStatus(ord, 'accepted')}
                          className="btn-primary py-1.5 px-3 text-xs bg-emerald-600 hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === ord._id}
                          onClick={() => handleUpdateStatus(ord, 'rejected')}
                          className="btn-secondary py-1.5 px-3 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {ord.status === 'accepted' && (
                      <button
                        type="button"
                        disabled={updatingId === ord._id}
                        onClick={() => handleUpdateStatus(ord, 'shipped')}
                        className="btn-secondary py-1.5 px-3 text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                      >
                        <Truck className="h-3.5 w-3.5" /> Shipped
                      </button>
                    )}
                    {(ord.status === 'accepted' || ord.status === 'shipped') && (
                      <button
                        type="button"
                        disabled={updatingId === ord._id}
                        onClick={() => handleUpdateStatus(ord, 'completed')}
                        className="btn-primary py-1.5 px-3 text-xs"
                      >
                        <PackageCheck className="h-3.5 w-3.5" /> Delivered
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="card p-10 text-center text-sm text-slate-500">No store orders found.</div>
            )}
          </div>
        </>
      ) : (
        /* Store Catalog CRUD Tab */
        <div className="space-y-4">
          <div className="card p-3 sm:px-4 sm:py-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Left: Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-[#5A010E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search RFID tags, printers, scanners..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  className="input-field h-10 pl-9 pr-9 w-full"
                />
                {catSearch && (
                  <button
                    type="button"
                    onClick={() => setCatSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Right: Category & Sub-Category Filters */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <select
                  value={catFilter}
                  onChange={(e) => {
                    setCatFilter(e.target.value);
                    setSubCatFilter('All');
                  }}
                  className="input-field h-10 w-auto min-w-[165px] bg-white text-xs sm:text-sm font-medium text-slate-700"
                >
                  {MAIN_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>

                <select
                  value={subCatFilter}
                  onChange={(e) => setSubCatFilter(e.target.value)}
                  className="input-field h-10 w-auto min-w-[185px] bg-white text-xs sm:text-sm font-medium text-slate-700"
                >
                  {subCatOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub === 'All' ? 'All Sub-Categories' : sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredCatalog.map((p) => (
              <div key={p._id} className="card overflow-hidden flex flex-col justify-between">
                <div className="h-40 w-full bg-[#FAF6F0] border-b border-slate-100 overflow-hidden relative">
                  {p.image ? (
                    <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-[#5A010E]/30">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                  <span
                    className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                      p.isActive ? 'bg-emerald-600 text-white' : 'bg-slate-600 text-white'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-slate-400">
                      {p.category} • {p.unitLabel}
                    </p>
                    <h3 className="text-[13px] font-bold text-slate-900 line-clamp-2">{p.name}</h3>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{p.specs}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-[#5A010E]">
                        ₹{Number(p.price || 0).toLocaleString('en-IN')}
                      </span>
                      {p.mrp > p.price && (
                        <span className="text-[11px] text-slate-400 line-through ml-1.5">
                          ₹{Number(p.mrp).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        title="Edit"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Store Product Modal */}
      {showProdModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingProd ? 'Edit Store Product' : 'Add Store Product'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowProdModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveProduct} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-700">Product Name *</label>
                      <input
                        required
                        className="input-field mt-1"
                        value={prodForm.name}
                        onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                      />
                    </div>
                    <div className="relative">
                      <label className="text-xs font-medium text-slate-700">Category *</label>
                      <button
                        type="button"
                        onClick={() => setCatDropdownOpen((prev) => !prev)}
                        className="input-field mt-1 flex items-center justify-between gap-2 text-left"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <img
                            src={
                              storeCategories.find((c) => c.name === prodForm.category)?.image ||
                              STORE_CATEGORY_OPTIONS.find((c) => c.name === prodForm.category)?.image ||
                              '/store/tag-hang.jpg'
                            }
                            alt={prodForm.category}
                            className="h-6 w-6 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                          <span className="truncate text-sm text-slate-800">{prodForm.category}</span>
                        </span>
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      </button>
                      {catDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setCatDropdownOpen(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-20 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                            {storeCategories.map((c) => {
                              const selected = prodForm.category === c.name;
                              return (
                                <button
                                  key={c._id || c.name}
                                  type="button"
                                  onClick={() => {
                                    setProdForm({ ...prodForm, category: c.name });
                                    setCatDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left transition-colors ${
                                    selected
                                      ? 'bg-[#5A010E] text-[#F2E6D4] font-semibold'
                                      : 'text-slate-700 hover:bg-[#FAF6F0]'
                                  }`}
                                >
                                  <img
                                    src={c.image || '/store/tag-hang.jpg'}
                                    alt={c.name}
                                    className="h-6 w-6 rounded-md object-cover border border-slate-200 bg-white shrink-0"
                                  />
                                  <span className="truncate">{c.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-700">Pack / Unit Label</label>
                      <input
                        placeholder="e.g., Pack of 500 Tags"
                        className="input-field mt-1"
                        value={prodForm.unitLabel}
                        onChange={(e) => setProdForm({ ...prodForm, unitLabel: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700">Selling Price (₹) *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        className="input-field mt-1"
                        value={prodForm.price}
                        onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700">MRP (₹)</label>
                      <input
                        type="number"
                        min="0"
                        className="input-field mt-1"
                        value={prodForm.mrp}
                        onChange={(e) => setProdForm({ ...prodForm, mrp: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">Specifications / Details</label>
                    <input
                      placeholder="e.g., Passive UHF 860-960 MHz • Printable hang tag"
                      className="input-field mt-1"
                      value={prodForm.specs}
                      onChange={(e) => setProdForm({ ...prodForm, specs: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">Product Image</label>
                    <div className="mt-1 flex items-center gap-3">
                      {prodForm.image ? (
                        <div className="relative h-12 w-12 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                          <img src={prodForm.image} alt="Product" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setProdForm({ ...prodForm, image: '' })}
                            className="absolute top-0.5 right-0.5 rounded-full bg-white/90 p-0.5 text-rose-600 shadow"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-12 w-12 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                          <ImagePlus className="h-4 w-4" />
                        </div>
                      )}
                      <label className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 truncate">
                        <span>{prodForm.image ? 'Change Image' : 'Upload Product Image (PNG/JPG)'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const dataUrl = await fileToCompressedStoreImage(file);
                              setProdForm((prev) => ({ ...prev, image: dataUrl }));
                            } catch (err) {
                              setError(err.message);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
                <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2 shrink-0">
                  <button type="button" onClick={() => setShowProdModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={savingProd} className="btn-primary">
                    {savingProd ? 'Saving...' : editingProd ? 'Save Changes' : 'Add Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Manage Store Categories Modal */}
      {showCatModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h2 className="text-lg font-bold text-slate-900">Manage Store Categories</h2>
                <button
                  type="button"
                  onClick={() => setShowCatModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                <form onSubmit={handleSaveStoreCategory} className="rounded-xl bg-[#FAF6F0]/80 border border-[#5A010E]/15 p-3.5 space-y-3">
                  <p className="text-xs font-bold text-[#5A010E]">
                    {editingStoreCat ? `Edit Category: ${editingStoreCat.name}` : 'Add New Category'}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <input
                      required
                      placeholder="Category name (e.g., Barcode Labels)"
                      className="input-field flex-1 bg-white"
                      value={storeCatForm.name}
                      onChange={(e) => setStoreCatForm({ ...storeCatForm, name: e.target.value })}
                    />
                    <label className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 shrink-0">
                      <img
                        src={storeCatForm.image || '/store/tag-hang.jpg'}
                        alt="Category"
                        className="h-6 w-6 rounded object-cover border border-slate-200"
                      />
                      <span>Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await fileToCompressedStoreImage(file);
                            setStoreCatForm((prev) => ({ ...prev, image: dataUrl }));
                          } catch (err) {
                            setError(err.message);
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex justify-end gap-2">
                    {editingStoreCat && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStoreCat(null);
                          setStoreCatForm({ name: '', image: '/store/tag-hang.jpg' });
                        }}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button type="submit" disabled={savingStoreCat} className="btn-primary py-1.5 px-4 text-xs">
                      {savingStoreCat ? 'Saving...' : editingStoreCat ? 'Save Changes' : 'Add Category'}
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {storeCategories.map((c) => (
                    <div
                      key={c._id || c.name}
                      className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={c.image || '/store/tag-hang.jpg'}
                          alt={c.name}
                          className="h-9 w-9 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <span className="text-sm font-semibold text-slate-900 truncate">{c.name}</span>
                      </div>
                      {c._id && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStoreCat(c);
                              setStoreCatForm({ name: c.name, image: c.image || '/store/tag-hang.jpg' });
                            }}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="Edit"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStoreCategory(c)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex justify-end shrink-0">
                <button type="button" onClick={() => setShowCatModal(false)} className="btn-secondary">
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
