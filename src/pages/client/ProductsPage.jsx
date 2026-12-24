import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { Plus, Search, Archive, FolderPlus, Edit2, QrCode, Printer } from 'lucide-react';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showProdModal, setShowProdModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [qrProduct, setQrProduct] = useState(null);

  const [prodForm, setProdForm] = useState({
    productName: '',
    SKU: '',
    productCode: '',
    categoryId: '',
    subCategoryId: '',
    description: '',
    costPrice: '',
    sellingPrice: '',
    totalQuantity: 0,
    lowStockThreshold: 10,
    rackLocation: '',
    autoGenerateTag: true,
  });

  const [catForm, setCatForm] = useState({ categoryName: '', description: '', parentCategoryId: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([api.get('/products'), api.get('/categories')]);
      setProducts(pRes.data.products);
      setCategories(cRes.data.categories);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNewProduct = () => {
    setEditingId(null);
    setProdForm({
      productName: '',
      SKU: '',
      productCode: '',
      categoryId: '',
      subCategoryId: '',
      description: '',
      costPrice: '',
      sellingPrice: '',
      totalQuantity: 0,
      lowStockThreshold: 10,
      rackLocation: '',
      autoGenerateTag: true,
    });
    setShowProdModal(true);
  };

  const openEditProduct = (p) => {
    setEditingId(p._id);
    setProdForm({
      productName: p.productName,
      SKU: p.SKU,
      productCode: p.productCode || '',
      categoryId: p.categoryId?._id || '',
      subCategoryId: p.subCategoryId?._id || '',
      description: p.description || '',
      costPrice: p.costPrice || '',
      sellingPrice: p.sellingPrice || '',
      totalQuantity: p.totalQuantity,
      lowStockThreshold: p.lowStockThreshold,
      rackLocation: p.rackLocation || '',
      autoGenerateTag: false,
    });
    setShowProdModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, prodForm);
      } else {
        const res = await api.post('/products', prodForm);
        if (res.data?.product) {
          setQrProduct({
            ...res.data.product,
            activeTags: res.data.tag ? [res.data.tag] : [],
          });
        }
      }
      setShowProdModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleArchive = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to archive product');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/categories', catForm);
      setCatForm({ categoryName: '', description: '', parentCategoryId: '' });
      setShowCatModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create category');
    }
  };

  const mainCategories = categories.filter((c) => !c.parentCategoryId);
  const subCategoriesForSelected = categories.filter(
    (c) => (c.parentCategoryId?._id || c.parentCategoryId) === prodForm.categoryId
  );

  const filtered = products
    .filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        p.productName.toLowerCase().includes(q) ||
        p.SKU.toLowerCase().includes(q) ||
        (p.rackLocation || '').toLowerCase().includes(q);
      const matchesCat = !categoryFilter || p.categoryId?._id === categoryFilter;
      return matchesSearch && matchesCat;
    })
    .sort((a, b) => {
      if (sortBy === 'name_asc') return a.productName.localeCompare(b.productName);
      if (sortBy === 'stock_asc') return (a.totalQuantity || 0) - (b.totalQuantity || 0);
      if (sortBy === 'stock_desc') return (b.totalQuantity || 0) - (a.totalQuantity || 0);
      if (sortBy === 'price_desc') return (b.sellingPrice || 0) - (a.sellingPrice || 0);
      if (sortBy === 'rack_asc') return (a.rackLocation || 'zzz').localeCompare(b.rackLocation || 'zzz');
      return 0;
    });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Products & Categories</h1>
          <p className="text-xs sm:text-sm text-slate-500"></p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCatModal(true)}
            className="btn-secondary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
          >
            <FolderPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> New Category
          </button>
          <button
            onClick={openNewProduct}
            className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Add Product
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Categories chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <span
            key={c._id}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
          >
            {c.categoryName}
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
              {c.productCount}
            </span>
          </span>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product, SKU, or rack/box..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field sm:w-44"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field sm:w-44"
          >
            <option value="newest">Sort: Latest</option>
            <option value="name_asc">Name (A → Z)</option>
            <option value="stock_asc">Stock (Low → High)</option>
            <option value="stock_desc">Stock (High → Low)</option>
            <option value="price_desc">Price (High → Low)</option>
            <option value="rack_asc">Rack / Box (A → Z)</option>
          </select>
        </div>
      </div>

      {/* Mobile Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => (
          <div key={p._id} className="card p-4 space-y-3 relative">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-900 truncate">{p.productName}</p>
                {p.description && <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{p.description}</p>}
              </div>
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setOpenActionId((prev) => (prev === p._id ? null : p._id))}
                  className="inline-flex h-8 w-8 flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                  title="Actions"
                >
                  <span className="h-1 w-1 rounded-full bg-slate-700" />
                  <span className="h-1 w-1 rounded-full bg-slate-700" />
                </button>
                {openActionId === p._id && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                    <div className="absolute right-0 top-9 z-20 w-36 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenActionId(null);
                          setQrProduct(p);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                      >
                        <QrCode className="h-3.5 w-3.5" /> Tag & QR
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenActionId(null);
                          openEditProduct(p);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenActionId(null);
                          handleArchive(p._id);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Archive className="h-3.5 w-3.5" /> Archive
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">SKU</span>
                <span className="font-mono font-medium text-slate-800">{p.SKU}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Category</span>
                <span className="font-medium text-slate-800">
                  {p.categoryId?.categoryName || '—'}
                  {p.subCategoryId?.categoryName ? ` › ${p.subCategoryId.categoryName}` : ''}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Price</span>
                <span className="font-semibold text-slate-800">
                  ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Stock</span>
                <span
                  className={`font-semibold ${
                    p.totalQuantity <= p.lowStockThreshold ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {p.totalQuantity}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] uppercase text-slate-400 block">Rack / Box Location</span>
                <span className="font-medium text-slate-800">{p.rackLocation || 'Not assigned'}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] uppercase text-slate-400">RFID Tags</span>
              {p.activeTags?.length > 0 ? (
                <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {p.activeTags.length} Active
                </span>
              ) : (
                <StatusBadge status="untagged" />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Rack / Box</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">RFID Tags</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{p.productName}</p>
                  {p.description && <p className="text-xs text-slate-500 truncate max-w-xs">{p.description}</p>}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">{p.SKU}</td>
                <td className="px-4 py-3 text-xs">
                  {p.rackLocation ? (
                    <span className="inline-flex items-center rounded-md bg-[#F2E6D4]/70 px-2 py-0.5 font-medium text-[#5A010E]">
                      {p.rackLocation}
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {p.categoryId?.categoryName || '—'}
                  {p.subCategoryId?.categoryName && (
                    <span className="block text-[11px] text-slate-400">› {p.subCategoryId.categoryName}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`font-semibold ${
                      p.totalQuantity <= p.lowStockThreshold ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {p.totalQuantity}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {p.activeTags?.length > 0 ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      {p.activeTags.length} Active
                    </span>
                  ) : (
                    <StatusBadge status="untagged" />
                  )}
                </td>
                <td className="px-4 py-3 text-right relative">
                  <button
                    type="button"
                    onClick={() => setOpenActionId((prev) => (prev === p._id ? null : p._id))}
                    className="inline-flex h-8 w-8 flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                    title="Actions"
                  >
                    <span className="h-1 w-1 rounded-full bg-slate-700" />
                    <span className="h-1 w-1 rounded-full bg-slate-700" />
                  </button>

                  {openActionId === p._id && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setOpenActionId(null)}
                      />
                      <div className="absolute right-4 top-11 z-20 w-36 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            setQrProduct(p);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                        >
                          <QrCode className="h-3.5 w-3.5" /> Tag & QR
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            openEditProduct(p);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleArchive(p._id);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </button>
                      </div>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Product Modal */}
      {showProdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h2>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Product Name *</label>
                  <input
                    required
                    className="input-field mt-1"
                    value={prodForm.productName}
                    onChange={(e) => setProdForm({ ...prodForm, productName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">SKU *</label>
                  <input
                    required
                    className="input-field mt-1"
                    value={prodForm.SKU}
                    onChange={(e) => setProdForm({ ...prodForm, SKU: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Category</label>
                  <select
                    className="input-field mt-1"
                    value={prodForm.categoryId}
                    onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value, subCategoryId: '' })}
                  >
                    <option value="">Uncategorized</option>
                    {mainCategories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.categoryName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Sub-Category</label>
                  <select
                    disabled={!prodForm.categoryId}
                    className="input-field mt-1 disabled:opacity-60"
                    value={prodForm.subCategoryId}
                    onChange={(e) => setProdForm({ ...prodForm, subCategoryId: e.target.value })}
                  >
                    <option value="">{prodForm.categoryId ? '-- Optional Sub-Category --' : '-- Select Category First --'}</option>
                    {subCategoriesForSelected.map((sc) => (
                      <option key={sc._id} value={sc._id}>
                        {sc.categoryName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Rack / Box Location</label>
                <input
                  placeholder="e.g., Rack A-1 / Box-04"
                  className="input-field mt-1"
                  value={prodForm.rackLocation}
                  onChange={(e) => setProdForm({ ...prodForm, rackLocation: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Cost Price</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field mt-1"
                    value={prodForm.costPrice}
                    onChange={(e) => setProdForm({ ...prodForm, costPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Selling Price</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field mt-1"
                    value={prodForm.sellingPrice}
                    onChange={(e) => setProdForm({ ...prodForm, sellingPrice: e.target.value })}
                  />
                </div>
                {!editingId && (
                  <div>
                    <label className="text-xs font-medium text-slate-700">Initial Qty</label>
                    <input
                      type="number"
                      min="0"
                      className="input-field mt-1"
                      value={prodForm.totalQuantity}
                      onChange={(e) => setProdForm({ ...prodForm, totalQuantity: Number(e.target.value) })}
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs font-medium text-slate-700">Low Stock Min</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field mt-1"
                    value={prodForm.lowStockThreshold}
                    onChange={(e) => setProdForm({ ...prodForm, lowStockThreshold: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Parent Category (for Sub-Category)</label>
                <select
                  className="input-field mt-1"
                  value={catForm.parentCategoryId}
                  onChange={(e) => setCatForm({ ...catForm, parentCategoryId: e.target.value })}
                >
                  <option value="">-- Main Category (No Parent) --</option>
                  {mainCategories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.categoryName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  className="input-field mt-1"
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                />
              </div>
              {!editingId && (
                <label className="flex items-center gap-2 text-xs font-medium text-[#5A010E] bg-[#F2E6D4]/50 border border-[#5A010E]/15 rounded-xl px-3 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm.autoGenerateTag)}
                    onChange={(e) => setProdForm({ ...prodForm, autoGenerateTag: e.target.checked })}
                    className="h-4 w-4 accent-[#5A010E]"
                  />
                  Auto-generate RFID Tag ID & QR Code on save
                </label>
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowProdModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Create Category</h2>
            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Category Name *</label>
                <input
                  required
                  className="input-field mt-1"
                  value={catForm.categoryName}
                  onChange={(e) => setCatForm({ ...catForm, categoryName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Parent Category (for Sub-Category)</label>
                <select
                  className="input-field mt-1"
                  value={catForm.parentCategoryId}
                  onChange={(e) => setCatForm({ ...catForm, parentCategoryId: e.target.value })}
                >
                  <option value="">-- Main Category (No Parent) --</option>
                  {mainCategories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.categoryName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Description</label>
                <input
                  className="input-field mt-1"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCatModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tag & QR Code Label Preview Modal */}
      {qrProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center space-y-4">
            <h2 className="text-lg font-bold text-slate-900">RFID Tag & QR Label</h2>
            <div className="rounded-xl border-2 border-dashed border-[#5A010E]/30 bg-[#F2E6D4]/25 p-4 space-y-3">
              <div className="flex justify-center bg-white p-3 rounded-lg inline-block mx-auto shadow-xs">
                <QRCodeSVG
                  value={JSON.stringify({
                    sku: qrProduct.SKU,
                    name: qrProduct.productName,
                    epc: qrProduct.activeTags?.[0]?.EPC || 'UNASSIGNED',
                    rack: qrProduct.rackLocation || '',
                    price: qrProduct.sellingPrice || 0,
                  })}
                  size={132}
                />
              </div>
              <div className="text-xs space-y-1">
                <p className="font-bold text-sm text-slate-900">{qrProduct.productName}</p>
                <p className="text-slate-600 font-mono">SKU: {qrProduct.SKU}</p>
                {qrProduct.rackLocation && (
                  <p className="text-[#5A010E] font-semibold">Rack / Box: {qrProduct.rackLocation}</p>
                )}
                <p className="font-bold text-slate-900">
                  ₹{Number(qrProduct.sellingPrice || 0).toLocaleString('en-IN')}
                </p>
                <p className="font-mono text-[11px] bg-white border border-slate-200 rounded px-2 py-1 text-slate-700 break-all">
                  Tag EPC: {qrProduct.activeTags?.[0]?.EPC || 'No Tag Assigned'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setQrProduct(null)} className="btn-secondary">
                Close
              </button>
              <button type="button" onClick={() => window.print()} className="btn-primary">
                <Printer className="h-4 w-4" /> Print Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
