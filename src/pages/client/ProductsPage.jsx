import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { Plus, Search, Archive, FolderPlus, Edit2 } from 'lucide-react';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showProdModal, setShowProdModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);

  const [prodForm, setProdForm] = useState({
    productName: '',
    SKU: '',
    productCode: '',
    categoryId: '',
    description: '',
    costPrice: '',
    sellingPrice: '',
    totalQuantity: 0,
    lowStockThreshold: 10,
  });

  const [catForm, setCatForm] = useState({ categoryName: '', description: '' });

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
      description: '',
      costPrice: '',
      sellingPrice: '',
      totalQuantity: 0,
      lowStockThreshold: 10,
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
      description: p.description || '',
      costPrice: p.costPrice || '',
      sellingPrice: p.sellingPrice || '',
      totalQuantity: p.totalQuantity,
      lowStockThreshold: p.lowStockThreshold,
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
        await api.post('/products', prodForm);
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
      setCatForm({ categoryName: '', description: '' });
      setShowCatModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create category');
    }
  };

  const filtered = products.filter(
    (p) =>
      p.productName.toLowerCase().includes(search.toLowerCase()) ||
      p.SKU.toLowerCase().includes(search.toLowerCase())
  );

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

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search by product name or SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field pl-9"
        />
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
                <span className="font-medium text-slate-800">{p.categoryId?.categoryName || '—'}</span>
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
                <td className="px-4 py-3 text-slate-600">{p.categoryId?.categoryName || '—'}</td>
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
                    onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.categoryName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Product Code</label>
                  <input
                    className="input-field mt-1"
                    value={prodForm.productCode}
                    onChange={(e) => setProdForm({ ...prodForm, productCode: e.target.value })}
                  />
                </div>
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
                <label className="text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  className="input-field mt-1"
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                />
              </div>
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
    </div>
  );
}
