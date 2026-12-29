import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Eye,
  MapPin,
  Tag,
} from 'lucide-react';

export default function AppProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);

  const [form, setForm] = useState({
    productName: '',
    SKU: '',
    categoryId: '',
    sellingPrice: '',
    totalQuantity: 1,
    floor: '',
    rackLocation: '',
    tagType: 'Passive UHF',
    autoGenerateTag: true,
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
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      productName: '',
      SKU: '',
      categoryId: '',
      sellingPrice: '',
      totalQuantity: 1,
      floor: '',
      rackLocation: '',
      tagType: 'Passive UHF',
      autoGenerateTag: true,
    });
    setShowForm(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      productName: p.productName || '',
      SKU: p.SKU || '',
      categoryId: p.categoryId?._id || p.categoryId || '',
      sellingPrice: p.sellingPrice ?? '',
      totalQuantity: p.totalQuantity ?? 0,
      floor: p.floor || '',
      rackLocation: p.rackLocation || '',
      tagType: p.tagType || 'Passive UHF',
      autoGenerateTag: false,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const sku =
        form.SKU.trim().toUpperCase() ||
        `${form.productName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'PRD'}-${Math.floor(100 + Math.random() * 900)}`;
      const payload = {
        productName: form.productName.trim(),
        SKU: sku,
        categoryId: form.categoryId || undefined,
        sellingPrice: Number(form.sellingPrice) || 0,
        totalQuantity: Number(form.totalQuantity) || 0,
        floor: form.floor.trim(),
        rackLocation: form.rackLocation.trim(),
        tagType: form.tagType,
        autoGenerateTag: !editingId && Boolean(form.autoGenerateTag),
      };
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    const ok = await confirmAction({
      title: 'Delete Product?',
      text: `Delete "${p.productName}" (${p.SKU})?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    try {
      await api.delete(`/products/${p._id}`);
      if (detailProduct?._id === p._id) setDetailProduct(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const filtered = products.filter((p) => {
    if (catFilter && String(p.categoryId?._id || p.categoryId) !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.productName || '').toLowerCase().includes(q) ||
      (p.SKU || '').toLowerCase().includes(q) ||
      (p.rackLocation || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Products ({filtered.length})</h2>
          <p className="text-xs text-slate-500">Add, edit, delete &amp; inspect product details</p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary py-2 px-3.5 text-xs">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="card p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product name, SKU, or rack..."
            className="input-field pl-9 py-2 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field sm:w-44 py-2 text-xs"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories
            .filter((c) => !c.parentCategoryId)
            .map((c) => (
              <option key={c._id} value={c._id}>{c.categoryName}</option>
            ))}
        </select>
      </div>

      {/* Product Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map((p) => (
          <div key={p._id} className="card p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              {p.image ? (
                <img
                  src={p.image}
                  alt={p.productName}
                  className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded-xl bg-[#FAF6F0] border border-[#E6DCD0] flex items-center justify-center text-[#5A010E] shrink-0">
                  <Package className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{p.productName}</h3>
                  <span className="text-xs font-extrabold text-[#5A010E] shrink-0">
                    ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-slate-400">{p.SKU}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                  <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                    {p.totalQuantity} in stock
                  </span>
                  {(p.floor || p.rackLocation) && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF6F0] border border-[#E6DCD0] px-2 py-0.5 font-medium text-slate-700">
                      <MapPin className="h-3 w-3 text-[#5A010E]" />
                      {[p.floor, p.rackLocation].filter(Boolean).join(' • ')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDetailProduct(p)}
                className="text-xs font-semibold text-[#5A010E] inline-flex items-center gap-1 hover:underline"
              >
                <Eye className="h-3.5 w-3.5" /> View Details ({p.activeTags?.length || 0} tags)
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#5A010E]"
                  title="Edit"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full card p-8 text-center text-xs text-slate-500">
            No products found.
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {showForm &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setShowForm(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between shrink-0">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h3>
                <button type="button" onClick={() => setShowForm(false)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Product Name *</label>
                  <input
                    required
                    className="input-field mt-1 text-xs"
                    value={form.productName}
                    onChange={(e) => setForm({ ...form, productName: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">SKU</label>
                    <input
                      placeholder="Auto if blank"
                      className="input-field mt-1 text-xs uppercase"
                      value={form.SKU}
                      onChange={(e) => setForm({ ...form, SKU: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Selling Price (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="input-field mt-1 text-xs"
                      value={form.sellingPrice}
                      onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Category</label>
                    <select
                      className="input-field mt-1 text-xs"
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    >
                      <option value="">Uncategorized</option>
                      {categories
                        .filter((c) => !c.parentCategoryId)
                        .map((c) => (
                          <option key={c._id} value={c._id}>{c.categoryName}</option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Quantity</label>
                    <input
                      type="number"
                      min="0"
                      disabled={Boolean(editingId)}
                      className="input-field mt-1 text-xs disabled:opacity-60"
                      value={form.totalQuantity}
                      onChange={(e) => setForm({ ...form, totalQuantity: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Floor</label>
                    <input
                      placeholder="e.g., Floor 1"
                      className="input-field mt-1 text-xs"
                      value={form.floor}
                      onChange={(e) => setForm({ ...form, floor: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Rack / Almera</label>
                    <input
                      placeholder="e.g., Almera 1 - Rack 2"
                      className="input-field mt-1 text-xs"
                      value={form.rackLocation}
                      onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2 px-4 text-xs">
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Product Detail Modal */}
      {detailProduct &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setDetailProduct(null)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 bg-[#FAF6F0] flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{detailProduct.productName}</h3>
                  <p className="font-mono text-[11px] text-slate-500">{detailProduct.SKU}</p>
                </div>
                <button type="button" onClick={() => setDetailProduct(null)} className="p-1 rounded-lg text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#FAF6F0]/70 p-3">
                    <span className="text-[10px] text-slate-400 block uppercase">Price</span>
                    <strong className="text-sm text-[#5A010E]">
                      ₹{Number(detailProduct.sellingPrice || 0).toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#FAF6F0]/70 p-3">
                    <span className="text-[10px] text-slate-400 block uppercase">Available Stock</span>
                    <strong className="text-sm text-emerald-700">{detailProduct.totalQuantity} units</strong>
                  </div>
                  <div className="rounded-xl bg-[#FAF6F0]/70 p-3 col-span-2">
                    <span className="text-[10px] text-slate-400 block uppercase">Storage Location</span>
                    <strong className="text-slate-800">
                      {[detailProduct.floor, detailProduct.rackLocation].filter(Boolean).join(' • ') || 'Not assigned'}
                    </strong>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-[#5A010E]" /> Active RFID Tags ({detailProduct.activeTags?.length || 0})
                  </p>
                  {(detailProduct.activeTags || []).length > 0 ? (
                    <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {detailProduct.activeTags.map((t) => (
                        <div key={t._id || t.EPC} className="px-3 py-2 flex items-center justify-between">
                          <span className="font-mono font-semibold text-slate-800">{t.EPC}</span>
                          <StatusBadge status={t.status || 'active'} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 italic">No active RFID tags assigned.</p>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
