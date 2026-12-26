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
} from 'lucide-react';

const STORE_CATALOG = [
  // RFID Tags
  {
    id: 'tag-uhf-hang-500',
    name: 'UHF Saree & Apparel Hang Tag',
    category: 'RFID Tags',
    unitLabel: 'Pack of 500 Tags',
    price: 3500,
    mrp: 4200,
    rating: '4.8',
    image: '/store/tag-hang.jpg',
    specs: 'Passive UHF 860-960 MHz • Printable hang tag with loop',
  },
  {
    id: 'tag-uhf-sticker-1000',
    name: 'UHF Thermal Adhesive Sticker Roll (50x25mm)',
    category: 'RFID Tags',
    unitLabel: 'Roll of 1000 Labels',
    price: 4200,
    mrp: 4999,
    rating: '4.9',
    image: '/store/tag-roll.jpg',
    specs: 'Standard Retail 50x25mm • Strong adhesive for boxes & pouches',
  },
  {
    id: 'tag-uhf-carton-500',
    name: 'UHF Warehouse / Carton Label Roll (75x50mm)',
    category: 'RFID Tags',
    unitLabel: 'Roll of 500 Labels',
    price: 3200,
    mrp: 3800,
    rating: '4.7',
    image: '/store/tag-roll.jpg',
    specs: 'Long-range 75x50mm / 100x50mm • Ideal for racks & cartons',
  },
  {
    id: 'tag-jewellery-flag-500',
    name: 'Jewellery Flag RFID Tag',
    category: 'RFID Tags',
    unitLabel: 'Pack of 500 Tags',
    price: 4800,
    mrp: 5600,
    rating: '4.8',
    image: '/store/tag-hang.jpg',
    specs: 'Compact non-adhesive tail • Safe for delicate jewellery & silk',
  },
  {
    id: 'tag-hf-nfc-200',
    name: 'HF / NFC Smart Tag Pack',
    category: 'RFID Tags',
    unitLabel: 'Pack of 200 Tags',
    price: 2600,
    mrp: 3100,
    rating: '4.6',
    image: '/store/tag-hang.jpg',
    specs: '13.56 MHz HF/NFC • Short-range counter & phone tap compatible',
  },

  // RFID Printers
  {
    id: 'printer-desktop-rfid',
    name: 'Desktop Thermal RFID Label Printer (USB / LAN)',
    category: 'RFID Printers',
    unitLabel: '1 Unit + Power & USB Cable',
    price: 28500,
    mrp: 33000,
    rating: '4.9',
    image: '/store/printer-desktop.jpg',
    specs: '300 DPI • Encodes & prints 50x25mm / 75x50mm / Jewellery tags',
  },
  {
    id: 'printer-industrial-rfid',
    name: 'Industrial High-Speed RFID Printer (USB / Ethernet / Wi-Fi)',
    category: 'RFID Printers',
    unitLabel: '1 Heavy-Duty Unit',
    price: 62000,
    mrp: 72000,
    rating: '4.8',
    image: '/store/printer-industrial.jpg',
    specs: 'Metal body • High-volume bulk RFID encoding & label printing',
  },
  {
    id: 'printer-portable-bt',
    name: 'Portable Bluetooth RFID Label Printer',
    category: 'RFID Printers',
    unitLabel: '1 Handheld Unit + Charger',
    price: 19500,
    mrp: 23000,
    rating: '4.7',
    image: '/store/printer-portable.jpg',
    specs: 'Wireless Bluetooth • Print & replace damaged tags on the floor',
  },

  // RFID Scanners
  {
    id: 'scanner-handheld-uhf',
    name: 'Handheld UHF RFID Gun Reader (Bluetooth / USB)',
    category: 'RFID Scanners',
    unitLabel: '1 Reader + Charging Dock',
    price: 24000,
    mrp: 28500,
    rating: '4.9',
    image: '/store/scanner-handheld.jpg',
    specs: 'Up to 6m read range • Fast stock verification & bulk rack scan',
  },
  {
    id: 'scanner-desktop-usb',
    name: 'Desktop USB RFID Counter Reader / Encoder',
    category: 'RFID Scanners',
    unitLabel: '1 Desktop Pad + USB Cable',
    price: 9500,
    mrp: 11500,
    rating: '4.8',
    image: '/store/scanner-usb.jpg',
    specs: 'Plug & play USB • Ideal for Checkout billing & Return desk',
  },
  {
    id: 'scanner-fixed-gate',
    name: 'Fixed Gate / Doorway UHF RFID Reader',
    category: 'RFID Scanners',
    unitLabel: '1 Gate Antenna + Controller',
    price: 45000,
    mrp: 52000,
    rating: '4.7',
    image: '/store/scanner-gate.jpg',
    specs: 'Ethernet / PoE • Entry-exit tracking & anti-theft gate alert',
  },

  // Accessories
  {
    id: 'acc-ribbon-pack4',
    name: 'Thermal Transfer Ribbon Roll (Wax-Resin)',
    category: 'Accessories',
    unitLabel: 'Pack of 4 Rolls (110mm x 300m)',
    price: 1400,
    mrp: 1800,
    rating: '4.8',
    image: '/store/acc-ribbon.jpg',
    specs: 'Smudge-proof dark print • Compatible with all RFID printers',
  },
  {
    id: 'acc-tagging-gun-kit',
    name: 'Apparel Tagging Gun & Nylon Fasteners Kit',
    category: 'Accessories',
    unitLabel: '1 Gun + 5000 Fasteners',
    price: 650,
    mrp: 899,
    rating: '4.7',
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

const CATEGORY_ICON = {
  'RFID Tags': Tags,
  'RFID Printers': Printer,
  'RFID Scanners': ScanLine,
  Accessories: Package,
};

export default function StorePage() {
  const [activeTab, setActiveTab] = useState('shop');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [storeProducts, setStoreProducts] = useState(STORE_CATALOG);
  const [storeCategories, setStoreCategories] = useState(CATEGORIES);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const [deliveryForm, setDeliveryForm] = useState({
    phone: '',
    deliveryAddress: '',
    notes: '',
  });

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
        setDeliveryForm((prev) => ({
          phone: prev.phone || client.phone || '',
          deliveryAddress: prev.deliveryAddress || [client.address, client.city].filter(Boolean).join(', '),
          notes: prev.notes,
        }));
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
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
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
      window.dispatchEvent(new Event('viztags-store-orders-updated'));
      await loadData();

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

  const filteredCatalog = storeProducts.filter((item) => {
    const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.specs.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">VizTags Store</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={activeTab === 'shop' ? 'btn-primary text-xs sm:text-sm' : 'btn-secondary text-xs sm:text-sm'}
          >
            <ShoppingBag className="h-4 w-4" /> Shop Supplies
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Full: Product Catalog */}
          <div className={`${cart.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-5`}>
            <div className="card p-3.5 sm:p-4 flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                {searchOpen || search ? (
                  <div className="relative w-full sm:w-80 shrink-0">
                    <Search className="h-4 w-4 text-[#5A010E] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search RFID tags, printers, scanners..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-field pl-9 pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setSearchOpen(false);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Close search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    className="h-10 w-10 shrink-0 rounded-xl border border-[#5A010E]/20 bg-[#FAF6F0] text-[#5A010E] hover:bg-[#5A010E] hover:text-[#F2E6D4] flex items-center justify-center transition-colors shadow-2xs"
                    title="Search products"
                  >
                    <Search className="h-5 w-5" />
                  </button>
                )}
                <div className="flex-1 flex items-center gap-2 overflow-x-auto pb-1 flex-nowrap sm:flex-wrap">
                  {storeCategories.map((cat) => {
                    const selected = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          selected
                            ? 'bg-[#5A010E] border-[#5A010E] text-[#F2E6D4]'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-[#FAF6F0]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                cart.length > 0 ? 'xl:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4'
              } gap-4`}
            >
              {filteredCatalog.map((item) => {
                const inCart = cart.find((c) => c.id === item.id);
                const discountPct =
                  item.mrp && item.mrp > item.price
                    ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                    : 0;
                return (
                  <div
                    key={item.id}
                    className={`group rounded-xl bg-white border border-slate-200/90 overflow-hidden flex flex-col justify-between transition-all duration-200 hover:shadow-lg ${
                      inCart ? 'ring-2 ring-[#5A010E]/30 border-[#5A010E]/40' : ''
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
                          <div className="flex items-center justify-between bg-[#FAF6F0] border border-[#5A010E]/20 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, -1)}
                              className="h-7 w-8 rounded-md bg-white text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-xs font-bold text-slate-900">
                              {inCart.quantity} in Cart
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, 1)}
                              className="h-7 w-8 rounded-md bg-white text-[#5A010E] hover:bg-[#5A010E] hover:text-white flex items-center justify-center transition-colors"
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
                <div className="sm:col-span-2 lg:col-span-3 card p-8 text-center text-sm text-slate-500">
                  No supplies match your search.
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Cart & COD Checkout (Only shown when items are added) */}
          {cart.length > 0 && (
          <div className="lg:col-span-4 card p-4 sm:p-5 lg:sticky lg:top-2 lg:max-h-[calc(100dvh-6.5rem)] flex flex-col border-[#5A010E]/20 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#5A010E]" /> Order Summary
              </h2>
              <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-bold text-[#5A010E]">
                {cartItemCount} item(s)
              </span>
            </div>

            <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col min-h-0 pt-3">
              <div className="flex-1 overflow-y-auto overscroll-contain pr-1 space-y-3">
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          ₹{item.price.toLocaleString('en-IN')} × {item.quantity} ={' '}
                          <strong className="text-slate-800">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 shrink-0"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Payment Method
                  </span>
                  <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold">
                    Cash on Delivery (COD)
                  </span>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700">Contact Phone *</label>
                  <input
                    required
                    placeholder="Phone number..."
                    className="input-field mt-1"
                    value={deliveryForm.phone}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Delivery Address *</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Shop / delivery address..."
                    className="input-field mt-1"
                    value={deliveryForm.deliveryAddress}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryAddress: e.target.value })}
                  />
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
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 space-y-2.5 shrink-0 bg-white">
                <div className="flex items-center justify-between text-sm font-bold text-slate-900">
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
              </div>
            </form>
          </div>
          )}
        </div>
      ) : (
        /* My Orders Tab */
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord._id} className="card overflow-hidden border border-slate-200/90 shadow-xs">
              {/* Top Order Header Strip */}
              <div className="bg-[#FAF6F0]/85 px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#5A010E] bg-white px-2.5 py-0.5 rounded-lg border border-[#5A010E]/15">
                    {ord.orderNumber}
                  </span>
                  <StatusBadge status={ord.status} />
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {ord.paymentMethod}
                  </span>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {new Date(ord.createdAt).toLocaleString()}
                </span>
              </div>

              {/* Order Items Grid */}
              <div className="p-4 sm:p-5 bg-white space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
                  {ord.items.map((it, idx) => {
                    const catalogMatch =
                      STORE_CATALOG.find((c) => c.id === it.itemId) ||
                      STORE_CATALOG.find((c) => c.name === it.name);
                    return (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#FAFAF9] border border-slate-200/80 p-3 flex items-center justify-between gap-3 hover:border-[#5A010E]/25 transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-semibold text-[13px] text-slate-900 leading-snug line-clamp-2">
                            {it.name}
                          </p>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="rounded-md bg-[#F2E6D4]/70 px-2 py-0.5 text-[10px] font-semibold text-[#5A010E]">
                              {it.category}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              Qty: {it.quantity}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-bold text-sm text-[#5A010E] text-right">
                            ₹{Number(it.subtotal || 0).toLocaleString('en-IN')}
                          </span>
                          {catalogMatch?.image && (
                            <img
                              src={catalogMatch.image}
                              alt={it.name}
                              className="h-16 w-16 rounded-xl object-cover border border-slate-200 bg-white shadow-2xs shrink-0"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {ord.adminNote && (
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 px-3.5 py-2 text-xs text-amber-900">
                    <strong>Update Note:</strong> {ord.adminNote}
                  </div>
                )}
              </div>

              {/* Bottom Summary Footer */}
              <div className="bg-slate-50/80 px-4 sm:px-5 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 truncate">
                  Delivery: <strong className="text-slate-800">{ord.deliveryAddress}</strong>
                  {ord.phone ? ` • ${ord.phone}` : ''}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A010E] px-3 py-1 text-xs font-bold text-[#F2E6D4] shadow-2xs">
                  Total: ₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          ))}

          {orders.length === 0 && (
            <div className="card p-10 text-center space-y-2">
              <ShoppingBag className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-600">No orders placed yet.</p>
              <button type="button" onClick={() => setActiveTab('shop')} className="btn-primary mx-auto text-xs">
                Browse Supplies
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
