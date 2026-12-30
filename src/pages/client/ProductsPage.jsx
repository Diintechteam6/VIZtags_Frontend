import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Plus, Search, FolderPlus, Edit2, QrCode, Printer, SlidersHorizontal, Trash2, ImagePlus, X, Package, Eye, ArrowLeft, ArrowDownLeft, ArrowUpRight, Loader2, Radio } from 'lucide-react';

const DEFAULT_STORE_TAG_TYPES = [
  {
    name: 'RFID Hang Tag',
    category: 'Apparel & Retail Hang Tags (UHF)',
    tagSize: '50 × 85 mm',
    description: 'Passive UHF 860–960 MHz printable paperboard hang tag with string/loop hole.',
    usage: 'Sarees, garments, kurtas, denim, and showroom apparel.',
    image: '/store/tag-hang.jpg',
  },
  {
    name: 'RFID Sticker Label',
    category: 'Thermal Adhesive Labels (UHF)',
    tagSize: '50 × 25 mm',
    description: 'Self-adhesive printable thermal UHF sticker roll with strong permanent glue.',
    usage: 'Retail boxes, pouches, cosmetics, FMCG packs, and polybags.',
    image: '/store/tag-roll.jpg',
  },
  {
    name: 'RFID Fabric Tag',
    category: 'Textile & Satin Labels (UHF)',
    tagSize: '30 × 70 mm',
    description: 'Soft stitchable satin-weave UHF fabric label, skin-safe and flexible.',
    usage: 'Ethnic wear, shirts, trousers, bedding, and boutique clothing.',
    image: '/store/tag-wash-care.jpg',
  },
  {
    name: 'RFID Washable Tag',
    category: 'Waterproof Washable Tags (UHF)',
    tagSize: '55 × 15 mm',
    description: 'Heat-sealed waterproof nylon/TPU UHF tag built for repeated home & dry-clean washes.',
    usage: 'Uniforms, rental apparel, linens, and reusable textile inventory.',
    image: '/store/tag-wash-care.jpg',
  },
  {
    name: 'RFID Hard Tag',
    category: 'Reusable ABS Hard Tags (UHF)',
    tagSize: '52 × 44 mm',
    description: 'Impact-resistant reusable ABS hard UHF tag with long read range and detachable pin.',
    usage: 'Jackets, blazers, handbags, footwear, and showroom displays.',
    image: '/store/tag-hard-pin.jpg',
  },
  {
    name: 'RFID EAS Tag',
    category: 'Dual-Frequency Anti-Theft Tags (EAS + UHF)',
    tagSize: '48 × 42 mm',
    description: 'Dual-technology UHF RFID + EAS gate-alarm anti-theft hard pin security tag.',
    usage: 'Showroom theft prevention, exit gate alarms, and premium retail.',
    image: '/store/tag-hard-pin.jpg',
  },
  {
    name: 'RFID Jewelry Tag',
    category: 'Micro Jewellery Tags (UHF)',
    tagSize: '26 × 12 mm',
    description: 'Ultra-compact non-adhesive flag UHF inlay safe for delicate gold & diamond finishes.',
    usage: 'Gold necklaces, diamond rings, earrings, bangles, and chains.',
    image: '/store/tag-jewellery-flag.jpg',
  },
  {
    name: 'RFID Laundry Tag',
    category: 'Industrial Laundry Tags (PPS / Silicone UHF)',
    tagSize: '70 × 15 mm',
    description: 'High-temperature silicone/PPS encapsulated UHF tag rated up to 200°C & 200+ wash cycles.',
    usage: 'Hotel linens, hospital uniforms, commercial laundry, and textile rental.',
    image: '/store/tag-wash-care.jpg',
  },
  {
    name: 'Barcode RFID Adhesive Tag',
    category: 'Printable Barcode + RFID Labels (UHF)',
    tagSize: '60 × 30 mm',
    description: 'Printable barcode + QR + UHF RFID adhesive label for hybrid POS & RFID scanning.',
    usage: 'Apparel boxes, barcodes + RFID billing counters, and general retail.',
    image: '/store/barcode-rfid-tag.jpg',
  },
  {
    name: 'UHF Warehouse / Carton Label Roll (75x50mm)',
    category: 'Thermal Adhesive Labels (UHF)',
    tagSize: '75 × 50 mm',
    description: 'Long-range wide-format thermal UHF label for bulk cartons and warehouse pallets.',
    usage: 'Warehouse racks, master cartons, dispatch boxes, and logistics.',
    image: '/store/tag-roll.jpg',
  },
  {
    name: 'Ring & Earring Loop Jewellery RFID Tag',
    category: 'Micro Jewellery Tags (UHF)',
    tagSize: '65 × 12 mm',
    description: 'Micro UHF inlay with tear-proof synthetic loop for narrow rings and earpieces.',
    usage: 'Rings, earrings, nose pins, chains, and delicate ornaments.',
    image: '/store/tag-jewellery-loop.jpg',
  },
  {
    name: 'On-Metal Rugged UHF RFID Tag',
    category: 'On-Metal Industrial Tags (UHF)',
    tagSize: '80 × 25 mm',
    description: 'Anti-metal ferrite-shielded rugged UHF tag that reads reliably on metallic surfaces.',
    usage: 'Metal racks, jewellery trays, electronics, tools, and machinery.',
    image: '/store/tag-on-metal.jpg',
  },
  {
    name: 'HF / NFC Smart Tag Pack',
    category: 'HF / NFC Smart Tags (13.56 MHz)',
    tagSize: '30 × 30 mm',
    description: '13.56 MHz HF/NFC smart tag compatible with smartphones and counter NFC readers.',
    usage: 'Smart product authentication, counter tap, and NFC verification.',
    image: '/store/tag-hf-nfc.jpg',
  },
];

const LEGACY_TAG_NAME_MAP = {
  'uhf saree & apparel hang tag': 'RFID Hang Tag',
  'uhf thermal adhesive sticker roll (50x25mm)': 'RFID Sticker Label',
  'wash care satin fabric rfid tag': 'RFID Fabric Tag',
  'anti-theft hard pin rfid tag (eas + uhf)': 'RFID EAS Tag',
  'jewellery flag rfid tag': 'RFID Jewelry Tag',
};

function fileToCompressedProductImage(file) {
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
        const maxSize = 320;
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

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [createdFilter, setCreatedFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [showProdModal, setShowProdModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [storeTagTypes, setStoreTagTypes] = useState(DEFAULT_STORE_TAG_TYPES);
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isPrintView = location.pathname.endsWith('/print');
  const [labelSize, setLabelSize] = useState(DEFAULT_STORE_TAG_TYPES[0].name);
  const [selectedDetailEpcs, setSelectedDetailEpcs] = useState([]);
  const [stockOp, setStockOp] = useState(null); // { mode: 'in' | 'out', product }
  const [stockInQty, setStockInQty] = useState(1);
  const [stockOutEpcs, setStockOutEpcs] = useState('');
  const [stockInRemarks, setStockInRemarks] = useState('');
  const [stockInSubmitting, setStockInSubmitting] = useState(false);
  const [stockInSuccess, setStockInSuccess] = useState('');
  const [stockOutScanning, setStockOutScanning] = useState(false);
  const [stockOutScanMsg, setStockOutScanMsg] = useState('');
  const [stockOutScanError, setStockOutScanError] = useState('');
  const stockOutEpcRef = useRef(null);

  const openStockInModal = (prod) => {
    setError('');
    setStockInSuccess('');
    setStockOp({ mode: 'in', product: prod });
    setStockInQty(1);
    setStockOutEpcs('');
    setStockInRemarks('');
    setStockOutScanMsg('');
    setStockOutScanError('');
  };

  const openStockOutModal = (prod, preselectedEpcs = []) => {
    setError('');
    setStockInSuccess('');
    const epcArr = Array.isArray(preselectedEpcs) ? preselectedEpcs.filter(Boolean) : [];
    setStockOp({ mode: 'out', product: prod });
    setStockInQty(epcArr.length > 0 ? epcArr.length : 1);
    setStockOutEpcs(epcArr.join(', '));
    setStockInRemarks('');
    setStockOutScanMsg('');
    setStockOutScanError('');
  };

  const handleStockOutScan = async () => {
    if (!stockOp?.product) return;
    const epcList = [
      ...new Set(
        stockOutEpcs
          .split(/[\s,]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      ),
    ];
    if (epcList.length === 0) {
      setStockOutScanError('');
      setStockOutScanMsg('Scanner ready — point your RFID reader at the tag(s) to fill EPC(s).');
      stockOutEpcRef.current?.focus();
      return;
    }
    setStockOutScanning(true);
    setStockOutScanError('');
    setStockOutScanMsg('');
    try {
      const { data } = await api.post('/inventory/stock-out/scan', {
        productId: stockOp.product._id,
        epcs: epcList,
      });
      setStockInQty(data.count);
      setStockOutScanMsg(`Verified ${data.count} active tag(s) ready for Stock Out.`);
    } catch (err) {
      setStockOutScanError(err.response?.data?.message || 'RFID scan verification failed');
    } finally {
      setStockOutScanning(false);
    }
  };

  const handleStockInSubmit = async (e) => {
    e.preventDefault();
    if (!stockOp?.product) return;
    const { mode, product } = stockOp;
    setStockOutScanError('');
    setStockInSubmitting(true);
    setError('');
    try {
      const qty = Math.max(1, Number(stockInQty) || 1);
      if (mode === 'in') {
        await api.post('/inventory/stock-in', {
          productId: product._id,
          quantity: qty,
          remarks: stockInRemarks.trim(),
        });
        setStockOp(null);
        await loadData();
        await Swal.fire({
          icon: 'success',
          title: 'Stock In Successful!',
          text: `+${qty} unit(s) added to ${product.productName}.`,
          confirmButtonColor: '#5A010E',
          confirmButtonText: 'OK',
          timer: 2600,
        });
      } else {
        const epcList = [
          ...new Set(
            stockOutEpcs
              .split(/[\s,]+/)
              .map((s) => s.trim().toUpperCase())
              .filter(Boolean)
          ),
        ];
        if (epcList.length === 0) {
          setStockOutScanError('Please scan or enter RFID EPC(s) to Stock Out.');
          setStockInSubmitting(false);
          stockOutEpcRef.current?.focus();
          return;
        }
        if (epcList.length !== qty) {
          setStockOutScanError(`Scanned EPC count (${epcList.length}) must match Quantity (${qty}).`);
          setStockInSubmitting(false);
          return;
        }
        await api.post('/inventory/stock-out', {
          productId: product._id,
          quantity: qty,
          remarks: stockInRemarks.trim(),
          epcs: epcList,
        });
        setStockOp(null);
        setSelectedDetailEpcs([]);
        await loadData();
        await Swal.fire({
          icon: 'success',
          title: 'Stock Out Successful!',
          text: `-${epcList.length > 0 ? epcList.length : qty} unit(s) removed from ${product.productName}.`,
          confirmButtonColor: '#5A010E',
          confirmButtonText: 'OK',
          timer: 2600,
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || `Stock ${mode === 'in' ? 'In' : 'Out'} failed`);
    } finally {
      setStockInSubmitting(false);
    }
  };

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
    floor: '',
    rackLocation: '',
    image: '',
    tagType: 'Passive UHF',
    autoGenerateTag: true,
  });

  const [catForm, setCatForm] = useState({ categoryName: '', description: '', parentCategoryId: '' });
  const [catMainParentId, setCatMainParentId] = useState('');
  const [catManageSearch, setCatManageSearch] = useState('');
  const [catModalMode, setCatModalMode] = useState('category');
  const [editingCategory, setEditingCategory] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, cRes, storeRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
        api.get('/store/products').catch(() => null),
      ]);
      setProducts(pRes.data.products);
      setCategories(cRes.data.categories);
      const storeProds = storeRes?.data?.products || [];
      const defaultByName = new Map(DEFAULT_STORE_TAG_TYPES.map((t) => [t.name.toLowerCase(), t]));
      const backendOpts = storeProds
        .filter((sp) => {
          const cat = (sp.category || '').toLowerCase();
          const name = (sp.name || '').toLowerCase();
          const isGunOrRibbon = cat.includes('gun') || cat.includes('fastener') || cat.includes('ribbon') || name.includes('gun');
          return !isGunOrRibbon && (cat.includes('tag') || cat.includes('label') || cat.includes('nfc'));
        })
        .map((sp) => {
          const rawName = (sp.name || '').trim();
          const canonicalName = LEGACY_TAG_NAME_MAP[rawName.toLowerCase()] || rawName;
          const preset = defaultByName.get(canonicalName.toLowerCase());
          return {
            name: canonicalName,
            category: preset?.category || sp.category || 'RFID Tags',
            tagSize: preset?.tagSize || sp.tagSize || '',
            description: preset?.description || sp.description || sp.specs || '',
            usage: preset?.usage || sp.usage || '',
            image: preset?.image || sp.image || '/store/tag-hang.jpg',
          };
        })
        .filter((t) => t.name);

      const merged = [...DEFAULT_STORE_TAG_TYPES, ...backendOpts];
      const seen = new Set();
      const uniqueOpts = merged.filter((t) => {
        const key = t.name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setStoreTagTypes(uniqueOpts);
      setLabelSize((prev) => (uniqueOpts.some((t) => t.name === prev) ? prev : uniqueOpts[0].name));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const buildUniqueSku = (catId, subCatId, prodName = '') => {
    const subName = categories.find((c) => c._id === subCatId)?.categoryName || '';
    const catName = categories.find((c) => c._id === catId)?.categoryName || '';
    const source = (subName || catName || prodName || 'PRD').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const prefix = (source.slice(0, 3) || 'PRD').padEnd(3, 'X');
    const existingSkus = new Set(products.map((p) => (p.SKU || '').toUpperCase()));
    let num = products.length + 1;
    let candidate = `${prefix}-${String(num).padStart(3, '0')}`;
    while (existingSkus.has(candidate)) {
      num += 1;
      candidate = `${prefix}-${String(num).padStart(3, '0')}`;
    }
    return candidate;
  };

  const openNewProduct = () => {
    setEditingId(null);
    setSkuManuallyEdited(false);
    setProdForm({
      productName: '',
      SKU: buildUniqueSku('', '', ''),
      productCode: '',
      categoryId: '',
      subCategoryId: '',
      description: '',
      costPrice: '',
      sellingPrice: '',
      totalQuantity: 0,
      lowStockThreshold: 10,
      floor: '',
      rackLocation: '',
      image: '',
      tagType: 'Passive UHF',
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
      floor: p.floor || '',
      rackLocation: p.rackLocation || '',
      image: p.image || '',
      tagType: p.tagType || p.activeTags?.[0]?.tagType || 'Passive UHF',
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
        setShowProdModal(false);
        loadData();
      } else {
        const res = await api.post('/products', prodForm);
        setShowProdModal(false);
        await loadData();
        if (res.data?.product?._id) {
          const createdTags = res.data.tags || (res.data.tag ? [res.data.tag] : []);
          navigate(`/client/products/${res.data.product._id}/print`, {
            state: { epcs: createdTags.map((t) => t.EPC) },
          });
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory._id}`, catForm);
      } else {
        await api.post('/categories', catForm);
      }
      setEditingCategory(null);
      setCatForm({ categoryName: '', description: '', parentCategoryId: '' });
      setShowCatModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save category');
    }
  };

  const getRootCategoryId = (cat) => {
    let curr = cat;
    const seen = new Set();
    while (curr?.parentCategoryId) {
      const pid = curr.parentCategoryId?._id || curr.parentCategoryId;
      if (!pid || seen.has(pid)) break;
      seen.add(pid);
      const parent = categories.find((c) => c._id === pid);
      if (!parent) break;
      curr = parent;
    }
    return curr?._id || '';
  };

  const openEditCategory = (cat) => {
    const parentId = cat.parentCategoryId?._id || cat.parentCategoryId || '';
    const parentObj = parentId ? categories.find((c) => c._id === parentId) : null;
    const rootId = parentObj ? getRootCategoryId(parentObj) : '';
    setEditingCategory(cat);
    setCatMainParentId(rootId);
    setCatForm({
      categoryName: cat.categoryName || '',
      description: cat.description || '',
      parentCategoryId: parentId,
    });
    setCatModalMode(parentId ? 'subcategory' : 'category');
  };

  const handleDeleteCategory = async (cat) => {
    const ok = await confirmAction({
      title: 'Delete Category?',
      text: `Delete "${cat.categoryName}"?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    setError('');
    try {
      await api.delete(`/categories/${cat._id}`);
      if (categoryFilter === cat._id) setCategoryFilter('');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category');
    }
  };

  const handleDeleteProduct = async (prod) => {
    const ok = await confirmAction({
      title: 'Delete Product?',
      text: `Delete "${prod.productName}" (${prod.SKU})?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    setError('');
    try {
      await api.delete(`/products/${prod._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const mainCategories = categories.filter((c) => !c.parentCategoryId);

  const getCategoryPath = (cat) => {
    if (!cat) return '';
    const parts = [cat.categoryName];
    let curr = cat;
    const seen = new Set([cat._id]);
    while (curr?.parentCategoryId) {
      const pid = curr.parentCategoryId?._id || curr.parentCategoryId;
      if (!pid || seen.has(pid)) break;
      seen.add(pid);
      const parent = categories.find((c) => c._id === pid);
      if (!parent) break;
      parts.unshift(parent.categoryName);
      curr = parent;
    }
    return parts.join(' › ');
  };

  const isDescendantOf = (cat, ancestorId) => {
    let curr = cat;
    const seen = new Set();
    while (curr?.parentCategoryId) {
      const pid = curr.parentCategoryId?._id || curr.parentCategoryId;
      if (!pid || seen.has(pid)) return false;
      if (pid === ancestorId) return true;
      seen.add(pid);
      curr = categories.find((c) => c._id === pid);
    }
    return false;
  };

  const subCategoriesForSelected = prodForm.categoryId
    ? categories.filter((c) => isDescendantOf(c, prodForm.categoryId))
    : [];

  const openAddSubCategory = (parentCat) => {
    setEditingCategory(null);
    const rootId = parentCat ? getRootCategoryId(parentCat) : '';
    setCatMainParentId(rootId);
    setCatForm({
      categoryName: '',
      description: '',
      parentCategoryId: parentCat?._id || '',
    });
    setCatModalMode('subcategory');
  };

  const filtered = products
    .filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        p.productName.toLowerCase().includes(q) ||
        p.SKU.toLowerCase().includes(q) ||
        (p.rackLocation || '').toLowerCase().includes(q);
      const matchesCat =
        !categoryFilter ||
        p.categoryId?._id === categoryFilter ||
        p.subCategoryId?._id === categoryFilter;
      let matchesCreated = true;
      if (createdFilter !== 'all' && p.createdAt) {
        const createdTime = new Date(p.createdAt).getTime();
        const now = new Date();
        if (createdFilter === 'today') {
          const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          matchesCreated = createdTime >= startOfDay;
        } else if (createdFilter === '7d') {
          matchesCreated = createdTime >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
        } else if (createdFilter === '30d') {
          matchesCreated = createdTime >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
        }
      }
      return matchesSearch && matchesCat && matchesCreated;
    })
    .sort((a, b) => {
      if (sortBy === 'name_asc') return a.productName.localeCompare(b.productName);
      if (sortBy === 'stock_asc') return (a.totalQuantity || 0) - (b.totalQuantity || 0);
      if (sortBy === 'stock_desc') return (b.totalQuantity || 0) - (a.totalQuantity || 0);
      if (sortBy === 'price_desc') return (b.sellingPrice || 0) - (a.sellingPrice || 0);
      if (sortBy === 'rack_asc') return (a.rackLocation || 'zzz').localeCompare(b.rackLocation || 'zzz');
      return 0;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Products</h1>
          <p className="text-xs sm:text-sm text-slate-500"></p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditingCategory(null);
              setCatMainParentId('');
              setCatManageSearch('');
              setCatForm({ categoryName: '', description: '', parentCategoryId: '' });
              setCatModalMode('category');
              setShowCatModal(true);
            }}
            className="btn-secondary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
          >
            <FolderPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Categories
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

      {productId && isPrintView ? (() => {
        const baseProduct = products.find((p) => p._id === productId);
        if (!baseProduct) {
          return (
            <div className="card p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">Product not found.</p>
              <button type="button" onClick={() => navigate('/client/products')} className="btn-secondary mx-auto">
                <ArrowLeft className="h-4 w-4" /> Back to Products
              </button>
            </div>
          );
        }
        const selectedEpcs = Array.isArray(location.state?.epcs) ? location.state.epcs : null;
        const filteredTags =
          selectedEpcs && selectedEpcs.length > 0
            ? (baseProduct.activeTags || []).filter((t) => selectedEpcs.includes(t.EPC))
            : baseProduct.activeTags || [];
        const qrProduct = { ...baseProduct, activeTags: filteredTags };
        const selectedTagObj =
          storeTagTypes.find((t) => t.name === labelSize) || storeTagTypes[0];

        return (
          <div className="space-y-4">
            {/* Full-Page Header */}
            <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => navigate(`/client/products/${productId}`)}
                  className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    {qrProduct.productName}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono">
                    SKU: {qrProduct.SKU}
                    {qrProduct.rackLocation ? ` • ${qrProduct.rackLocation}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={labelSize}
                  onChange={(e) => setLabelSize(e.target.value)}
                  className="input-field py-1.5 px-2.5 text-xs w-auto max-w-[240px]"
                  title="Select Store Tag Type"
                >
                  {storeTagTypes.map((tagOpt) => (
                    <option key={tagOpt.name} value={tagOpt.name}>
                      {tagOpt.name}
                    </option>
                  ))}
                </select>
                <span className="inline-flex items-center rounded-full bg-[#F2E6D4] px-3 py-1 text-xs font-bold text-[#5A010E] shrink-0">
                  {qrProduct.activeTags?.length || 0} {qrProduct.activeTags?.length === 1 ? 'Label' : 'Labels'}
                </span>
                <button type="button" onClick={() => window.print()} className="btn-primary py-1.5 px-4 text-xs">
                  <Printer className="h-4 w-4" /> Print {qrProduct.activeTags?.length > 1 ? 'All Labels' : 'Label'}
                </button>
              </div>
            </div>

            {/* Selected Store Tag Specs Strip */}
            <div className="card bg-[#FAF6F0] border-[#5A010E]/15 p-4 flex items-start gap-3">
              {selectedTagObj?.image && (
                <img
                  src={selectedTagObj.image}
                  alt={selectedTagObj.name}
                  className="h-12 w-12 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[#5A010E]">
                    {selectedTagObj?.name || labelSize}
                  </p>
                  {selectedTagObj?.category && (
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {selectedTagObj.category}
                    </span>
                  )}
                  {selectedTagObj?.tagSize && (
                    <span className="rounded-md bg-[#5A010E] text-[#F2E6D4] px-2 py-0.5 text-[10px] font-bold">
                      {selectedTagObj.tagSize}
                    </span>
                  )}
                </div>
                {selectedTagObj?.usage && (
                  <p className="text-[11px] text-slate-500">
                    <strong className="text-slate-700">Usage:</strong> {selectedTagObj.usage}
                  </p>
                )}
              </div>
            </div>

            <style>{`
              @media print {
                body * {
                  visibility: hidden !important;
                }
                #rfid-tags-print-area,
                #rfid-tags-print-area * {
                  visibility: visible !important;
                }
                #rfid-tags-print-area {
                  position: fixed !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  max-height: none !important;
                  overflow: visible !important;
                  padding: 8px !important;
                  background: #ffffff !important;
                }
              }
            `}</style>

            <div className="card p-4 sm:p-5">
              <div
                id="rfid-tags-print-area"
                className={
                  (qrProduct.activeTags?.length || 0) > 1
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                    : 'max-w-sm mx-auto space-y-3'
                }
              >
                {(qrProduct.activeTags?.length > 0
                  ? qrProduct.activeTags
                  : [{ _id: 'none', EPC: 'No Tag Assigned' }]
                ).map((tag, idx, arr) => {
                  const lowerType = labelSize.toLowerCase();
                  const qrValue = JSON.stringify({
                    sku: qrProduct.SKU,
                    name: qrProduct.productName,
                    epc: tag.EPC,
                    rack: qrProduct.rackLocation || '',
                    price: qrProduct.sellingPrice || 0,
                    tagType: labelSize,
                  });
                  const priceStr = `₹${Number(qrProduct.sellingPrice || 0).toLocaleString('en-IN')}`;
                  const isJewellery =
                    lowerType.includes('jewellery') || lowerType.includes('jewelry') || lowerType.includes('flag') || lowerType.includes('loop');
                  const isBarcode = lowerType.includes('barcode');
                  const isHangOrFabric =
                    lowerType.includes('hang') || lowerType.includes('wash') || lowerType.includes('fabric') || lowerType.includes('laundry');
                  const isCarton = lowerType.includes('carton') || lowerType.includes('warehouse');

                  if (isJewellery) {
                    return (
                      <div
                        key={tag._id || idx}
                        className="rounded-xl border border-dashed border-[#5A010E]/35 bg-[#FAF6F0] p-2.5 flex items-center gap-2.5"
                      >
                        <div className="bg-white p-1.5 rounded-lg border border-slate-200 shrink-0">
                          <QRCodeSVG value={qrValue} size={56} />
                        </div>
                        <div className="flex-1 min-w-0 text-left space-y-0.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold text-[#5A010E] bg-[#F2E6D4] px-1.5 py-0.5 rounded">
                              {arr.length > 1 ? `#${idx + 1}` : qrProduct.SKU}
                            </span>
                            <span className="text-xs font-extrabold text-slate-900">{priceStr}</span>
                          </div>
                          <p className="text-[11px] font-bold text-slate-900 truncate">{qrProduct.productName}</p>
                          <p className="font-mono text-[9px] text-slate-600 truncate">{tag.EPC}</p>
                        </div>
                        <div className="w-5 h-1.5 rounded-full bg-slate-300/80 shrink-0" title="Tag Tail / Loop" />
                      </div>
                    );
                  }

                  if (isBarcode) {
                    return (
                      <div
                        key={tag._id || idx}
                        className="rounded-xl border border-slate-300 bg-white p-3 flex items-center gap-3 shadow-2xs"
                      >
                        <div className="p-1 rounded-md border border-slate-200 shrink-0">
                          <QRCodeSVG value={qrValue} size={64} />
                        </div>
                        <div className="flex-1 min-w-0 text-left space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 truncate">{qrProduct.productName}</p>
                            <span className="text-xs font-extrabold text-[#5A010E] shrink-0">{priceStr}</span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            SKU: {qrProduct.SKU}
                            {qrProduct.rackLocation ? ` • ${qrProduct.rackLocation}` : ''}
                          </p>
                          <div className="h-3.5 w-full rounded-sm bg-[repeating-linear-gradient(90deg,#1e293b_0px,#1e293b_2px,transparent_2px,transparent_4px)] opacity-80" />
                          <p className="font-mono text-[9px] text-slate-600 truncate">{tag.EPC}</p>
                        </div>
                      </div>
                    );
                  }

                  if (isHangOrFabric) {
                    return (
                      <div
                        key={tag._id || idx}
                        className="rounded-xl border border-dashed border-[#5A010E]/35 bg-[#FAF6F0] p-3 flex flex-col items-center text-center gap-2 max-w-[220px] mx-auto w-full"
                      >
                        <div className="h-3 w-3 rounded-full border-2 border-[#5A010E]/40 bg-white" title="Tag Hole" />
                        <div className="w-full flex items-center justify-between text-[10px]">
                          <span className="font-bold text-[#5A010E]">{qrProduct.SKU}</span>
                          <span className="font-extrabold text-slate-900 text-xs">{priceStr}</span>
                        </div>
                        <div className="bg-white p-1.5 rounded-lg border border-slate-200">
                          <QRCodeSVG value={qrValue} size={76} />
                        </div>
                        <p className="font-bold text-xs text-slate-900 truncate w-full">{qrProduct.productName}</p>
                        {qrProduct.rackLocation && (
                          <p className="text-[10px] font-semibold text-[#5A010E] truncate w-full">
                            {qrProduct.rackLocation}
                          </p>
                        )}
                        <p className="font-mono text-[9px] bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 w-full truncate">
                          {tag.EPC}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={tag._id || idx}
                      className="rounded-xl border border-dashed border-[#5A010E]/35 bg-[#FAF6F0] p-3 flex items-center gap-3"
                    >
                      <div className="bg-white p-1.5 rounded-lg border border-slate-200 shrink-0">
                        <QRCodeSVG value={qrValue} size={isCarton ? 84 : 72} />
                      </div>
                      <div className="flex-1 min-w-0 text-left space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#5A010E] px-2 py-0.5 text-[10px] font-bold text-[#F5C542]">
                            {arr.length > 1 ? `Piece ${idx + 1}/${arr.length}` : qrProduct.SKU}
                          </span>
                          <span className="font-extrabold text-slate-900 text-xs">{priceStr}</span>
                        </div>
                        <p className="font-bold text-xs text-slate-900 truncate">{qrProduct.productName}</p>
                        {qrProduct.rackLocation && (
                          <p className="text-[10px] font-semibold text-[#5A010E] truncate">
                            {qrProduct.rackLocation}
                          </p>
                        )}
                        <p className="font-mono text-[9px] bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 truncate">
                          {tag.EPC}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })() : productId ? (() => {
        const detailProduct = products.find((p) => p._id === productId);
        const sortedDetailTags = [...(detailProduct?.activeTags || [])]
          .map((tag, origIdx) => ({ tag, pieceNum: origIdx + 1 }))
          .sort((a, b) => {
            const timeDiff =
              new Date(b.tag.assignedAt || b.tag.createdAt || 0).getTime() -
              new Date(a.tag.assignedAt || a.tag.createdAt || 0).getTime();
            return timeDiff !== 0 ? timeDiff : b.pieceNum - a.pieceNum;
          });
        if (!detailProduct) {
          return (
            <div className="card p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">Product not found.</p>
              <button type="button" onClick={() => navigate('/client/products')} className="btn-secondary mx-auto">
                <ArrowLeft className="h-4 w-4" /> Back to Products
              </button>
            </div>
          );
        }
        return (
          <div className="space-y-4">
            <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => navigate('/client/products')}
                  className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                {detailProduct.image ? (
                  <img
                    src={detailProduct.image}
                    alt={detailProduct.productName}
                    className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-xl bg-[#FAF6F0] border border-slate-200 flex items-center justify-center text-[#5A010E]/60 shrink-0">
                    <Package className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900 truncate">{detailProduct.productName}</h2>
                  <p className="text-xs font-mono text-slate-500">
                    SKU: {detailProduct.SKU}
                    {detailProduct.rackLocation ? ` • ${detailProduct.rackLocation}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => openStockInModal(detailProduct)}
                  className="btn-secondary py-2 px-3.5 text-xs inline-flex items-center gap-1.5"
                >
                  <ArrowDownLeft className="h-3.5 w-3.5" /> Stock In
                </button>
                <button
                  type="button"
                  disabled={(detailProduct.totalQuantity || 0) <= 0}
                  onClick={() => openStockOutModal(detailProduct, selectedDetailEpcs)}
                  className="btn-secondary py-2 px-3.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" /> Stock Out
                </button>
                {(detailProduct.activeTags?.length || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const tagsToPrint =
                        selectedDetailEpcs.length > 0
                          ? detailProduct.activeTags.filter((t) => selectedDetailEpcs.includes(t.EPC))
                          : detailProduct.activeTags;
                      navigate(`/client/products/${detailProduct._id}/print`, {
                        state: { epcs: tagsToPrint.map((t) => t.EPC) },
                      });
                    }}
                    className="btn-primary py-2 px-4 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />{' '}
                    {selectedDetailEpcs.length > 0
                      ? `Print (${selectedDetailEpcs.length})`
                      : `Print (${detailProduct.activeTags.length})`}
                  </button>
                )}
              </div>
            </div>

            {stockInSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
                <span>{stockInSuccess}</span>
                <button type="button" onClick={() => setStockInSuccess('')} className="text-emerald-700 hover:text-emerald-900">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="card p-3.5">
                <span className="text-[10px] uppercase text-slate-400 block">Category</span>
                <span className="font-semibold text-slate-800">
                  {detailProduct.categoryId?.categoryName || 'Uncategorized'}
                  {detailProduct.subCategoryId?.categoryName ? ` › ${detailProduct.subCategoryId.categoryName}` : ''}
                </span>
              </div>
              <div className="card p-3.5">
                <span className="text-[10px] uppercase text-slate-400 block">Selling Price</span>
                <span className="font-bold text-[#5A010E] text-sm">
                  ₹{Number(detailProduct.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="card p-3.5">
                <span className="text-[10px] uppercase text-slate-400 block">Stock / Sold / Returned</span>
                <span className="font-semibold text-slate-800 block">
                  {detailProduct.totalQuantity} units (Min: {detailProduct.lowStockThreshold})
                </span>
                <span className="text-[11px] text-slate-500">
                  Sold: {detailProduct.soldQuantity || 0} • Returned: {detailProduct.returnedQuantity || 0}
                </span>
              </div>
              <div className="card p-3.5">
                <span className="text-[10px] uppercase text-slate-400 block">Tag Type</span>
                <span className="font-semibold text-slate-800">
                  {detailProduct.tagType || detailProduct.activeTags?.[0]?.tagType || 'Passive UHF'}
                </span>
              </div>
            </div>

            <div className="card overflow-hidden">
              {(detailProduct.activeTags?.length || 0) > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF6F0] text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3 w-12">
                          <input
                            type="checkbox"
                            checked={
                              detailProduct.activeTags.length > 0 &&
                              selectedDetailEpcs.length === detailProduct.activeTags.length
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedDetailEpcs(detailProduct.activeTags.map((t) => t.EPC));
                              } else {
                                setSelectedDetailEpcs([]);
                              }
                            }}
                            className="rounded border-slate-300 text-[#5A010E]"
                            title={`Select All (${detailProduct.activeTags.length})`}
                          />
                        </th>
                        <th className="px-3 py-3 w-20">Piece #</th>
                        <th className="px-4 py-3">EPC Identifier</th>
                        <th className="px-4 py-3">Tag Type</th>
                        <th className="px-4 py-3">Assigned At</th>
                        <th className="px-3 py-3 w-28 text-center">Status</th>
                        <th className="px-3 py-3 w-28 text-center">Print Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedDetailTags.map(({ tag, pieceNum }) => {
                        const isChecked = selectedDetailEpcs.includes(tag.EPC);
                        return (
                          <tr
                            key={tag._id || tag.EPC}
                            className={isChecked ? 'bg-[#FAF6F0]/70' : 'hover:bg-slate-50/70'}
                          >
                            <td className="px-4 py-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedDetailEpcs((prev) => [...prev, tag.EPC]);
                                  } else {
                                    setSelectedDetailEpcs((prev) => prev.filter((epc) => epc !== tag.EPC));
                                  }
                                }}
                                className="rounded border-slate-300 text-[#5A010E]"
                              />
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="inline-flex h-6 px-2 items-center justify-center rounded-md bg-[#F2E6D4] text-[11px] font-bold text-[#5A010E]">
                                #{pieceNum}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                              {tag.EPC}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                              {tag.tagType || detailProduct.tagType || 'Passive UHF'}
                            </td>
                            <td className="px-4 py-2.5 text-[11px] text-slate-500 whitespace-nowrap">
                              {tag.assignedAt || tag.createdAt
                                ? new Date(tag.assignedAt || tag.createdAt).toLocaleString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <StatusBadge status={tag.status || 'active'} />
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/client/products/${detailProduct._id}/print`, {
                                    state: { epcs: [tag.EPC] },
                                  })
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#5A010E] hover:bg-[#FAF6F0] hover:border-[#5A010E]/30 transition-colors"
                                title="Print Preview"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">
                  No active RFID tags assigned to this product yet.
                </div>
              )}
            </div>
          </div>
        );
      })() : (
      <>
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product, SKU, or rack/box..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
          <select
            value={createdFilter}
            onChange={(e) => {
              setCreatedFilter(e.target.value);
              setPage(1);
            }}
            className="input-field sm:w-40"
          >
            <option value="all">Created: All</option>
            <option value="today">Created: Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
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
        {paginatedProducts.map((p) => (
          <div
            key={p._id}
            onClick={() => {
              setSelectedDetailEpcs([]);
              navigate(`/client/products/${p._id}`);
            }}
            className="card p-4 space-y-3 relative cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {p.image ? (
                  <img
                    src={p.image}
                    alt={p.productName}
                    className="h-20 w-20 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-xl bg-[#FAF6F0] border border-slate-200 flex items-center justify-center text-[#5A010E]/60 shrink-0">
                    <Package className="h-8 w-8" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-slate-900 truncate">{p.productName}</p>
                  {p.description && <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{p.description}</p>}
                </div>
              </div>
              <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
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
                          openStockInModal(p);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#FAF6F0]"
                      >
                        <ArrowDownLeft className="h-3.5 w-3.5" /> Stock In
                      </button>
                      <button
                        type="button"
                        disabled={(p.totalQuantity || 0) <= 0}
                        onClick={() => {
                          setOpenActionId(null);
                          openStockOutModal(p);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" /> Stock Out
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
                          handleDeleteProduct(p);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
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
                <span className="text-[10px] uppercase text-slate-400 block">Stock / Sold / Returned</span>
                <span
                  className={`font-semibold ${
                    p.totalQuantity <= p.lowStockThreshold ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {p.totalQuantity}
                </span>
                <span className="text-[11px] text-slate-500 ml-1.5">
                  • Sold: {p.soldQuantity || 0} • Returned: {p.returnedQuantity || 0}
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
      <div className="hidden md:block card overflow-visible">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-3 py-3 whitespace-nowrap">Product</th>
              <th className="px-2.5 py-3 whitespace-nowrap">SKU</th>
              <th className="px-2.5 py-3 whitespace-nowrap">Rack / Box</th>
              <th className="px-2.5 py-3 whitespace-nowrap">Category</th>
              <th className="px-2.5 py-3 whitespace-nowrap">Price</th>
              <th className="px-2.5 py-3 whitespace-nowrap text-center">Stock</th>
              <th className="px-2.5 py-3 whitespace-nowrap text-center">Sold</th>
              <th className="px-2.5 py-3 whitespace-nowrap text-center">Returned</th>
              <th className="px-2.5 py-3 whitespace-nowrap">Tag Type</th>
              <th className="px-2.5 py-3 whitespace-nowrap">RFID Tags</th>
              <th className="px-3 py-3 whitespace-nowrap text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedProducts.map((p, idx) => (
              <tr
                key={p._id}
                onClick={() => {
                  setSelectedDetailEpcs([]);
                  navigate(`/client/products/${p._id}`);
                }}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.productName}
                        className="h-[72px] w-[72px] rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                      />
                    ) : (
                      <div className="h-[72px] w-[72px] rounded-xl bg-[#FAF6F0] border border-slate-200 flex items-center justify-center text-[#5A010E]/60 shrink-0">
                        <Package className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-slate-900 whitespace-nowrap truncate max-w-[180px]">
                        {p.productName}
                      </p>
                      {p.createdAt && (
                        <p className="text-[11px] text-slate-400 whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-2.5 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">{p.SKU}</td>
                <td className="px-2.5 py-3 text-xs whitespace-nowrap">
                  {p.rackLocation ? (
                    <span className="inline-flex items-center rounded-md bg-[#F2E6D4]/70 px-2 py-0.5 font-medium text-[#5A010E] whitespace-nowrap">
                      {p.rackLocation}
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-2.5 py-3 text-xs text-slate-600 whitespace-nowrap">
                  {p.categoryId?.categoryName || '—'}
                  {p.subCategoryId?.categoryName ? ` › ${p.subCategoryId.categoryName}` : ''}
                </td>
                <td className="px-2.5 py-3 text-slate-700 whitespace-nowrap">
                  ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                </td>
                <td className="px-2.5 py-3 text-center whitespace-nowrap">
                  <span
                    className={`font-semibold ${
                      p.totalQuantity <= p.lowStockThreshold ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {p.totalQuantity}
                  </span>
                </td>
                <td className="px-2.5 py-3 text-center font-medium text-slate-700 whitespace-nowrap">{p.soldQuantity || 0}</td>
                <td className="px-2.5 py-3 text-center font-medium text-slate-700 whitespace-nowrap">{p.returnedQuantity || 0}</td>
                <td className="px-2.5 py-3 text-xs text-slate-600 whitespace-nowrap">
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 whitespace-nowrap">
                    {p.tagType || p.activeTags?.[0]?.tagType || 'Passive UHF'}
                  </span>
                </td>
                <td className="px-2.5 py-3 whitespace-nowrap">
                  {p.activeTags?.length > 0 ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
                      {p.activeTags.length} Active
                    </span>
                  ) : (
                    <StatusBadge status="untagged" />
                  )}
                </td>
                <td className="px-3 py-3 text-right relative whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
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
                      <div
                        className={`absolute right-4 z-20 w-36 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left ${
                          idx >= paginatedProducts.length - 2 && paginatedProducts.length > 2 ? 'bottom-11' : 'top-11'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            openStockInModal(p);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#FAF6F0]"
                        >
                          <ArrowDownLeft className="h-3.5 w-3.5" /> Stock In
                        </button>
                        <button
                          type="button"
                          disabled={(p.totalQuantity || 0) <= 0}
                          onClick={() => {
                            setOpenActionId(null);
                            openStockOutModal(p);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" /> Stock Out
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
                            handleDeleteProduct(p);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />
        </>
      )}

      {/* Product Modal */}
      {showProdModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl border border-[#5A010E]/15 max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E6DCD0]/80 bg-[#FAF6F0] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-[#5A010E] text-[#F2E6D4] flex items-center justify-center shrink-0">
                    <Package className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {editingId ? 'Edit Product' : 'Add New Product'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProdModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveProduct} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Product Name *</label>
                  <input
                    required
                    className="input-field mt-1"
                    value={prodForm.productName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setProdForm((prev) => ({
                        ...prev,
                        productName: nextName,
                        SKU:
                          !editingId && !skuManuallyEdited && !prev.categoryId
                            ? buildUniqueSku('', '', nextName)
                            : prev.SKU,
                      }));
                    }}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">SKU *</label>
                  <input
                    required
                    className="input-field mt-1 font-mono uppercase"
                    value={prodForm.SKU}
                    onChange={(e) => {
                      setSkuManuallyEdited(true);
                      setProdForm({ ...prodForm, SKU: e.target.value.toUpperCase() });
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Category</label>
                  <select
                    className="input-field mt-1"
                    value={prodForm.categoryId}
                    onChange={(e) => {
                      const nextCatId = e.target.value;
                      setProdForm((prev) => ({
                        ...prev,
                        categoryId: nextCatId,
                        subCategoryId: '',
                        SKU:
                          !editingId && !skuManuallyEdited
                            ? buildUniqueSku(nextCatId, '', prev.productName)
                            : prev.SKU,
                      }));
                    }}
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
                    onChange={(e) => {
                      const nextSubId = e.target.value;
                      setProdForm((prev) => ({
                        ...prev,
                        subCategoryId: nextSubId,
                        SKU:
                          !editingId && !skuManuallyEdited
                            ? buildUniqueSku(prev.categoryId, nextSubId, prev.productName)
                            : prev.SKU,
                      }));
                    }}
                  >
                    <option value="">{prodForm.categoryId ? '-- Optional Sub-Category --' : '-- Select Category First --'}</option>
                    {subCategoriesForSelected.map((sc) => (
                      <option key={sc._id} value={sc._id}>
                        {getCategoryPath(sc)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Floor</label>
                  <input
                    placeholder="e.g., Ground Floor, 1st Floor"
                    className="input-field mt-1"
                    value={prodForm.floor}
                    onChange={(e) => setProdForm({ ...prodForm, floor: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Rack Location</label>
                  <input
                    placeholder="e.g., Almera 1 - Rack 2"
                    className="input-field mt-1"
                    value={prodForm.rackLocation}
                    onChange={(e) => setProdForm({ ...prodForm, rackLocation: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Tag Type</label>
                  <select
                    className="input-field mt-1"
                    value={prodForm.tagType}
                    onChange={(e) => setProdForm({ ...prodForm, tagType: e.target.value })}
                  >
                    <option value="Passive UHF">Passive UHF</option>
                    <option value="HF">HF</option>
                    <option value="LF">LF</option>
                    <option value="Active">Active</option>
                    <option value="Semi-passive">Semi-passive</option>
                  </select>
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
                      placeholder="0"
                      className="input-field mt-1"
                      value={prodForm.totalQuantity}
                      onChange={(e) =>
                        setProdForm({
                          ...prodForm,
                          totalQuantity: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs font-medium text-slate-700">Low Stock Min</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="10"
                    className="input-field mt-1"
                    value={prodForm.lowStockThreshold}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        lowStockThreshold: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                  <label className="text-xs font-medium text-slate-700">Product Image</label>
                  <div className="mt-1 flex items-center gap-2.5">
                    {prodForm.image ? (
                      <div className="relative h-11 w-11 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                        <img src={prodForm.image} alt="Product" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setProdForm({ ...prodForm, image: '' })}
                          className="absolute top-0.5 right-0.5 rounded-full bg-white/90 p-0.5 text-rose-600 shadow hover:bg-white"
                          title="Remove image"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="h-11 w-11 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="h-4 w-4" />
                      </div>
                    )}
                    <label className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors truncate">
                      <span>{prodForm.image ? 'Change Image' : 'Upload Image (PNG/JPG)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await fileToCompressedProductImage(file);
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
                <div>
                  <label className="text-xs font-medium text-slate-700">Description</label>
                  <input
                    placeholder="Optional short description..."
                    className="input-field mt-1"
                    value={prodForm.description}
                    onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  />
                </div>
              </div>
                </div>
              <div className="px-5 py-3.5 border-t border-[#E6DCD0]/80 bg-[#FAF6F0]/70 flex justify-end gap-2 shrink-0">
                <button type="button" onClick={() => setShowProdModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Category / Sub-Category Modal */}
      {showCatModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[88vh] flex flex-col">
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCatMainParentId('');
                    setCatModalMode('category');
                    setCatForm({ categoryName: '', description: '', parentCategoryId: '' });
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                    catModalMode === 'category'
                      ? 'bg-[#5A010E] text-[#F2E6D4] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Category
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCatMainParentId('');
                    setCatModalMode('subcategory');
                    setCatForm({ categoryName: '', description: '', parentCategoryId: '' });
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                    catModalMode === 'subcategory'
                      ? 'bg-[#5A010E] text-[#F2E6D4] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sub-Category
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCatModalMode('manage');
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                    catModalMode === 'manage'
                      ? 'bg-[#5A010E] text-[#F2E6D4] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Manage ({categories.length})
                </button>
              </div>

              {catModalMode === 'manage' ? (
                <div className="space-y-3 flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-slate-900">Manage Categories</h2>
                    <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-bold text-[#5A010E]">
                      {categories.length} Total
                    </span>
                  </div>
                  <div className="relative shrink-0">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search category or sub-category..."
                      value={catManageSearch}
                      onChange={(e) => setCatManageSearch(e.target.value)}
                      className="input-field pl-9"
                    />
                  </div>
                  <div className="flex-1 max-h-[46vh] overflow-y-auto space-y-2 pr-1">
                    {categories
                      .filter((c) => {
                        const q = catManageSearch.trim().toLowerCase();
                        return !q || getCategoryPath(c).toLowerCase().includes(q);
                      })
                      .map((c) => {
                      const parentName = c.parentCategoryId?.categoryName;
                      return (
                        <div
                          key={c._id}
                          className="rounded-xl border border-slate-200/80 bg-[#FAF6F0]/50 px-3.5 py-2.5 flex items-center justify-between gap-3 hover:border-[#5A010E]/25 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {getCategoryPath(c)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {parentName ? `Inside ${parentName}` : 'Main Category'} •{' '}
                              {c.productCount || 0} product(s)
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openAddSubCategory(c)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#5A010E]/20 bg-white px-2 py-1 text-[11px] font-semibold text-[#5A010E] hover:bg-[#F2E6D4]/50"
                              title={`Add Sub-Category inside ${c.categoryName}`}
                            >
                              <Plus className="h-3 w-3" /> Sub
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditCategory(c)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                              title="Edit"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(c)}
                              className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {categories.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-500">No categories created yet.</p>
                    )}
                  </div>
                  <div className="flex justify-end pt-2 border-t border-slate-100 shrink-0">
                    <button type="button" onClick={() => setShowCatModal(false)} className="btn-secondary">
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingCategory
                      ? catModalMode === 'category'
                        ? 'Edit Category'
                        : 'Edit Sub-Category'
                      : catModalMode === 'category'
                      ? 'Create Category'
                      : 'Create Sub-Category'}
                  </h2>

                  <form onSubmit={handleSaveCategory} className="space-y-4">
                    {catModalMode === 'subcategory' && (
                      <>
                        <div>
                          <label className="text-xs font-medium text-slate-700">Main Category *</label>
                          <select
                            required
                            className="input-field mt-1"
                            value={catMainParentId}
                            onChange={(e) => {
                              const nextMainId = e.target.value;
                              setCatMainParentId(nextMainId);
                              setCatForm((prev) => ({ ...prev, parentCategoryId: nextMainId }));
                            }}
                          >
                            <option value="">-- Select Main Category --</option>
                            {mainCategories
                              .filter((c) => !editingCategory || c._id !== editingCategory._id)
                              .map((c) => (
                                <option key={c._id} value={c._id}>
                                  {c.categoryName}
                                </option>
                              ))}
                          </select>
                        </div>
                        {catMainParentId &&
                          categories.some(
                            (c) =>
                              isDescendantOf(c, catMainParentId) &&
                              (!editingCategory || c._id !== editingCategory._id)
                          ) && (
                            <div>
                              <label className="text-xs font-medium text-slate-700">
                                Inside Sub-Category (Optional)
                              </label>
                              <select
                                className="input-field mt-1"
                                value={
                                  catForm.parentCategoryId === catMainParentId
                                    ? ''
                                    : catForm.parentCategoryId
                                }
                                onChange={(e) =>
                                  setCatForm((prev) => ({
                                    ...prev,
                                    parentCategoryId: e.target.value || catMainParentId,
                                  }))
                                }
                              >
                                <option value="">-- Directly under Main Category --</option>
                                {categories
                                  .filter(
                                    (c) =>
                                      isDescendantOf(c, catMainParentId) &&
                                      (!editingCategory || c._id !== editingCategory._id)
                                  )
                                  .map((c) => (
                                    <option key={c._id} value={c._id}>
                                      {getCategoryPath(c)}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          )}
                      </>
                    )}
                    <div>
                      <label className="text-xs font-medium text-slate-700">
                        {catModalMode === 'category' ? 'Category Name *' : 'Sub-Category Name *'}
                      </label>
                      <input
                        required
                        placeholder={catModalMode === 'category' ? 'e.g., Sarees, Kurtis, Electronics...' : 'e.g., Banarasi Silk, Cotton...'}
                        className="input-field mt-1.5"
                        value={catForm.categoryName}
                        onChange={(e) => setCatForm({ ...catForm, categoryName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700">Description</label>
                      <input
                        placeholder="Optional short note..."
                        className="input-field mt-1.5"
                        value={catForm.description}
                        onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(null);
                          setShowCatModal(false);
                        }}
                        className="btn-secondary"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-primary">
                        {editingCategory
                          ? 'Save Changes'
                          : catModalMode === 'category'
                          ? 'Create Category'
                          : 'Create Sub-Category'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>,
        document.body
      )}

      {/* Stock In / Stock Out Modal */}
      {stockOp &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setStockOp(null)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#E6DCD0]/80 bg-[#FAF6F0] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                    stockOp.mode === 'in' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'bg-amber-600 text-white'
                  }`}>
                    {stockOp.mode === 'in' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {stockOp.mode === 'in' ? 'Stock In' : 'Stock Out'}
                    </h2>
                    <p className="text-[11px] text-slate-500 truncate max-w-[240px]">
                      {stockOp.product.productName} ({stockOp.product.SKU})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStockOp(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleStockInSubmit} className="p-5 space-y-4">
                <div className="rounded-xl bg-[#FAF6F0]/70 border border-[#E6DCD0] px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Current Available Stock</span>
                  <strong className="text-[#5A010E] font-bold">{stockOp.product.totalQuantity} units</strong>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    {stockOp.mode === 'in' ? 'Quantity to Add *' : 'Quantity to Remove *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={stockOp.mode === 'out' ? Math.max(1, stockOp.product.totalQuantity || 1) : undefined}
                    required
                    autoFocus
                    className="input-field mt-1.5"
                    value={stockInQty}
                    onChange={(e) => setStockInQty(e.target.value)}
                  />
                  {stockOp.mode === 'in' && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      New unique RFID EPC tags will be automatically generated and assigned.
                    </p>
                  )}
                </div>

                {stockOp.mode === 'out' && (
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        RFID EPC(s) *
                      </label>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Scanned:{' '}
                        <span className="text-[#5A010E]">
                          {
                            new Set(
                              stockOutEpcs
                                .split(/[\s,]+/)
                                .map((s) => s.trim().toUpperCase())
                                .filter(Boolean)
                            ).size
                          }{' '}
                          / {Number(stockInQty) || 0}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <input
                        ref={stockOutEpcRef}
                        type="text"
                        required
                        placeholder="Scan or paste EPC(s) separated by comma..."
                        className="input-field font-mono uppercase text-xs flex-1"
                        value={stockOutEpcs}
                        onChange={(e) => {
                          const val = e.target.value;
                          setStockOutEpcs(val);
                          setStockOutScanMsg('');
                          setStockOutScanError('');
                          const cnt = new Set(
                            val.split(/[\s,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean)
                          ).size;
                          if (cnt > 0) setStockInQty(cnt);
                        }}
                      />
                      <button
                        type="button"
                        disabled={stockOutScanning}
                        onClick={handleStockOutScan}
                        className="btn-primary px-3 py-2.5 text-xs inline-flex items-center gap-1.5 shrink-0"
                      >
                        {stockOutScanning ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Radio className="h-3.5 w-3.5" />
                        )}
                        {stockOutScanning ? 'Scanning...' : 'Scan'}
                      </button>
                    </div>
                    {stockOutScanMsg && (
                      <p className="text-[11px] font-medium text-emerald-700 mt-1.5">{stockOutScanMsg}</p>
                    )}
                    {stockOutScanError && (
                      <p className="text-[11px] font-medium text-rose-600 mt-1.5">{stockOutScanError}</p>
                    )}
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-slate-700">Remarks (Optional)</label>
                  <input
                    type="text"
                    placeholder={stockOp.mode === 'in' ? 'e.g., New vendor batch, restock...' : 'e.g., Damaged, transfer, sample...'}
                    className="input-field mt-1.5"
                    value={stockInRemarks}
                    onChange={(e) => setStockInRemarks(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStockOp(null)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={stockInSubmitting}
                    className="btn-primary py-2 px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    {stockInSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : stockOp.mode === 'in' ? (
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    )}
                    {stockInSubmitting
                      ? stockOp.mode === 'in'
                        ? 'Adding Stock...'
                        : 'Removing Stock...'
                      : stockOp.mode === 'in'
                      ? 'Add Stock'
                      : 'Confirm Stock Out'}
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
