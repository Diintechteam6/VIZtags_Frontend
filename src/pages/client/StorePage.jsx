import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Tags,
  Printer,
  ScanLine,
  Package,
  Truck,
  CheckCircle2,
  X,
  ArrowRight,
  Edit2,
} from 'lucide-react';

const STORE_CATALOG = [
  // RFID Tags
  {
    id: 'tag-barcode-rfid-500',
    name: 'Barcode RFID Adhesive Tag',
    category: 'RFID Tags',
    unitLabel: '₹1 / Tag (Min 500)',
    price: 1,
    mrp: 2,
    minQty: 500,
    image: '/store/barcode-rfid-tag.jpg',
    specs: 'Printable barcode + RFID adhesive tag • ₹1 per tag • Minimum order: 500 tags',
  },
  {
    id: 'tag-uhf-hang-500',
    name: 'UHF Saree & Apparel Hang Tag',
    category: 'UHF Hang Tags',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-hang.jpg',
    specs: 'Passive UHF 860-960 MHz • Printable hang tag with loop • Min 500 tags',
  },
  {
    id: 'tag-uhf-sticker-1000',
    name: 'UHF Thermal Adhesive Sticker Roll (50x25mm)',
    category: 'Thermal Sticker Labels',
    unitLabel: '₹1 / Tag (Min 500)',
    price: 1,
    mrp: 2,
    minQty: 500,
    image: '/store/tag-roll.jpg',
    specs: 'Standard Retail 50x25mm • Strong adhesive for boxes & pouches • Min 500 tags',
  },
  {
    id: 'tag-uhf-carton-500',
    name: 'UHF Warehouse / Carton Label Roll (75x50mm)',
    category: 'Thermal Sticker Labels',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-roll.jpg',
    specs: 'Long-range 75x50mm / 100x50mm • Ideal for racks & cartons • Min 500 tags',
  },
  {
    id: 'tag-jewellery-flag-500',
    name: 'Jewellery Flag RFID Tag',
    category: 'Jewellery Tags',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 4,
    minQty: 500,
    image: '/store/tag-jewellery-flag.jpg',
    specs: 'Compact non-adhesive tail • Safe for delicate gold & diamond jewellery • Min 500 tags',
  },
  {
    id: 'tag-jewellery-loop-500',
    name: 'Ring & Earring Loop Jewellery RFID Tag',
    category: 'Jewellery Tags',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 4,
    minQty: 500,
    image: '/store/tag-jewellery-loop.jpg',
    specs: 'Micro UHF inlay • Tear-proof synthetic loop for rings, chains & bangles • Min 500 tags',
  },
  {
    id: 'tag-wash-care-500',
    name: 'Wash Care Satin Fabric RFID Tag',
    category: 'Wash Care / Fabric Tags',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-wash-care.jpg',
    specs: 'Soft stitchable / iron-on fabric tag • Safe for sarees & garments • Min 500 tags',
  },
  {
    id: 'tag-hard-pin-500',
    name: 'Anti-Theft Hard Pin RFID Tag (EAS + UHF)',
    category: 'Metal / Hard Tags',
    unitLabel: '₹4 / Tag (Min 500)',
    price: 4,
    mrp: 6,
    minQty: 500,
    image: '/store/tag-hard-pin.jpg',
    specs: 'Reusable hard security tag with pin • Ideal for showroom garments • Min 500 tags',
  },
  {
    id: 'tag-on-metal-500',
    name: 'On-Metal Rugged UHF RFID Tag',
    category: 'Metal / Hard Tags',
    unitLabel: '₹3 / Tag (Min 500)',
    price: 3,
    mrp: 5,
    minQty: 500,
    image: '/store/tag-on-metal.jpg',
    specs: 'Works on metal racks, jewellery trays & electronics boxes • Min 500 tags',
  },
  {
    id: 'tag-hf-nfc-200',
    name: 'HF / NFC Smart Tag Pack',
    category: 'HF / NFC Tags',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-hf-nfc.jpg',
    specs: '13.56 MHz HF/NFC • Short-range counter & phone tap compatible • Min 500 tags',
  },

  // RFID Printers
  {
    id: 'printer-desktop-rfid',
    name: 'Desktop Thermal RFID Label Printer (USB / LAN)',
    category: 'RFID Printers',
    unitLabel: '1 Unit + Power & USB Cable',
    price: 18500,
    mrp: 22000,
    minQty: 1,
    image: '/store/printer-desktop.jpg',
    specs: '300 DPI • Encodes & prints 50x25mm / 75x50mm / Jewellery tags',
  },
  {
    id: 'printer-industrial-rfid',
    name: 'Industrial High-Speed RFID Printer (USB / Ethernet / Wi-Fi)',
    category: 'RFID Printers',
    unitLabel: '1 Heavy-Duty Unit',
    price: 42000,
    mrp: 49000,
    minQty: 1,
    image: '/store/printer-industrial.jpg',
    specs: 'Metal body • High-volume bulk RFID encoding & label printing',
  },
  {
    id: 'printer-portable-bt',
    name: 'Portable Bluetooth RFID Label Printer',
    category: 'RFID Printers',
    unitLabel: '1 Handheld Unit + Charger',
    price: 12500,
    mrp: 15500,
    minQty: 1,
    image: '/store/printer-portable.jpg',
    specs: 'Wireless Bluetooth • Print & replace damaged tags on the floor',
  },

  // RFID Scanners
  {
    id: 'scanner-handheld-uhf',
    name: 'Handheld UHF RFID Gun Reader (Bluetooth / USB)',
    category: 'RFID Scanners',
    unitLabel: '1 Reader + Charging Dock',
    price: 15500,
    mrp: 19000,
    minQty: 1,
    image: '/store/scanner-handheld.jpg',
    specs: 'Up to 6m read range • Fast stock verification & bulk rack scan',
  },
  {
    id: 'scanner-desktop-usb',
    name: 'Desktop USB RFID Counter Reader / Encoder',
    category: 'RFID Scanners',
    unitLabel: '1 Desktop Pad + USB Cable',
    price: 5500,
    mrp: 7200,
    minQty: 1,
    image: '/store/scanner-usb.jpg',
    specs: 'Plug & play USB • Ideal for Checkout billing & Return desk',
  },
  {
    id: 'scanner-fixed-gate',
    name: 'Fixed Gate / Doorway UHF RFID Reader',
    category: 'RFID Scanners',
    unitLabel: '1 Gate Antenna + Controller',
    price: 28000,
    mrp: 34000,
    minQty: 1,
    image: '/store/scanner-gate.jpg',
    specs: 'Ethernet / PoE • Entry-exit tracking & anti-theft gate alert',
  },

  // Accessories
  {
    id: 'acc-ribbon-pack4',
    name: 'Thermal Transfer Ribbon Roll (Wax-Resin)',
    category: 'Ribbons & Consumables',
    unitLabel: 'Pack of 4 Rolls (110mm x 300m)',
    price: 950,
    mrp: 1300,
    minQty: 1,
    image: '/store/acc-ribbon.jpg',
    specs: 'Smudge-proof dark print • Compatible with all RFID printers',
  },
  {
    id: 'acc-tagging-gun-kit',
    name: 'Apparel Tagging Gun & Nylon Fasteners Kit',
    category: 'Tagging Guns & Fasteners',
    unitLabel: '1 Gun + 5000 Fasteners',
    price: 450,
    mrp: 650,
    minQty: 1,
    image: '/store/acc-tagging-gun.jpg',
    specs: 'Fine needle • Safe for Banarasi, silk & designer sarees',
  },
];

const CATEGORIES = [
  'All',
  'RFID Tags',
  'UHF Hang Tags',
  'Thermal Sticker Labels',
  'Jewellery Tags',
  'Wash Care / Fabric Tags',
  'Metal / Hard Tags',
  'HF / NFC Tags',
  'RFID Printers',
  'RFID Scanners',
  'Ribbons & Consumables',
  'Tagging Guns & Fasteners',
  'Accessories',
];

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

const CATEGORY_ICON = {
  'RFID Tags': Tags,
  'RFID Printers': Printer,
  'RFID Scanners': ScanLine,
  Accessories: Package,
};

export default function StorePage() {
  const [activeTab, setActiveTab] = useState('shop');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [subCategoryFilter, setSubCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [storeProducts, setStoreProducts] = useState(STORE_CATALOG);
  const [storeCategories, setStoreCategories] = useState(CATEGORIES);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [savedLocations, setSavedLocations] = useState(() => {
    try {
      const raw = localStorage.getItem('viztags_store_locations');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedLocationId, setSelectedLocationId] = useState(null);
  const [locationFormMode, setLocationFormMode] = useState(null); // null | 'add' | 'edit'
  const [locationDraft, setLocationDraft] = useState({
    id: '',
    label: '',
    phone: '',
    deliveryAddress: '',
  });
  const [error, setError] = useState('');
  const [deliveryForm, setDeliveryForm] = useState({
    phone: '',
    deliveryAddress: '',
    notes: '',
  });

  const persistLocations = (nextList, nextSelectedId) => {
    setSavedLocations(nextList);
    try {
      localStorage.setItem('viztags_store_locations', JSON.stringify(nextList));
    } catch {
      // ignore storage quota errors
    }
    const targetId = nextSelectedId !== undefined ? nextSelectedId : selectedLocationId;
    const active = nextList.find((l) => l.id === targetId) || nextList[0] || null;
    setSelectedLocationId(active ? active.id : null);
    setDeliveryForm((prev) => ({
      ...prev,
      phone: active ? active.phone : '',
      deliveryAddress: active ? active.deliveryAddress : '',
    }));
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsRes, ordersRes, prodRes] = await Promise.all([
        api.get('/client/settings'),
        api.get('/store/orders'),
        api.get('/store/products'),
      ]);
      const client = settingsRes.data?.client;
      if (client) {
        const defaultPhone = client.phone || '';
        const defaultAddr = [client.address, client.city].filter(Boolean).join(', ');
        let currentList = [];
        try {
          const raw = localStorage.getItem('viztags_store_locations');
          const parsed = raw ? JSON.parse(raw) : [];
          if (Array.isArray(parsed)) currentList = parsed;
        } catch {
          currentList = [];
        }
        if (currentList.length === 0 && (defaultPhone || defaultAddr)) {
          const seeded = [
            {
              id: 'default',
              label: 'Primary Shop',
              phone: defaultPhone,
              deliveryAddress: defaultAddr,
            },
          ];
          persistLocations(seeded, 'default');
        } else if (currentList.length > 0) {
          persistLocations(currentList, selectedLocationId || currentList[0].id);
        }
      }
      setOrders(ordersRes.data?.orders || []);
      if (Array.isArray(prodRes.data?.products) && prodRes.data.products.length > 0) {
        setStoreProducts(
          prodRes.data.products.map((p) => ({
            ...p,
            id: p._id,
          }))
        );
      }
      if (Array.isArray(prodRes.data?.categories) && prodRes.data.categories.length > 0) {
        setStoreCategories(['All', ...prodRes.data.categories.map((c) => c.name)]);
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

  const addToCart = (item) => {
    const startQty = item.minQty || 1;
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: startQty }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.id !== id) return c;
          const minQ = c.minQty || 1;
          const nextQty = c.quantity + delta;
          return nextQty < minQ ? null : { ...c, quantity: nextQty };
        })
        .filter(Boolean)
    );
  };

  const setExactCartQty = (id, rawVal) => {
    const num = Number(rawVal);
    if (!Number.isFinite(num)) return;
    setCart((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const minQ = c.minQty || 1;
        return { ...c, quantity: Math.max(minQ, Math.floor(num)) };
      })
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      setError('Please add at least one item to your cart.');
      return;
    }
    if (!deliveryForm.phone.trim() || !deliveryForm.deliveryAddress.trim()) {
      setLocationFormMode('add');
      setError('Please add and select a delivery location.');
      return;
    }
    setError('');
    setPlacingOrder(true);
    try {
      const { data } = await api.post('/store/orders', {
        items: cart.map((c) => ({
          itemId: c.id,
          name: c.name,
          category: c.category,
          unitLabel: c.unitLabel,
          unitPrice: c.price,
          quantity: c.quantity,
        })),
        phone: deliveryForm.phone,
        deliveryAddress: deliveryForm.deliveryAddress,
        notes: deliveryForm.notes,
      });

      setCart([]);
      setDeliveryForm((prev) => ({ ...prev, notes: '' }));
      setShowOrderModal(false);
      setLocationFormMode(null);
      window.dispatchEvent(new Event('viztags-store-orders-updated'));
      await loadData();
      setActiveTab('orders');

      Swal.fire({
        icon: 'success',
        title: 'COD Order Placed!',
        html: `Order <strong>${data.order?.orderNumber || ''}</strong> (₹${cartTotal.toLocaleString('en-IN')}) has been placed with <strong>Cash on Delivery</strong>.<br/><span style="font-size:12px;color:#64748b">Super Admin has been notified for dispatch.</span>`,
        confirmButtonColor: '#5A010E',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  const subCategoryOptions =
    categoryFilter === 'All'
      ? ['All', ...storeCategories.filter((c) => c !== 'All')]
      : [
          'All',
          ...(STORE_CATEGORY_TREE[categoryFilter] || [categoryFilter]).filter((sub) =>
            storeCategories.includes(sub)
          ),
        ];

  const filteredCatalog = storeProducts.filter((item) => {
    const allowedCats =
      categoryFilter === 'All'
        ? null
        : STORE_CATEGORY_TREE[categoryFilter] || [categoryFilter];
    const matchesCat = !allowedCats || allowedCats.includes(item.category);
    const matchesSubCat = subCategoryFilter === 'All' || item.category === subCategoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.specs.toLowerCase().includes(q);
    return matchesCat && matchesSubCat && matchesSearch;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Store</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={activeTab === 'shop' ? 'btn-primary text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
          >
            <ShoppingBag className="h-4 w-4" /> Shop Supplies
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className={`${activeTab === 'cart' ? 'btn-primary' : 'btn-secondary'
              } text-xs sm:text-sm relative`}
          >
            <ShoppingCart className="h-4 w-4" /> Cart
            {cart.length > 0 && (
              <span
                className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${activeTab === 'cart' ? 'bg-[#F5C542] text-[#5A010E]' : 'bg-[#5A010E] text-[#F2E6D4]'
                  }`}
              >
                {cart.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={activeTab === 'orders' ? 'btn-primary text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
          >
            <Truck className="h-4 w-4" /> My Orders ({orders.length})
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {activeTab === 'shop' ? (
        <div className="space-y-5">
          <div className="card p-3 sm:px-4 sm:py-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Left: Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-[#5A010E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search RFID tags, printers, scanners..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-field h-10 pl-9 pr-9 w-full"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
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
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setSubCategoryFilter('All');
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
                  value={subCategoryFilter}
                  onChange={(e) => setSubCategoryFilter(e.target.value)}
                  className="input-field h-10 w-auto min-w-[185px] bg-white text-xs sm:text-sm font-medium text-slate-700"
                >
                  {subCategoryOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub === 'All' ? 'All Sub-Categories' : sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredCatalog.map((item) => {
              const inCart = cart.find((c) => c.id === item.id);
              const discountPct =
                item.mrp && item.mrp > item.price
                  ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                  : 0;
              return (
                <div
                  key={item.id}
                  className={`group rounded-xl bg-white border border-slate-200/90 overflow-hidden flex flex-col justify-between transition-all duration-200 hover:shadow-lg ${inCart ? 'ring-2 ring-[#5A010E]/30 border-[#5A010E]/40' : ''
                    }`}
                >
                  <div className="h-48 w-full bg-[#FAF6F0] overflow-hidden border-b border-slate-100">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-slate-400 truncate">
                        {item.category} • {item.unitLabel}
                      </p>
                      <h3 className="text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#5A010E] transition-colors">
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{item.specs}</p>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-base font-bold text-slate-900">
                          ₹{item.price.toLocaleString('en-IN')}
                        </span>
                        {item.mrp > item.price && (
                          <>
                            <span className="text-xs text-slate-400 line-through">
                              ₹{item.mrp.toLocaleString('en-IN')}
                            </span>
                            <span className="text-xs font-bold text-emerald-600">
                              {discountPct}% off
                            </span>
                          </>
                        )}
                      </div>

                      {inCart ? (
                        <div className="flex items-center justify-between bg-[#FAF6F0] border border-[#5A010E]/20 rounded-lg p-1 gap-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.minQty >= 100 ? -100 : -1)}
                            className="h-7 w-8 rounded-md bg-white text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors shrink-0"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          {(item.minQty || 1) > 1 ? (
                            <input
                              type="number"
                              min={item.minQty}
                              value={inCart.quantity}
                              onChange={(e) => setExactCartQty(item.id, e.target.value)}
                              className="w-16 text-center text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded py-1"
                            />
                          ) : (
                            <span className="text-xs font-bold text-slate-900">
                              {inCart.quantity} in Cart
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.minQty >= 100 ? 100 : 1)}
                            className="h-7 w-8 rounded-md bg-white text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors shrink-0"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="btn-primary w-full justify-center py-2 text-xs rounded-lg"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredCatalog.length === 0 && (
              <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 card p-8 text-center text-sm text-slate-500">
                No supplies match your search.
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="sticky bottom-3 z-30 flex justify-center pt-2">
              <div className="w-full max-w-xl rounded-2xl bg-[#5A010E] text-[#F2E6D4] px-4 py-3 shadow-xl border border-[#F5C542]/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[#F5C542] text-[#5A010E] flex items-center justify-center shrink-0">
                    <ShoppingCart className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-white truncate">
                      {cart.length} {cart.length === 1 ? 'item' : 'items'} added to cart
                    </p>
                    <p className="text-[11px] text-[#F5C542] font-semibold">
                      Total: ₹{cartTotal.toLocaleString('en-IN')} (COD)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('cart')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5e] text-[#5A010E] px-3.5 py-2 text-xs font-bold shrink-0 transition-colors shadow-xs"
                >
                  View Cart <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'cart' ? (
        /* Dedicated Full-Width Cart Page (Order Summary opens in modal on Place Order) */
        <div className="space-y-3">
          {/* Separate Header Row outside card */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-[#5A010E]" /> Your Cart ({cart.length})
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('shop')}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add More Items
            </button>
          </div>

          <div className="card p-3 space-y-2.5">
            {cart.length > 0 ? (
              <>
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white">
                  <table className="w-full text-left border-collapse">
                    <tbody className="divide-y divide-slate-100">
                      {cart.map((item) => {
                        const discountPct =
                          item.mrp && item.mrp > item.price
                            ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                            : 0;
                        return (
                          <tr key={item.id} className="hover:bg-[#FAF6F0]/30 transition-colors">
                            <td className="py-1.5 px-3">
                              <div className="flex items-center gap-3">
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="h-20 w-20 rounded-lg object-cover border border-slate-200 bg-[#FAF6F0]/40 shrink-0"
                                  />
                                ) : (
                                  <div className="h-20 w-20 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                                    <Package className="h-7 w-7" />
                                  </div>
                                )}
                                <div className="min-w-0 space-y-0.5">
                                  <p className="text-sm font-bold text-slate-900 truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {item.category}
                                    {(item.minQty || 1) > 1 ? ` • Min ${item.minQty}` : ''}
                                  </p>
                                  <div className="flex items-baseline gap-1.5">
                                    <span className="text-xs font-bold text-slate-800">
                                      ₹{item.price.toLocaleString('en-IN')} / unit
                                    </span>
                                    {item.mrp && item.mrp > item.price && (
                                      <span className="text-[11px] text-slate-400 line-through">
                                        ₹{item.mrp.toLocaleString('en-IN')}
                                      </span>
                                    )}
                                    {discountPct > 0 && (
                                      <span className="text-[10px] font-bold text-emerald-600">
                                        {discountPct}% off
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-1.5 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-3">
                                <div className="inline-flex items-center bg-white border border-slate-300 rounded-full px-1 py-0.5 gap-1">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(item.id, item.minQty >= 100 ? -100 : -1)}
                                    className="h-6 w-6 rounded-full text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  {(item.minQty || 1) > 1 ? (
                                    <input
                                      type="number"
                                      min={item.minQty}
                                      value={item.quantity}
                                      onChange={(e) => setExactCartQty(item.id, e.target.value)}
                                      className="w-14 text-center text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded py-0.5"
                                    />
                                  ) : (
                                    <span className="w-7 text-center text-xs font-bold text-slate-900">
                                      {item.quantity}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(item.id, item.minQty >= 100 ? 100 : 1)}
                                    className="h-6 w-6 rounded-full text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>

                                <span className="font-bold text-sm text-[#5A010E] min-w-[70px] text-right">
                                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => removeFromCart(item.id)}
                                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center"
                                  title="Remove"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              {/* Cart Footer Action Bar */}
              <div className="pt-2.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <p className="text-xs text-slate-500">
                    Total Payable (COD) • {cartItemCount.toLocaleString('en-IN')} unit(s):
                  </p>
                  <p className="text-xl font-bold text-[#5A010E]">
                    ₹{cartTotal.toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const missingAddress = !deliveryForm.phone.trim() || !deliveryForm.deliveryAddress.trim();
                    setLocationFormMode(missingAddress ? 'add' : null);
                    setShowOrderModal(true);
                  }}
                  className="btn-primary py-2 px-5 justify-center text-sm"
                >
                  <Truck className="h-4 w-4" />
                  Proceed to Place Order
                </button>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center space-y-2.5">
              <ShoppingCart className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500">Your cart is empty.</p>
              <button type="button" onClick={() => setActiveTab('shop')} className="btn-primary mx-auto text-xs">
                Browse Store Supplies
              </button>
            </div>
          )}
          </div>

          {/* Order Summary Modal (opens only when user clicks Proceed to Place Order) */}
          {showOrderModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4">
              <div className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-[#5A010E]" />
                    <h2 className="text-base font-bold text-slate-900">Order Summary</h2>
                    <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-bold text-[#5A010E]">
                      {cartItemCount.toLocaleString('en-IN')} unit(s)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOrderModal(false);
                      setLocationFormMode(null);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    title="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handlePlaceOrder} className="space-y-4">
                  {/* Compact Order Items List */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-2 max-h-36 overflow-y-auto">
                    {cart.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs gap-2">
                        <span className="font-semibold text-slate-800 truncate">
                          {item.name} × {item.quantity.toLocaleString('en-IN')}
                        </span>
                        <span className="font-bold text-[#5A010E] shrink-0">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Payment Method */}
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> Payment Method
                    </span>
                    <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold">
                      Cash on Delivery (COD)
                    </span>
                  </div>

                  {/* Delivery Location Section: Saved locations list + Add Location + Edit/Delete */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-[#FAF6F0]/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                        Delivery Location & Contact
                      </span>
                      {locationFormMode === null && (
                        <button
                          type="button"
                          onClick={() => {
                            setLocationDraft({ id: '', label: '', phone: '', deliveryAddress: '' });
                            setLocationFormMode('add');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#5A010E] text-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#47010B] transition-colors"
                        >
                          <Plus className="h-3 w-3" /> Add Delivery Location
                        </button>
                      )}
                    </div>

                    {locationFormMode !== null ? (
                      <div className="space-y-2.5 rounded-xl border border-[#5A010E]/20 bg-white p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#5A010E]">
                            {locationFormMode === 'add' ? 'Add New Delivery Location' : 'Edit Delivery Location'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setLocationFormMode(null)}
                            className="text-[11px] font-semibold text-slate-500 hover:text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-700">Location Name (Optional)</label>
                          <input
                            placeholder="e.g., Main Shop, Branch 2, Warehouse"
                            className="input-field mt-1 bg-white"
                            value={locationDraft.label}
                            onChange={(e) => setLocationDraft({ ...locationDraft, label: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-700">Contact Phone *</label>
                          <input
                            placeholder="Phone number..."
                            className="input-field mt-1 bg-white"
                            value={locationDraft.phone}
                            onChange={(e) => setLocationDraft({ ...locationDraft, phone: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-700">Delivery Address *</label>
                          <textarea
                            rows={2}
                            placeholder="Shop / delivery address..."
                            className="input-field mt-1 bg-white"
                            value={locationDraft.deliveryAddress}
                            onChange={(e) =>
                              setLocationDraft({ ...locationDraft, deliveryAddress: e.target.value })
                            }
                          />
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setLocationFormMode(null)}
                            className="btn-secondary py-1.5 px-3 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!locationDraft.phone.trim() || !locationDraft.deliveryAddress.trim()) {
                                setError('Please enter both Contact Phone and Delivery Address.');
                                return;
                              }
                              setError('');
                              if (locationFormMode === 'add') {
                                const newId = `loc_${Date.now()}`;
                                const newLoc = {
                                  id: newId,
                                  label:
                                    locationDraft.label.trim() ||
                                    `Location ${savedLocations.length + 1}`,
                                  phone: locationDraft.phone.trim(),
                                  deliveryAddress: locationDraft.deliveryAddress.trim(),
                                };
                                persistLocations([...savedLocations, newLoc], newId);
                              } else {
                                const updated = savedLocations.map((l) =>
                                  l.id === locationDraft.id
                                    ? {
                                      ...l,
                                      label: locationDraft.label.trim() || l.label,
                                      phone: locationDraft.phone.trim(),
                                      deliveryAddress: locationDraft.deliveryAddress.trim(),
                                    }
                                    : l
                                );
                                persistLocations(updated, locationDraft.id);
                              }
                              setLocationFormMode(null);
                            }}
                            className="btn-primary py-1.5 px-4 text-xs"
                          >
                            Save Location
                          </button>
                        </div>
                      </div>
                    ) : savedLocations.length > 0 ? (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                        {savedLocations.map((loc) => {
                          const isSelected = loc.id === selectedLocationId;
                          return (
                            <div
                              key={loc.id}
                              onClick={() => persistLocations(savedLocations, loc.id)}
                              className={`cursor-pointer rounded-xl border p-2.5 transition-all flex items-start justify-between gap-2 ${isSelected
                                ? 'border-[#5A010E] bg-white shadow-xs ring-1 ring-[#5A010E]/20'
                                : 'border-slate-200 bg-white/70 hover:border-slate-300'
                                }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <input
                                  type="radio"
                                  name="selectedDeliveryLocation"
                                  checked={isSelected}
                                  onChange={() => persistLocations(savedLocations, loc.id)}
                                  className="mt-1 accent-[#5A010E] shrink-0"
                                />
                                <div className="text-xs text-slate-700 space-y-0.5 min-w-0">
                                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                    <span>{loc.label || 'Delivery Address'}</span>
                                    {isSelected && (
                                      <span className="rounded-full bg-[#F2E6D4] px-1.5 py-0.5 text-[9px] font-bold text-[#5A010E]">
                                        Selected
                                      </span>
                                    )}
                                  </p>
                                  <p>
                                    <span className="font-semibold text-slate-800">Phone:</span> {loc.phone}
                                  </p>
                                  <p className="break-words">
                                    <span className="font-semibold text-slate-800">Address:</span>{' '}
                                    {loc.deliveryAddress}
                                  </p>
                                </div>
                              </div>

                              <div
                                className="flex items-center gap-1 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLocationDraft(loc);
                                    setLocationFormMode('edit');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                                  title="Edit Location"
                                >
                                  <Edit2 className="h-3 w-3 text-[#5A010E]" /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const remaining = savedLocations.filter((l) => l.id !== loc.id);
                                    const nextId =
                                      loc.id === selectedLocationId
                                        ? remaining[0]?.id || null
                                        : selectedLocationId;
                                    persistLocations(remaining, nextId);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                                  title="Delete Location"
                                >
                                  <Trash2 className="h-3 w-3" /> Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        No delivery location saved. Click &quot;Add Delivery Location&quot; to add one.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700">Order Notes (Optional)</label>
                    <input
                      placeholder="Any special instruction..."
                      className="input-field mt-1"
                      value={deliveryForm.notes}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, notes: e.target.value })}
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-slate-900">
                    <span>Total Payable (COD)</span>
                    <span className="text-lg text-[#5A010E]">₹{cartTotal.toLocaleString('en-IN')}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={placingOrder || cart.length === 0}
                    className="btn-primary w-full justify-center py-2.5"
                  >
                    <Truck className="h-4 w-4" />
                    {placingOrder ? 'Placing COD Order...' : 'Place COD Order'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* My Orders Tab - Flipkart-style List */
        <div className="space-y-3">
          {/* Search & Status Filter Bar */}
          <div className="card p-3 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search orders by order #, product, address..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="input-field h-9 pl-9 text-xs w-full"
              />
            </div>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="input-field h-9 sm:w-44 text-xs font-medium bg-white"
            >
              <option value="all">All Orders ({orders.length})</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="completed">Delivered</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {(() => {
            const q = orderSearch.trim().toLowerCase();
            const filteredOrders = orders.filter((ord) => {
              const matchesStatus = orderStatusFilter === 'all' || ord.status === orderStatusFilter;
              const matchesQuery =
                !q ||
                (ord.orderNumber || '').toLowerCase().includes(q) ||
                (ord.deliveryAddress || '').toLowerCase().includes(q) ||
                (ord.items || []).some((it) => (it.name || '').toLowerCase().includes(q));
              return matchesStatus && matchesQuery;
            });

            const flattenedItems = filteredOrders.flatMap((ord) =>
              (ord.items || []).map((it, idx) => ({ ord, it, idx }))
            );

            if (flattenedItems.length === 0) {
              return (
                <div className="card p-10 text-center space-y-2">
                  <ShoppingBag className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-600">
                    {orders.length === 0 ? 'No orders placed yet.' : 'No matching orders found.'}
                  </p>
                  {orders.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('shop')}
                      className="btn-primary mx-auto text-xs"
                    >
                      Browse Supplies
                    </button>
                  )}
                </div>
              );
            }

            const statusMeta = {
              pending: {
                dot: 'bg-amber-500',
                label: 'Pending',
                sub: 'Awaiting admin confirmation',
                text: 'text-amber-700',
              },
              accepted: {
                dot: 'bg-blue-600',
                label: 'Accepted',
                sub: 'Confirmed • Ready for dispatch',
                text: 'text-blue-700',
              },
              completed: {
                dot: 'bg-emerald-600',
                label: 'Delivered',
                sub: 'Order delivered',
                text: 'text-emerald-700',
              },
              rejected: {
                dot: 'bg-rose-600',
                label: 'Rejected',
                sub: 'Order cancelled',
                text: 'text-rose-700',
              },
            };

            return (
              <div className="divide-y divide-slate-200/80 border border-slate-200/80 rounded-2xl bg-white overflow-hidden">
                {flattenedItems.map(({ ord, it, idx }) => {
                  const catalogMatch =
                    storeProducts.find((c) => c.id === it.itemId || c._id === it.itemId) ||
                    STORE_CATALOG.find((c) => c.id === it.itemId || c.name === it.name);
                  const meta = statusMeta[ord.status] || statusMeta.pending;
                  return (
                    <div
                      key={`${ord._id}-${idx}`}
                      className="p-3.5 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF6F0]/35 transition-colors"
                    >
                      {/* Left: Product Image + Name + Order Meta */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        {catalogMatch?.image ? (
                          <img
                            src={catalogMatch.image}
                            alt={it.name}
                            className="h-16 w-16 rounded-xl object-cover border border-slate-200 bg-[#FAF6F0]/40 shrink-0"
                          />
                        ) : (
                          <div className="h-16 w-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                            <Package className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-bold text-slate-900 truncate">{it.name}</p>
                          <p className="text-[11px] text-slate-500">
                            <span className="font-mono font-semibold text-[#5A010E]">{ord.orderNumber}</span>
                            {' • '}
                            {it.category} • Qty: <strong className="text-slate-700">{it.quantity}</strong>
                            {' • '}
                            {ord.paymentMethod || 'COD'}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            Delivery: {ord.deliveryAddress}
                            {ord.phone ? ` • ${ord.phone}` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Middle: Price */}
                      <div className="sm:w-28 sm:text-center shrink-0">
                        <span className="text-sm font-bold text-slate-900">
                          ₹{Number(it.subtotal || 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      {/* Right: Flipkart-style Status Dot + Date */}
                      <div className="sm:w-56 sm:text-right shrink-0 space-y-0.5">
                        <p className={`text-xs font-bold inline-flex items-center gap-1.5 ${meta.text}`}>
                          <span className={`h-2.5 w-2.5 rounded-full ${meta.dot} shrink-0`} />
                          {meta.label}
                          {ord.status === 'completed'
                            ? ` on ${new Date(ord.updatedAt || ord.createdAt).toLocaleDateString()}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ord.adminNote ? ord.adminNote : meta.sub}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
