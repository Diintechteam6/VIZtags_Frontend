import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { TOKEN_KEYS } from '../services/api';
import {
  LayoutDashboard,
  Users,
  Building2,
  Settings,
  Package,
  Tags,
  Printer,
  ScanLine,
  Boxes,
  ClipboardCheck,
  FileBarChart,
  Bell,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Search,
  LogIn,
  CreditCard,
  Receipt,
  HelpCircle,
  Store,
  ShoppingBag,
  ShieldCheck,
  Wrench,
} from 'lucide-react';

export default function Layout({ children }) {
  const { user, activeClientId, selectClientContext } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [expandedClientId, setExpandedClientId] = useState(null);
  const [adminClients, setAdminClients] = useState(() => user?.assignedClients || []);
  const [unreadCount, setUnreadCount] = useState(0);
  const [storeOrdersCount, setStoreOrdersCount] = useState(0);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => setCartDrawerOpen(Boolean(e?.detail?.open));
    window.addEventListener('viztags-cart-drawer', handler);
    return () => window.removeEventListener('viztags-cart-drawer', handler);
  }, []);

  const notifRoute =
    user?.role === 'superadmin'
      ? '/superadmin/notifications'
      : user?.role === 'admin'
        ? '/admin/notifications'
        : '/client/notifications';

  const profileRoute =
    user?.role === 'superadmin'
      ? '/superadmin/profile'
      : user?.role === 'admin'
        ? '/admin/profile'
        : '/client/profile';

  const settingsRoute =
    user?.role === 'superadmin'
      ? '/superadmin/settings'
      : user?.role === 'admin'
        ? '/admin/settings'
        : '/client/settings';

  useEffect(() => {
    if (!user?.role) return;
    let active = true;
    const fetchUnread = async () => {
      try {
        if (user.role === 'superadmin') {
          const [notifRes, ordersRes] = await Promise.all([
            api.get('/superadmin/notifications'),
            api.get('/superadmin/store-orders'),
          ]);
          if (active) {
            setUnreadCount((notifRes.data.inbox || []).filter((n) => !n.isRead).length);
            setStoreOrdersCount(
              (ordersRes.data.orders || []).filter((o) => o.status === 'pending' || o.status === 'accepted').length
            );
          }
        } else if (user.role === 'admin') {
          const [notifRes, ordersRes] = await Promise.all([
            api.get('/admin/notifications'),
            api.get('/admin/store-orders'),
          ]);
          if (active) {
            setUnreadCount((notifRes.data.inbox || []).filter((n) => !n.isRead).length);
            setStoreOrdersCount((ordersRes.data.orders || []).filter((o) => o.status === 'pending').length);
          }
        } else if (user.role === 'client') {
          const { data } = await api.get('/notifications');
          if (active) {
            setUnreadCount(
              (data.notifications || []).filter(
                (n) =>
                  !n.isRead &&
                  (n.senderRole === 'admin' ||
                    n.senderRole === 'superadmin' ||
                    (n.type !== 'low_stock' && n.type !== 'discrepancy'))
              ).length
            );
          }
        }
      } catch {
        // ignore background badge fetch errors
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    window.addEventListener('viztags-notifications-updated', fetchUnread);
    window.addEventListener('viztags-store-orders-updated', fetchUnread);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('viztags-notifications-updated', fetchUnread);
      window.removeEventListener('viztags-store-orders-updated', fetchUnread);
    };
  }, [user?.role, user?._id, location.pathname]);

  const handleLoginAsClient = async (clientId) => {
    try {
      const { data } = await api.post(`/admin/clients/${clientId}/impersonate`);
      localStorage.setItem(TOKEN_KEYS.client.access, data.accessToken);
      localStorage.setItem(TOKEN_KEYS.client.refresh, data.refreshToken);
      localStorage.setItem(TOKEN_KEYS.client.user, JSON.stringify(data.user));
      localStorage.setItem('viztags_client_id', clientId);
      window.open('/client', '_blank', 'noopener,noreferrer');
    } catch {
      // handled by caller or user
    }
  };

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const fetchAdminClients = () => {
      api
        .get('/admin/clients')
        .then((res) => {
          const list = res.data?.clients || [];
          setAdminClients(list);
          if (activeClientId && !list.some((c) => c._id === activeClientId)) {
            selectClientContext('');
          }
        })
        .catch(() => { });
    };
    fetchAdminClients();
    window.addEventListener('viztags-admin-clients-updated', fetchAdminClients);
    return () => window.removeEventListener('viztags-admin-clients-updated', fetchAdminClients);
  }, [user?.role, user?._id]);

  const navByRole = {
    superadmin: [
      { to: '/superadmin', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/superadmin/admins', label: 'Admin', icon: Users },
      { to: '/superadmin/clients', label: 'Client', icon: Building2 },
      { to: '/superadmin/orders', label: 'Orders', icon: Store },
      { to: '/superadmin/notifications', label: 'Notifications', icon: Bell },
    ],
    admin: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/clients', label: 'Clients', icon: Building2 },
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell },
      { divider: true, label: 'Client Operations' },
    ],
    client: [
      { to: '/client', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/client/products', label: 'Products', icon: Package },
      { to: '/client/rfid-tags', label: 'RFID Tags', icon: Tags },
      { to: '/client/printing', label: 'RFID Printing', icon: Printer },
      { to: '/client/scanning', label: 'RFID Scanner', icon: ScanLine },
      { to: '/client/inventory', label: 'Inventory & Verify', icon: ClipboardCheck },
      { to: '/client/audit', label: 'Audit', icon: ShieldCheck },
      { to: '/client/checkout', label: 'Billing', icon: CreditCard },
      { to: '/client/reports', label: 'Reports', icon: FileBarChart },
      { to: '/client/store', label: 'Store', icon: Store },
      { to: '/client/tools', label: 'Tools', icon: Wrench },
      { to: '/client/notifications', label: 'Help', icon: HelpCircle },
    ],
  };

  const navItems = navByRole[user?.role] || [];
  const footerNavItems = [{ to: settingsRoute, label: 'Settings', icon: Settings }];
  const activeNavItem = [...navItems, ...footerNavItems].find(
    (item) =>
      !item.divider &&
      (item.to === location.pathname ||
        (item.to === '/client/store' && location.pathname.startsWith('/client/store')))
  );
  const headerTitle = activeNavItem?.label || 'Dashboard';

  return (
    <div className="h-[100dvh] overflow-hidden flex bg-white font-sans text-slate-900">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#5A010E]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed-height Sidebar (slides 80% left when right-side cart popup is open) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-[100dvh] w-64 bg-[#5A010E] text-[#F2E6D4] flex flex-col overflow-hidden transition-all duration-300 lg:static lg:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${cartDrawerOpen ? 'lg:-ml-[12.8rem]' : 'lg:ml-0'}`}
      >
        <div className="flex items-center justify-between h-16 px-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden bg-[#06112B] shadow-sm shrink-0">
              <img src="/viztags-logo.jpg" alt="VizTags" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="block text-xl font-bold tracking-tight text-white leading-tight">VizTags</span>
              {user?.role === 'client' && user?.clientId?.businessName && (
                <span className="block text-[11px] font-semibold text-[#F5C542] truncate leading-tight">
                  {user.clientId.businessName}
                </span>
              )}
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#F2E6D4]/80 hover:text-white shrink-0">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item, idx) => {
            if (item.divider) {
              const filteredClients = adminClients.filter((c) => {
                const q = clientSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  (c.businessName || '').toLowerCase().includes(q) ||
                  (c.businessType || '').toLowerCase().includes(q)
                );
              });
              return (
                <div key={idx} className="pt-4 pb-1">
                  <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#F5C542]/80">
                    {item.label}
                  </div>
                  {user?.role === 'admin' && (
                    <div className="space-y-2">
                      <div className="relative px-1">
                        <Search className="h-3.5 w-3.5 text-[#F2E6D4]/55 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={clientSearch}
                          onChange={(e) => setClientSearch(e.target.value)}
                          placeholder="Search client..."
                          className="w-full rounded-lg bg-white/10 border border-white/15 pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-[#F2E6D4]/50 focus:outline-none focus:border-[#F5C542]/60"
                        />
                      </div>
                      <div className="space-y-1">
                        {filteredClients.length > 0 ? (
                          filteredClients.map((c) => {
                            const isOpen = expandedClientId === c._id;
                            return (
                              <div key={c._id} className="rounded-xl overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => setExpandedClientId((prev) => (prev === c._id ? null : c._id))}
                                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all ${isOpen
                                    ? 'bg-white/15 text-[#F5C542]'
                                    : 'text-[#F2E6D4]/85 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                  <span className="flex items-center gap-2.5 min-w-0">
                                    <Building2 className="h-3.5 w-3.5 shrink-0 text-[#F5C542]/80" />
                                    <span className="truncate">{c.businessName}</span>
                                  </span>
                                  <ChevronDown
                                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''
                                      }`}
                                  />
                                </button>
                                {isOpen && (
                                  <div className="mt-1 ml-3 pl-3 pr-1 pb-1.5 border-l border-white/15 space-y-1.5">
                                    <p className="text-[10px] text-[#F2E6D4]/65 truncate">
                                      {c.businessType}{c.city ? ` • ${c.city}` : ''}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => handleLoginAsClient(c._id)}
                                      className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#F5C542] hover:bg-[#F5C542]/90 px-2.5 py-1.5 text-xs font-bold text-[#5A010E] transition-colors"
                                    >
                                      <LogIn className="h-3.5 w-3.5" /> Login
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <p className="px-3 py-1.5 text-[11px] text-[#F2E6D4]/60">
                            {adminClients.length === 0
                              ? `No clients in ${user?.city || 'assigned list'}`
                              : 'No matching clients'}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to === '/client/store' && location.pathname.startsWith('/client/store'));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all outline-none focus:outline-none ${active
                  ? 'bg-[#F5C542] text-[#5A010E] font-bold shadow-sm'
                  : 'text-[#F2E6D4]/85 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#5A010E]' : 'text-[#F5C542]/80'}`} />
                <span className="flex-1">{item.label}</span>
                {item.to.endsWith('/notifications') && unreadCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${active ? 'bg-[#5A010E] text-[#F5C542]' : 'bg-rose-600 text-white'
                      }`}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
                {item.to.endsWith('/orders') && storeOrdersCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${active ? 'bg-[#5A010E] text-[#F5C542]' : 'bg-rose-600 text-white'
                      }`}
                  >
                    {storeOrdersCount > 99 ? '99+' : storeOrdersCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-white/10 shrink-0">
          {footerNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to === '/client/store' && location.pathname.startsWith('/client/store'));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all outline-none focus:outline-none ${
                  active
                    ? 'bg-[#F5C542] text-[#5A010E] shadow-md'
                    : 'bg-white/5 hover:bg-white/12 text-[#F2E6D4] border border-white/10'
                }`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 transition-colors ${
                    active ? 'bg-[#5A010E]/15 text-[#5A010E]' : 'bg-[#F5C542]/15 text-[#F5C542]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className={`block text-sm leading-tight ${active ? 'font-bold' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </div>
                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                    active ? 'text-[#5A010E]/80' : 'text-[#F2E6D4]/50'
                  }`}
                />
              </Link>
            );
          })}
        </div>
      </aside>

      {/* Main Content: Header stays locked at top full-width, ONLY <main> shifts for right drawer */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden bg-[#FAFAF9] text-slate-900 transition-all duration-300">
        <header className="h-16 bg-[#F2E6D4] border-b border-[#5A010E]/15 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#5A010E] hover:bg-white/60 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {cartDrawerOpen && (
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  window.dispatchEvent(new CustomEvent('viztags-cart-drawer-close'));
                }}
                className="hidden lg:inline-flex items-center justify-center h-8 w-8 rounded-xl bg-white/90 hover:bg-white border border-[#5A010E]/20 text-[#5A010E] shadow-2xs transition-colors shrink-0"
                title="Show Menu & Close Cart"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-2 min-w-0">
              {user?.role === 'client' && user?.clientId?.logo && (
                <img
                  src={user.clientId.logo}
                  alt={user.clientId.businessName || 'Shop Logo'}
                  className="h-7 w-7 rounded-lg object-cover border border-[#5A010E]/20 shrink-0"
                />
              )}
              <h2 className="text-xs sm:text-sm font-bold text-[#5A010E] truncate">
                {headerTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {user?.role === 'client' && (
              <button
                type="button"
                onClick={() => navigate('/client/notifications', { state: { tab: 'inbox' } })}
                className="relative h-9 w-9 rounded-full bg-white/80 hover:bg-white border border-[#5A010E]/15 text-[#5A010E] flex items-center justify-center transition-colors shadow-2xs shrink-0"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5A010E] text-[#F5C542] text-[10px] font-bold flex items-center justify-center border-2 border-[#F2E6D4]">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}
            <span className="inline-flex items-center rounded-full bg-[#F5C542] border border-[#5A010E]/15 px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs font-bold text-[#5A010E] capitalize shadow-xs shrink-0">
              {user?.role === 'client'
                ? user?.name || user?.clientId?.ownerName || user?.clientId?.businessName || user?.role
                : user?.role}
            </span>
          </div>
        </header>

        <main
          key={activeClientId || 'default'}
          className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 w-full mx-auto transition-all duration-300 ${
            cartDrawerOpen ? 'lg:pr-[21.5rem] max-w-none' : 'max-w-7xl'
          }`}
        >
          {user?.role === 'admin' && (!activeClientId || adminClients.length === 0) && location.pathname.startsWith('/client/') ? (
            <div className="card p-10 text-center space-y-2 max-w-lg mx-auto mt-10">
              <Building2 className="h-8 w-8 text-[#5A010E]/40 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                {adminClients.length === 0 ? `No Clients in ${user?.city || 'Your Region'}` : 'No Client Selected'}
              </p>
              <p className="text-xs text-slate-500">
                {adminClients.length === 0
                  ? 'Once a client is registered for this city, select them here to manage their operations.'
                  : 'Select a client from Client Operations in the sidebar to view and manage their data.'}
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
