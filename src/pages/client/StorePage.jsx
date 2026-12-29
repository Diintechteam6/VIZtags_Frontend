import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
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
  Banknote,
  Smartphone,
  Landmark,
  MapPin,
  FileText,
} from 'lucide-react';

const STORE_CATALOG = [
  // RFID Tags (8 Core Standard Types + Existing Store Tags — Unified, No Duplicates)
  {
    id: 'tag-uhf-hang-500',
    name: 'RFID Hang Tag',
    category: 'Apparel & Retail Hang Tags (UHF)',
    tagSize: '50 × 85 mm',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-hang.jpg',
    description: 'Passive UHF 860–960 MHz printable paperboard hang tag with string/loop hole.',
    usage: 'Sarees, garments, kurtas, denim, and showroom apparel.',
    specs: '50 × 85 mm • Passive UHF • Apparel, Sarees & Retail Hang Tag',
  },
  {
    id: 'tag-uhf-sticker-1000',
    name: 'RFID Sticker Label',
    category: 'Thermal Adhesive Labels (UHF)',
    tagSize: '50 × 25 mm',
    unitLabel: '₹1 / Tag (Min 500)',
    price: 1,
    mrp: 2,
    minQty: 500,
    image: '/store/tag-roll.jpg',
    description: 'Self-adhesive printable thermal UHF sticker roll with strong permanent glue.',
    usage: 'Retail boxes, pouches, cosmetics, FMCG packs, and polybags.',
    specs: '50 × 25 mm • Thermal Adhesive • Boxes, Pouches & Retail Packs',
  },
  {
    id: 'tag-wash-care-500',
    name: 'RFID Fabric Tag',
    category: 'Textile & Satin Labels (UHF)',
    tagSize: '30 × 70 mm',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-wash-care.jpg',
    description: 'Soft stitchable satin-weave UHF fabric label, skin-safe and flexible.',
    usage: 'Ethnic wear, shirts, trousers, bedding, and boutique clothing.',
    specs: '30 × 70 mm • Soft Satin Fabric • Sew-in Garment & Textile Tracking',
  },
  {
    id: 'tag-washable-500',
    name: 'RFID Washable Tag',
    category: 'Waterproof Washable Tags (UHF)',
    tagSize: '55 × 15 mm',
    unitLabel: '₹3 / Tag (Min 500)',
    price: 3,
    mrp: 5,
    minQty: 500,
    image: '/store/tag-wash-care.jpg',
    description: 'Heat-sealed waterproof nylon/TPU UHF tag built for repeated home & dry-clean washes.',
    usage: 'Uniforms, rental apparel, linens, and reusable textile inventory.',
    specs: '55 × 15 mm • Waterproof TPU • Uniforms, Dry-Clean & Reusable Textiles',
  },
  {
    id: 'tag-hard-tag-500',
    name: 'RFID Hard Tag',
    category: 'Reusable ABS Hard Tags (UHF)',
    tagSize: '52 × 44 mm',
    unitLabel: '₹4 / Tag (Min 500)',
    price: 4,
    mrp: 6,
    minQty: 500,
    image: '/store/tag-hard-pin.jpg',
    description: 'Impact-resistant reusable ABS hard UHF tag with long read range and detachable pin.',
    usage: 'Jackets, blazers, handbags, footwear, and showroom displays.',
    specs: '52 × 44 mm • Reusable ABS Shell • High-Value Garments & Accessories',
  },
  {
    id: 'tag-hard-pin-500',
    name: 'RFID EAS Tag',
    category: 'Dual-Frequency Anti-Theft Tags (EAS + UHF)',
    tagSize: '48 × 42 mm',
    unitLabel: '₹4 / Tag (Min 500)',
    price: 4,
    mrp: 6,
    minQty: 500,
    image: '/store/tag-hard-pin.jpg',
    description: 'Dual-technology UHF RFID + EAS gate-alarm anti-theft hard pin security tag.',
    usage: 'Showroom theft prevention, exit gate alarms, and premium retail.',
    specs: '48 × 42 mm • EAS + UHF Dual Security • Anti-Theft Gate Protection',
  },
  {
    id: 'tag-jewellery-flag-500',
    name: 'RFID Jewelry Tag',
    category: 'Micro Jewellery Tags (UHF)',
    tagSize: '26 × 12 mm',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 4,
    minQty: 500,
    image: '/store/tag-jewellery-flag.jpg',
    description: 'Ultra-compact non-adhesive flag UHF inlay safe for delicate gold & diamond finishes.',
    usage: 'Gold necklaces, diamond rings, earrings, bangles, and chains.',
    specs: '26 × 12 mm • Non-Adhesive Flag Tail • Gold & Diamond Jewellery',
  },
  {
    id: 'tag-laundry-500',
    name: 'RFID Laundry Tag',
    category: 'Industrial Laundry Tags (PPS / Silicone UHF)',
    tagSize: '70 × 15 mm',
    unitLabel: '₹4 / Tag (Min 500)',
    price: 4,
    mrp: 6,
    minQty: 500,
    image: '/store/tag-wash-care.jpg',
    description: 'High-temperature silicone/PPS encapsulated UHF tag rated up to 200°C & 200+ wash cycles.',
    usage: 'Hotel linens, hospital uniforms, commercial laundry, and textile rental.',
    specs: '70 × 15 mm • High-Temp PPS/Silicone • Commercial & Industrial Laundry',
  },
  {
    id: 'tag-barcode-rfid-500',
    name: 'Barcode RFID Adhesive Tag',
    category: 'Printable Barcode + RFID Labels (UHF)',
    tagSize: '60 × 30 mm',
    unitLabel: '₹1 / Tag (Min 500)',
    price: 1,
    mrp: 2,
    minQty: 500,
    image: '/store/barcode-rfid-tag.jpg',
    description: 'Printable barcode + QR + UHF RFID adhesive label for hybrid POS & RFID scanning.',
    usage: 'Apparel boxes, barcodes + RFID billing counters, and general retail.',
    specs: '60 × 30 mm • Barcode + UHF Adhesive • Hybrid POS & RFID Counters',
  },
  {
    id: 'tag-uhf-carton-500',
    name: 'UHF Warehouse / Carton Label Roll (75x50mm)',
    category: 'Thermal Adhesive Labels (UHF)',
    tagSize: '75 × 50 mm',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-roll.jpg',
    description: 'Long-range wide-format thermal UHF label for bulk cartons and warehouse pallets.',
    usage: 'Warehouse racks, master cartons, dispatch boxes, and logistics.',
    specs: '75 × 50 mm • Long-Range UHF • Racks, Cartons & Logistics',
  },
  {
    id: 'tag-jewellery-loop-500',
    name: 'Ring & Earring Loop Jewellery RFID Tag',
    category: 'Micro Jewellery Tags (UHF)',
    tagSize: '65 × 12 mm',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 4,
    minQty: 500,
    image: '/store/tag-jewellery-loop.jpg',
    description: 'Micro UHF inlay with tear-proof synthetic loop for narrow rings and earpieces.',
    usage: 'Rings, earrings, nose pins, chains, and delicate ornaments.',
    specs: '65 × 12 mm • Tear-Proof Loop • Rings, Chains & Earrings',
  },
  {
    id: 'tag-on-metal-500',
    name: 'On-Metal Rugged UHF RFID Tag',
    category: 'On-Metal Industrial Tags (UHF)',
    tagSize: '80 × 25 mm',
    unitLabel: '₹3 / Tag (Min 500)',
    price: 3,
    mrp: 5,
    minQty: 500,
    image: '/store/tag-on-metal.jpg',
    description: 'Anti-metal ferrite-shielded rugged UHF tag that reads reliably on metallic surfaces.',
    usage: 'Metal racks, jewellery trays, electronics, tools, and machinery.',
    specs: '80 × 25 mm • Anti-Metal Shielded • Metal Racks, Trays & Tools',
  },
  {
    id: 'tag-hf-nfc-200',
    name: 'HF / NFC Smart Tag Pack',
    category: 'HF / NFC Smart Tags (13.56 MHz)',
    tagSize: '30 × 30 mm',
    unitLabel: '₹2 / Tag (Min 500)',
    price: 2,
    mrp: 3,
    minQty: 500,
    image: '/store/tag-hf-nfc.jpg',
    description: '13.56 MHz HF/NFC smart tag compatible with smartphones and counter NFC readers.',
    usage: 'Smart product authentication, counter tap, and NFC verification.',
    specs: '30 × 30 mm • 13.56 MHz HF/NFC • Phone Tap & Counter Verification',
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
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = location.pathname.endsWith('/cart')
    ? 'cart'
    : location.pathname.endsWith('/checkout')
    ? 'checkout'
    : location.pathname.endsWith('/order') || location.pathname.endsWith('/orders')
    ? 'orders'
    : 'shop';
  const setActiveTab = (tab) => {
    if (tab === 'cart') navigate('/client/store/cart');
    else if (tab === 'checkout') navigate('/client/store/checkout');
    else if (tab === 'orders') navigate('/client/store/order');
    else navigate('/client/store');
  };
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [subCategoryFilter, setSubCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [storeProducts, setStoreProducts] = useState(STORE_CATALOG);
  const [storeCategories, setStoreCategories] = useState(CATEGORIES);
  const [cart, setCart] = useState(() => {
    try {
      const raw = localStorage.getItem('viztags_store_cart');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('viztags_store_cart', JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [detailOrder, setDetailOrder] = useState(null);
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  useEffect(() => {
    const isOpen = Boolean(showCartDrawer && activeTab === 'shop' && cart.length > 0);
    window.dispatchEvent(new CustomEvent('viztags-cart-drawer', { detail: { open: isOpen } }));
  }, [showCartDrawer, activeTab, cart.length]);

  useEffect(() => {
    const closeHandler = () => setShowCartDrawer(false);
    window.addEventListener('viztags-cart-drawer-close', closeHandler);
    return () => {
      window.removeEventListener('viztags-cart-drawer-close', closeHandler);
      window.dispatchEvent(new CustomEvent('viztags-cart-drawer', { detail: { open: false } }));
    };
  }, []);
  const [seenOrderTabs, setSeenOrderTabs] = useState(() => {
    try {
      const raw = localStorage.getItem('viztags_store_seen_order_tabs');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const markOrderTabRead = (key, count) => {
    setSeenOrderTabs((prev) => {
      const next = { ...prev, [key]: count };
      try {
        localStorage.setItem('viztags_store_seen_order_tabs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [gstPercent, setGstPercent] = useState(18);
  const [paymentMethod, setPaymentMethod] = useState('COD');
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
  const [kycAccounts, setKycAccounts] = useState(() => {
    try {
      const raw = localStorage.getItem('viztags_store_kyc_accounts');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedKycAccountId, setSelectedKycAccountId] = useState(null);
  const [kycFormMode, setKycFormMode] = useState(null); // null | 'add' | 'edit'
  const [kycDraft, setKycDraft] = useState({
    id: '',
    methodType: 'UPI',
    accountHolderName: '',
    panOrGst: '',
    upiId: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
  });
  const [error, setError] = useState('');

  const persistKycAccounts = (nextList, nextSelectedId) => {
    setKycAccounts(nextList);
    try {
      localStorage.setItem('viztags_store_kyc_accounts', JSON.stringify(nextList));
    } catch {
      // ignore storage quota errors
    }
    if (nextSelectedId !== undefined) {
      setSelectedKycAccountId(nextSelectedId);
    }
  };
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
    setShowCartDrawer(true);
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
  const cleanGstPercent = Math.min(28, Math.max(0, Number.isFinite(Number(gstPercent)) ? Number(gstPercent) : 18));
  const gstAmount = Number(((cartTotal * cleanGstPercent) / 100).toFixed(2));
  const grandTotal = Number((cartTotal + gstAmount).toFixed(2));

  const methodAccounts = kycAccounts.filter((a) => a.methodType === paymentMethod);
  const activeKycAccount =
    methodAccounts.find((a) => a.id === selectedKycAccountId) || methodAccounts[0] || null;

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
    if (paymentMethod !== 'COD' && !activeKycAccount) {
      setKycDraft({
        id: '',
        methodType: paymentMethod,
        accountHolderName: '',
        panOrGst: '',
        upiId: '',
        bankName: '',
        accountNumber: '',
        ifscCode: '',
      });
      setKycFormMode('add');
      setError(`Please complete KYC and add a ${paymentMethod} account before placing this order.`);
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
        gstPercent: cleanGstPercent,
        paymentMethod,
        paymentDetails: paymentMethod === 'COD' ? null : activeKycAccount,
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
        title: `${paymentMethod} Order Placed!`,
        html: `Order <strong>${data.order?.orderNumber || ''}</strong> (₹${grandTotal.toLocaleString('en-IN')}) has been placed via <strong>${paymentMethod}</strong>.<br/><span style="font-size:12px;color:#64748b">Super Admin has been notified for dispatch.</span>`,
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
          <div className="card p-3 sm:px-4 sm:py-3 space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Left: Search Bar */}
              <div className="relative w-full lg:w-72 shrink-0">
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

              {/* Right: Main Category Pills in One Clean Row */}
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 flex-nowrap">
                {MAIN_CATEGORIES.map((cat) => {
                  const selected = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat);
                        setSubCategoryFilter('All');
                      }}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        selected
                          ? 'bg-[#5A010E] border-[#5A010E] text-[#F2E6D4] shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-[#FAF6F0]'
                      }`}
                    >
                      {cat === 'All' ? 'All Categories' : cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sub-Category Pills Row (when a Category with sub-categories is selected) */}
            {categoryFilter !== 'All' && subCategoryOptions.length > 2 && (
              <div className="pt-2 border-t border-slate-100 flex items-center gap-2 overflow-x-auto flex-nowrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
                  Sub-Category:
                </span>
                {subCategoryOptions.map((sub) => {
                  const selected = subCategoryFilter === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubCategoryFilter(sub)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        selected
                          ? 'bg-[#F5C542] border-[#5A010E]/20 text-[#5A010E]'
                          : 'bg-[#FAF6F0]/70 border-slate-200 text-slate-600 hover:bg-[#FAF6F0]'
                      }`}
                    >
                      {sub === 'All' ? 'All' : sub}
                    </button>
                  );
                })}
              </div>
            )}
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
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-[11px] font-medium text-slate-400 truncate">
                          {item.category}
                        </p>
                        {item.tagSize && (
                          <span className="rounded-md bg-[#F2E6D4]/80 px-1.5 py-0.5 text-[10px] font-bold text-[#5A010E] shrink-0">
                            {item.tagSize}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#5A010E] transition-colors">
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {item.description || item.specs}
                      </p>
                      {item.usage && (
                        <p className="text-[10px] font-medium text-slate-600 line-clamp-1">
                          <span className="text-[#5A010E] font-semibold">Usage:</span> {item.usage}
                        </p>
                      )}
                    </div>

                    <div className="pt-1.5 flex items-center justify-between gap-1.5 flex-nowrap">
                      <div className="flex items-baseline gap-1 min-w-0 whitespace-nowrap overflow-hidden">
                        <span className="text-sm font-bold text-slate-900">
                          ₹{item.price.toLocaleString('en-IN')}
                        </span>
                        {item.mrp > item.price && (
                          <>
                            <span className="text-[10px] text-slate-400 line-through">
                              ₹{item.mrp.toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-600">
                              {discountPct}% off
                            </span>
                          </>
                        )}
                      </div>

                      {inCart ? (
                        <div className="flex items-center bg-[#FAF6F0] border border-[#5A010E]/20 rounded-lg p-0.5 gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.minQty >= 100 ? -100 : -1)}
                            className="h-6 w-6 rounded-md bg-white text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors shrink-0"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          {(item.minQty || 1) > 1 ? (
                            <input
                              type="number"
                              min={item.minQty}
                              value={inCart.quantity}
                              onChange={(e) => setExactCartQty(item.id, e.target.value)}
                              className="w-11 text-center text-[11px] font-bold text-slate-900 bg-white border border-slate-200 rounded py-0.5"
                            />
                          ) : (
                            <span className="px-1.5 text-[11px] font-bold text-slate-900">
                              {inCart.quantity}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.minQty >= 100 ? 100 : 1)}
                            className="h-6 w-6 rounded-md bg-white text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors shrink-0"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="btn-primary py-1.5 px-2.5 text-[11px] rounded-lg shrink-0 whitespace-nowrap"
                        >
                          <ShoppingCart className="h-3 w-3" /> Add to Cart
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

          {/* Right-Side Cart Popup Drawer (starts cleanly below top navbar) */}
          {showCartDrawer &&
            cart.length > 0 &&
            createPortal(
              <div className="fixed top-16 right-0 bottom-0 z-[90] w-full max-w-sm lg:w-80 bg-white border-l border-[#5A010E]/15 shadow-2xl flex flex-col">
                <div className="px-4 py-2.5 border-b border-[#5A010E]/10 bg-gradient-to-r from-[#FAF6F0] to-white flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-xl bg-[#5A010E] text-[#F2E6D4] flex items-center justify-center shrink-0 shadow-xs">
                      <ShoppingCart className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Added to Cart ({cart.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCartDrawer(false)}
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    title="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#FAFAF9]/60">
                  {cart.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-3 flex items-center gap-3 shadow-2xs hover:border-[#5A010E]/25 transition-colors"
                    >
                      {c.image ? (
                        <img
                          src={c.image}
                          alt={c.name}
                          className="h-14 w-14 rounded-xl object-cover border border-slate-200 bg-[#FAF6F0]/40 shrink-0"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{c.name}</p>
                        <p className="text-[11px] text-slate-500">
                          ₹{Number(c.price || 0).toLocaleString('en-IN')} / unit
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => updateCartQty(c.id, -1)}
                              className="px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-white rounded-l-lg"
                            >
                              -
                            </button>
                            <span className="px-2 text-[11px] font-bold text-slate-900">
                              {c.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(c.id, 1)}
                              className="px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-white rounded-r-lg"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-xs font-bold text-[#5A010E]">
                            ₹{(Number(c.price || 0) * c.quantity).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(c.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 shrink-0"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="p-4 border-t border-[#5A010E]/10 bg-white space-y-3 shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">Total Payable</span>
                    <span className="text-base font-extrabold text-[#5A010E]">
                      ₹{cartTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCartDrawer(false);
                      setActiveTab('cart');
                    }}
                    className="btn-primary w-full py-2.5 justify-center text-xs sm:text-sm shadow-sm"
                  >
                    View Cart <ArrowRight className="h-4 w-4" />
                  </button>

                  {/* VizTags Animated Brand Strip */}
                  <div className="pt-1 flex items-center justify-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F5C542] opacity-80" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#5A010E]" />
                    </span>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#5A010E]">
                      VizTags
                    </span>
                    <span className="flex items-center gap-0.5">
                      <span className="h-1 w-1 rounded-full bg-[#5A010E]/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-1 w-1 rounded-full bg-[#5A010E]/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-1 w-1 rounded-full bg-[#5A010E]/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Smart RFID Store
                    </span>
                  </div>
                </div>
              </div>,
              document.body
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
                    setActiveTab('checkout');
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
        </div>
      ) : activeTab === 'checkout' ? (
        /* Dedicated Full-Page Order Summary & Checkout (/client/store/checkout) */
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#5A010E]" /> Order Summary
              <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-bold text-[#5A010E]">
                {cartItemCount.toLocaleString('en-IN')} unit(s)
              </span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setActiveTab('cart');
                setLocationFormMode(null);
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              ← Back
            </button>
          </div>

          <div className="space-y-4">
            {cart.length === 0 ? (
              <div className="card p-8 text-center space-y-2.5">
                <ShoppingCart className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-sm text-slate-500">Your cart is empty.</p>
                <button type="button" onClick={() => setActiveTab('shop')} className="btn-primary mx-auto text-xs">
                  Browse Store Supplies
                </button>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Payment, KYC & Delivery Location */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Payment Method (COD / UPI / Net Banking) */}
                  <div className="card p-4 sm:p-5 space-y-3">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Payment Method
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {[
                        { key: 'COD', label: 'COD', Icon: Banknote },
                        { key: 'UPI', label: 'UPI', Icon: Smartphone },
                        { key: 'Net Banking', label: 'Net Banking', Icon: Landmark },
                      ].map(({ key, label, Icon }) => {
                        const active = paymentMethod === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(key);
                              setKycFormMode(null);
                            }}
                            className={`inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3.5 text-xs font-bold transition-all ${
                              active
                                ? 'bg-[#5A010E] border-[#5A010E] text-[#F2E6D4] shadow-sm'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-[#FAF6F0] hover:border-[#5A010E]/30'
                            }`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#F5C542]' : 'text-[#5A010E]'}`} />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* KYC & Multi-Account CRUD for UPI / Net Banking */}
                  {paymentMethod !== 'COD' && (
                    <div className="rounded-xl border border-amber-200/90 p-3.5 space-y-3 bg-amber-50/35">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                            {paymentMethod} KYC &amp; Accounts
                          </span>
                          <p className="text-[11px] text-slate-500">
                            KYC verification is required before placing a {paymentMethod} order.
                          </p>
                        </div>
                        {kycFormMode === null && (
                          <button
                            type="button"
                            onClick={() => {
                              setKycDraft({
                                id: '',
                                methodType: paymentMethod,
                                accountHolderName: '',
                                panOrGst: '',
                                upiId: '',
                                bankName: '',
                                accountNumber: '',
                                ifscCode: '',
                              });
                              setKycFormMode('add');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#5A010E] text-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#47010B] transition-colors shrink-0"
                          >
                            <Plus className="h-3 w-3" /> Add Account
                          </button>
                        )}
                      </div>

                      {kycFormMode !== null ? (
                        <div className="space-y-2.5 rounded-xl border border-[#5A010E]/20 bg-white p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#5A010E]">
                              {kycFormMode === 'add'
                                ? `Add ${paymentMethod} Account & Verify KYC`
                                : `Edit ${paymentMethod} Account`}
                            </span>
                            <button
                              type="button"
                              onClick={() => setKycFormMode(null)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-700"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="text-[11px] font-medium text-slate-700">
                                Account Holder Name *
                              </label>
                              <input
                                placeholder="Full name..."
                                className="input-field mt-1 bg-white text-xs"
                                value={kycDraft.accountHolderName}
                                onChange={(e) =>
                                  setKycDraft({ ...kycDraft, accountHolderName: e.target.value })
                                }
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-medium text-slate-700">
                                KYC PAN / GST Number *
                              </label>
                              <input
                                placeholder="e.g., ABCDE1234F"
                                className="input-field mt-1 bg-white text-xs uppercase font-mono"
                                value={kycDraft.panOrGst}
                                onChange={(e) =>
                                  setKycDraft({ ...kycDraft, panOrGst: e.target.value.toUpperCase() })
                                }
                              />
                            </div>
                          </div>

                          {paymentMethod === 'UPI' ? (
                            <div>
                              <label className="text-[11px] font-medium text-slate-700">UPI ID *</label>
                              <input
                                placeholder="e.g., shopname@okaxis"
                                className="input-field mt-1 bg-white text-xs"
                                value={kycDraft.upiId}
                                onChange={(e) => setKycDraft({ ...kycDraft, upiId: e.target.value })}
                              />
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <div>
                                <label className="text-[11px] font-medium text-slate-700">Bank Name *</label>
                                <input
                                  placeholder="e.g., HDFC Bank"
                                  className="input-field mt-1 bg-white text-xs"
                                  value={kycDraft.bankName}
                                  onChange={(e) => setKycDraft({ ...kycDraft, bankName: e.target.value })}
                                />
                              </div>
                              <div>
                                <label className="text-[11px] font-medium text-slate-700">Account No. *</label>
                                <input
                                  placeholder="Account number"
                                  className="input-field mt-1 bg-white text-xs font-mono"
                                  value={kycDraft.accountNumber}
                                  onChange={(e) =>
                                    setKycDraft({ ...kycDraft, accountNumber: e.target.value })
                                  }
                                />
                              </div>
                              <div>
                                <label className="text-[11px] font-medium text-slate-700">IFSC Code *</label>
                                <input
                                  placeholder="e.g., HDFC0001234"
                                  className="input-field mt-1 bg-white text-xs uppercase font-mono"
                                  value={kycDraft.ifscCode}
                                  onChange={(e) =>
                                    setKycDraft({ ...kycDraft, ifscCode: e.target.value.toUpperCase() })
                                  }
                                />
                              </div>
                            </div>
                          )}

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setKycFormMode(null)}
                              className="btn-secondary py-1.5 px-3 text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!kycDraft.accountHolderName.trim() || !kycDraft.panOrGst.trim()) {
                                  setError('Account Holder Name and KYC PAN/GST Number are required.');
                                  return;
                                }
                                if (paymentMethod === 'UPI' && !kycDraft.upiId.trim()) {
                                  setError('Please enter a valid UPI ID.');
                                  return;
                                }
                                if (
                                  paymentMethod === 'Net Banking' &&
                                  (!kycDraft.bankName.trim() ||
                                    !kycDraft.accountNumber.trim() ||
                                    !kycDraft.ifscCode.trim())
                                ) {
                                  setError('Bank Name, Account Number, and IFSC Code are required.');
                                  return;
                                }
                                setError('');
                                if (kycFormMode === 'add') {
                                  const newId = `kyc_${Date.now()}`;
                                  const newAcc = {
                                    ...kycDraft,
                                    id: newId,
                                    methodType: paymentMethod,
                                    accountHolderName: kycDraft.accountHolderName.trim(),
                                    panOrGst: kycDraft.panOrGst.trim().toUpperCase(),
                                    upiId: kycDraft.upiId.trim(),
                                    bankName: kycDraft.bankName.trim(),
                                    accountNumber: kycDraft.accountNumber.trim(),
                                    ifscCode: kycDraft.ifscCode.trim().toUpperCase(),
                                    kycVerified: true,
                                  };
                                  persistKycAccounts([...kycAccounts, newAcc], newId);
                                } else {
                                  const updated = kycAccounts.map((a) =>
                                    a.id === kycDraft.id
                                      ? {
                                          ...a,
                                          accountHolderName: kycDraft.accountHolderName.trim(),
                                          panOrGst: kycDraft.panOrGst.trim().toUpperCase(),
                                          upiId: kycDraft.upiId.trim(),
                                          bankName: kycDraft.bankName.trim(),
                                          accountNumber: kycDraft.accountNumber.trim(),
                                          ifscCode: kycDraft.ifscCode.trim().toUpperCase(),
                                          kycVerified: true,
                                        }
                                      : a
                                  );
                                  persistKycAccounts(updated, kycDraft.id);
                                }
                                setKycFormMode(null);
                              }}
                              className="btn-primary py-1.5 px-4 text-xs"
                            >
                              Verify KYC &amp; Save
                            </button>
                          </div>
                        </div>
                      ) : methodAccounts.length > 0 ? (
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-0.5">
                          {methodAccounts.map((acc) => {
                            const isSelected = activeKycAccount?.id === acc.id;
                            return (
                              <div
                                key={acc.id}
                                onClick={() => setSelectedKycAccountId(acc.id)}
                                className={`cursor-pointer rounded-xl border p-2.5 transition-all flex items-start justify-between gap-2 ${
                                  isSelected
                                    ? 'border-[#5A010E] bg-white shadow-xs ring-1 ring-[#5A010E]/20'
                                    : 'border-slate-200 bg-white/80 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <input
                                    type="radio"
                                    name="selectedKycAccount"
                                    checked={isSelected}
                                    onChange={() => setSelectedKycAccountId(acc.id)}
                                    className="mt-1 accent-[#5A010E] shrink-0"
                                  />
                                  <div className="text-xs text-slate-700 space-y-0.5 min-w-0">
                                    <p className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                      <span>{acc.accountHolderName}</span>
                                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                                        KYC Verified
                                      </span>
                                    </p>
                                    <p className="text-[11px] text-slate-500 font-mono">
                                      PAN/GST: {acc.panOrGst}
                                    </p>
                                    {acc.methodType === 'UPI' ? (
                                      <p className="text-[11px] font-semibold text-[#5A010E]">
                                        UPI: {acc.upiId}
                                      </p>
                                    ) : (
                                      <p className="text-[11px] font-semibold text-[#5A010E]">
                                        {acc.bankName} • A/C: {acc.accountNumber} • {acc.ifscCode}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div
                                  className="flex items-center gap-1 shrink-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setKycDraft(acc);
                                      setKycFormMode('edit');
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                  >
                                    <Edit2 className="h-3 w-3 text-[#5A010E]" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const remaining = kycAccounts.filter((a) => a.id !== acc.id);
                                      const nextId =
                                        acc.id === selectedKycAccountId
                                          ? remaining.find((a) => a.methodType === paymentMethod)?.id || null
                                          : selectedKycAccountId;
                                      persistKycAccounts(remaining, nextId);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3 w-3" /> Delete
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-amber-800 bg-white/80 rounded-lg border border-amber-200 px-3 py-2">
                          No {paymentMethod} KYC account added yet. Click <strong>+ Add Account</strong> to complete KYC before placing your order.
                        </p>
                      )}
                    </div>
                  )}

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
                </div>

                {/* Right Column: Order Summary, Notes & Price Breakdown */}
                <div className="lg:col-span-5 card p-4 sm:p-5 space-y-3.5 border-[#5A010E]/15 shadow-sm lg:sticky lg:top-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Price</h3>
                    <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
                      {cart.length} {cart.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#FAF6F0]/60 border border-slate-200/70 p-2.5 flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-10 w-10 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{item.name}</p>
                            <p className="text-[11px] text-slate-500">
                              ₹{item.price.toLocaleString('en-IN')} × {item.quantity.toLocaleString('en-IN')}
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-[#5A010E] shrink-0">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-[#5A010E]" /> Order Notes (Optional)
                    </label>
                    <input
                      placeholder="Any special delivery instruction..."
                      className="input-field text-xs py-2"
                      value={deliveryForm.notes}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, notes: e.target.value })}
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>GST (18%)</span>
                      <span className="font-semibold">₹{gstAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-100">
                      <span>Total Payable ({paymentMethod})</span>
                      <span className="text-lg text-[#5A010E]">₹{grandTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={placingOrder || cart.length === 0}
                    className="btn-primary w-full justify-center py-2.5"
                  >
                    <Truck className="h-4 w-4" />
                    {placingOrder ? `Placing ${paymentMethod} Order...` : `Place ${paymentMethod} Order`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        /* My Orders Tab - Flipkart-style List */
        <div className="space-y-3">
          {/* Search & Status Filter Tabs Bar */}
          <div className="card p-3 sm:px-4 sm:py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search orders by order #, product, address..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="input-field h-9 pl-9 text-xs w-full"
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 flex-nowrap">
              {[
                { key: 'all', label: 'All Orders', count: orders.length },
                { key: 'pending', label: 'Pending', count: orders.filter((o) => o.status === 'pending').length },
                { key: 'accepted', label: 'Accepted', count: orders.filter((o) => o.status === 'accepted').length },
                { key: 'shipped', label: 'Shipped', count: orders.filter((o) => o.status === 'shipped').length },
                { key: 'completed', label: 'Delivered', count: orders.filter((o) => o.status === 'completed').length },
                { key: 'rejected', label: 'Rejected', count: orders.filter((o) => o.status === 'rejected').length },
              ].map((st) => {
                const active = orderStatusFilter === st.key;
                const showBadge =
                  st.count > 0 && (seenOrderTabs[st.key] === undefined || st.count > seenOrderTabs[st.key]);
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      setOrderStatusFilter(st.key);
                      markOrderTabRead(st.key, st.count);
                    }}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#5A010E] border-[#5A010E] text-[#F2E6D4]'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <span>{st.label}</span>
                    {showBadge && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          active ? 'bg-[#F5C542] text-[#5A010E]' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {st.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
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
                sub: 'Confirmed • Preparing for dispatch',
                text: 'text-blue-700',
              },
              shipped: {
                dot: 'bg-indigo-600',
                label: 'Shipped',
                sub: 'Dispatched • On the way',
                text: 'text-indigo-700',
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
                      onClick={() => setDetailOrder(ord)}
                      className="cursor-pointer p-3.5 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF6F0]/45 transition-colors"
                    >
                      {/* Left: Product Image + Name + Order ID + Date & Time */}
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
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#5A010E] bg-[#F2E6D4] px-2 py-0.5 rounded-md">
                              {ord.orderNumber}
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium">
                              {new Date(ord.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-slate-900 truncate">{it.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {it.category} • Qty: <strong className="text-slate-700">{it.quantity}</strong> •{' '}
                            {ord.paymentMethod || 'COD'} • {ord.deliveryAddress}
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
                            ? ` on ${new Date(ord.deliveredAt || ord.updatedAt || ord.createdAt).toLocaleDateString('en-IN')}`
                            : ord.estimatedDelivery && ord.status !== 'rejected'
                            ? ` • Expected by ${new Date(ord.estimatedDelivery).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ord.trackingNumber
                            ? `${ord.courierName || 'Courier'}: ${ord.trackingNumber}`
                            : ord.adminNote || meta.sub}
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

      {/* Order Full Details & Timeline Popup */}
      {detailOrder &&
        createPortal(
          (() => {
            const isRejected = detailOrder.status === 'rejected';
            const stepIndex =
              detailOrder.status === 'completed'
                ? 3
                : detailOrder.status === 'shipped'
                ? 2
                : detailOrder.status === 'accepted'
                ? 1
                : 0;
            const steps = [
              { key: 'pending', label: 'Order Placed', done: true, date: detailOrder.createdAt },
              {
                key: 'accepted',
                label: 'Accepted',
                done: stepIndex >= 1,
                date: detailOrder.acceptedAt || detailOrder.processedAt,
              },
              {
                key: 'shipped',
                label: 'Shipped',
                done: stepIndex >= 2,
                date: detailOrder.shippedAt,
              },
              {
                key: 'completed',
                label: 'Delivered',
                done: stepIndex >= 3,
                date:
                  detailOrder.deliveredAt ||
                  (detailOrder.status === 'completed' ? detailOrder.updatedAt : null),
              },
            ];

            const baseHistory =
              Array.isArray(detailOrder.trackingHistory) && detailOrder.trackingHistory.length > 0
                ? [...detailOrder.trackingHistory]
                : [
                    {
                      status: 'pending',
                      title: 'Order Placed',
                      note: `Order submitted via ${detailOrder.paymentMethod || 'COD'}`,
                      timestamp: detailOrder.createdAt,
                    },
                  ];

            const hasStatus = (st) => baseHistory.some((ev) => ev.status === st);
            if (stepIndex >= 1 && !hasStatus('accepted') && (detailOrder.acceptedAt || detailOrder.processedAt)) {
              baseHistory.push({
                status: 'accepted',
                title: 'Order Accepted',
                note: 'Confirmed by admin',
                timestamp: detailOrder.acceptedAt || detailOrder.processedAt,
              });
            }
            if (stepIndex >= 2 && !hasStatus('shipped') && detailOrder.shippedAt) {
              baseHistory.push({
                status: 'shipped',
                title: 'Order Shipped',
                note: detailOrder.courierName
                  ? `Dispatched via ${detailOrder.courierName}${detailOrder.trackingNumber ? ` (${detailOrder.trackingNumber})` : ''}`
                  : 'Dispatched from warehouse',
                timestamp: detailOrder.shippedAt,
              });
            }
            if (stepIndex >= 3 && !hasStatus('completed')) {
              baseHistory.push({
                status: 'completed',
                title: 'Order Delivered',
                note: 'Package delivered successfully',
                timestamp: detailOrder.deliveredAt || detailOrder.updatedAt || detailOrder.createdAt,
              });
            }
            const timelineEvents = baseHistory.sort(
              (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
            );

            return (
              <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4"
                onClick={() => setDetailOrder(null)}
              >
                <div
                  className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-[#FAF6F0]/80 shrink-0">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#5A010E] bg-white px-2.5 py-0.5 rounded-lg border border-[#5A010E]/20">
                          {detailOrder.orderNumber}
                        </span>
                        <StatusBadge
                          status={detailOrder.status === 'completed' ? 'delivered' : detailOrder.status}
                        />
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          {detailOrder.paymentMethod || 'COD'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Placed on{' '}
                        {new Date(detailOrder.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailOrder(null)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {/* Hero Status Banner */}
                    {isRejected ? (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-3 text-xs text-rose-800">
                        <div className="h-8 w-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                          <X className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold">Order Cancelled / Rejected</p>
                          {detailOrder.adminNote && (
                            <p className="text-[11px] text-rose-700 mt-0.5">{detailOrder.adminNote}</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 to-teal-50/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <CheckCircle2 className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-bold text-emerald-950">
                              {detailOrder.status === 'completed'
                                ? `Delivered on ${new Date(
                                    detailOrder.deliveredAt || detailOrder.updatedAt || detailOrder.createdAt
                                  ).toLocaleString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}`
                                : `Expected Delivery by ${new Date(
                                    detailOrder.estimatedDelivery ||
                                      new Date(new Date(detailOrder.createdAt).getTime() + 4 * 24 * 60 * 60 * 1000)
                                  ).toLocaleDateString('en-IN', {
                                    weekday: 'short',
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}`}
                            </p>
                            <p className="text-[11px] text-emerald-800 mt-0.5">
                              Tracking ID:{' '}
                              <strong className="font-mono">
                                {detailOrder.trackingNumber ||
                                  `TRK-${String(new Date(detailOrder.createdAt || Date.now()).getTime()).slice(-10)}`}
                              </strong>
                              {' • '}Courier: <strong>{detailOrder.courierName || 'VizTags Dispatch'}</strong>
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Vertical Order Tracking Stepper */}
                    {!isRejected && (
                      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Order Tracking
                          </h3>
                          <span className="font-mono text-[11px] font-bold text-[#5A010E] bg-[#F2E6D4]/80 px-2 py-0.5 rounded-md">
                            {detailOrder.trackingNumber ||
                              `TRK-${String(new Date(detailOrder.createdAt || Date.now()).getTime()).slice(-10)}`}
                          </span>
                        </div>
                        <div className="space-y-0">
                          {steps.map((step, idx) => {
                            const isLast = idx === steps.length - 1;
                            const matchingEvent = timelineEvents.find(
                              (ev) =>
                                ev.status === step.key ||
                                (step.key === 'pending' && ev.status === 'placed')
                            );
                            const stepTime = matchingEvent?.timestamp || step.date;
                            return (
                              <div key={step.key} className="relative flex gap-3.5 pb-4 last:pb-0">
                                {!isLast && (
                                  <span
                                    className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${
                                      idx < stepIndex ? 'bg-emerald-500' : 'bg-slate-200'
                                    }`}
                                  />
                                )}
                                <span
                                  className={`relative z-10 mt-0.5 h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                    step.done
                                      ? 'bg-emerald-600 text-white shadow-2xs'
                                      : 'bg-slate-100 text-slate-400 border border-slate-200'
                                  }`}
                                >
                                  {step.done ? '✓' : '•'}
                                </span>
                                <div className="flex-1 min-w-0 pt-0.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <p
                                      className={`text-xs font-bold ${
                                        step.done ? 'text-slate-900' : 'text-slate-400'
                                      }`}
                                    >
                                      {step.label}
                                    </p>
                                    <span className="text-[10px] text-slate-500">
                                      {step.done && stepTime
                                        ? new Date(stepTime).toLocaleString('en-IN', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })
                                        : step.done
                                        ? 'Completed'
                                        : 'Pending'}
                                    </span>
                                  </div>
                                  {matchingEvent?.note && (
                                    <p className="text-[11px] text-slate-600 mt-0.5">{matchingEvent.note}</p>
                                  )}
                                  {matchingEvent?.updatedByName && (
                                    <p className="text-[10px] text-slate-400 mt-0.5">
                                      By {matchingEvent.updatedByName}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Delivery, Payment & Total Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-slate-200 p-3.5 space-y-1 bg-white">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Delivery Details
                        </p>
                        <p className="font-semibold text-slate-900">{detailOrder.deliveryAddress}</p>
                        {detailOrder.phone && <p className="text-slate-600">Phone: {detailOrder.phone}</p>}
                        {detailOrder.notes && <p className="text-slate-500">Notes: {detailOrder.notes}</p>}
                        {detailOrder.paymentDetails?.accountHolderName && (
                          <p className="text-slate-600 pt-1 border-t border-slate-100 mt-1">
                            KYC: <strong>{detailOrder.paymentDetails.accountHolderName}</strong> (
                            {detailOrder.paymentDetails.panOrGst})
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5 bg-slate-50/70">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Payment Summary
                        </p>
                        {detailOrder.subtotal > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Subtotal</span>
                            <span>₹{Number(detailOrder.subtotal).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        {detailOrder.gstAmount > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>GST ({detailOrder.gstPercent || 18}%)</span>
                            <span>₹{Number(detailOrder.gstAmount).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm font-bold text-[#5A010E] pt-1 border-t border-slate-200">
                          <span>Total ({detailOrder.paymentMethod || 'COD'})</span>
                          <span>₹{Number(detailOrder.totalAmount || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3 border-t border-slate-100 flex justify-end bg-slate-50/70 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailOrder(null)}
                      className="btn-secondary py-1.5 px-4 text-xs"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div>
  );
}
