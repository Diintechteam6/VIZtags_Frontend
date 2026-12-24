import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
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
  LogOut,
  Menu,
  X,
  Radio,
  ShieldCheck,
  ChevronDown,
  Check,
} from 'lucide-react';

export default function Layout({ children }) {
  const { user, logout, activeClientId, selectClientContext } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clientMenuOpen, setClientMenuOpen] = useState(false);
  const [adminClients, setAdminClients] = useState(() => user?.assignedClients || []);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    api
      .get('/admin/clients')
      .then((res) => {
        const list = res.data?.clients || [];
        setAdminClients(list);
        if (activeClientId && !list.some((c) => c._id === activeClientId)) {
          selectClientContext('');
        }
      })
      .catch(() => {});
  }, [user?.role, user?._id]);

  const handleLogout = async () => {
    const role = user?.role;
    await logout(role);
    if (role === 'superadmin') navigate('/superadmin/login');
    else if (role === 'admin') navigate('/admin/login');
    else if (role === 'client') navigate('/client/login');
    else navigate('/login');
  };

  const navByRole = {
    superadmin: [
      { to: '/superadmin', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/superadmin/clients', label: 'Client', icon: Building2 },
      { to: '/superadmin/admins', label: 'Admin', icon: Users },
      { to: '/superadmin/settings', label: 'Settings', icon: Settings },
    ],
    admin: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/clients', label: 'Clients', icon: Building2 },
      { divider: true, label: 'Client Operations' },
      { to: '/client/products', label: 'Products', icon: Package },
      { to: '/client/rfid-tags', label: 'RFID Tags', icon: Tags },
      { to: '/client/printing', label: 'RFID Printing', icon: Printer },
      { to: '/client/scanning', label: 'RFID Scanner', icon: ScanLine },
      { to: '/client/inventory', label: 'Inventory & Verify', icon: Boxes },
      { to: '/client/reports', label: 'Reports & Logs', icon: FileBarChart },
    ],
    client: [
      { to: '/client', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/client/products', label: 'Products', icon: Package },
      { to: '/client/rfid-tags', label: 'RFID Tags', icon: Tags },
      { to: '/client/printing', label: 'RFID Printing', icon: Printer },
      { to: '/client/scanning', label: 'RFID Scanner', icon: ScanLine },
      { to: '/client/inventory', label: 'Inventory & Verify', icon: ClipboardCheck },
      { to: '/client/reports', label: 'Reports', icon: FileBarChart },
      { to: '/client/notifications', label: 'Notifications', icon: Bell },
      { to: '/client/settings', label: 'Settings', icon: Settings },
    ],
  };

  const navItems = navByRole[user?.role] || [];

  return (
    <div className="h-[100dvh] overflow-hidden flex bg-white font-sans text-slate-900">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#5A010E]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed-height Sidebar (never scrolls away on mobile or desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-[100dvh] w-64 bg-[#5A010E] text-[#F2E6D4] flex flex-col overflow-hidden transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5C542] text-[#5A010E] shadow-sm">
              <Radio className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">VIZtags</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#F2E6D4]/80 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item, idx) => {
            if (item.divider) {
              const activeClientName =
                adminClients.find((c) => c._id === activeClientId)?.businessName || 'Select Client';
              return (
                <div key={idx} className="pt-4 pb-1">
                  <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#F5C542]/80">
                    {item.label}
                  </div>
                  {user?.role === 'admin' && (
                    <div className="mb-1">
                      <button
                        type="button"
                        onClick={() => setClientMenuOpen((prev) => !prev)}
                        className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-[#F2E6D4]/90 hover:bg-white/10 hover:text-white transition-all"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Building2 className="h-4 w-4 shrink-0 text-[#F5C542]/80" />
                          <span className="truncate">{activeClientName}</span>
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#F5C542]/80 transition-transform ${
                            clientMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {clientMenuOpen && (
                        <div className="mt-1 ml-4 pl-3 border-l border-white/15 space-y-1">
                          {adminClients.length > 0 ? (
                            adminClients.map((c) => {
                              const selected = c._id === activeClientId;
                              return (
                                <button
                                  key={c._id}
                                  type="button"
                                  onClick={() => {
                                    selectClientContext(c._id);
                                    setClientMenuOpen(false);
                                    setSidebarOpen(false);
                                    if (!location.pathname.startsWith('/client/')) {
                                      navigate('/client/products');
                                    }
                                  }}
                                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                                    selected
                                      ? 'bg-[#F5C542]/20 text-[#F5C542] font-semibold'
                                      : 'text-[#F2E6D4]/75 hover:bg-white/10 hover:text-white'
                                  }`}
                                >
                                  <span className="truncate">{c.businessName}</span>
                                  {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                                </button>
                              );
                            })
                          ) : (
                            <p className="px-2.5 py-1.5 text-[11px] text-[#F2E6D4]/60">
                              No clients in {user?.city || 'assigned list'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            }
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#F5C542] text-[#5A010E] font-bold shadow-sm'
                    : 'text-[#F2E6D4]/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#5A010E]' : 'text-[#F5C542]/80'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-[#43010A]/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-[#F2E6D4] flex items-center justify-center text-[#5A010E] shadow-xs">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user?.role === 'superadmin' ? 'Super Admin' : user?.name}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#F2E6D4] hover:bg-[#F5C542] px-3 py-2 text-xs font-bold text-[#5A010E] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content: Header stays locked at top, ONLY <main> scrolls */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden bg-[#FAFAF9] text-slate-900">
        <header className="h-16 bg-[#F2E6D4] border-b border-[#5A010E]/15 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#5A010E] hover:bg-white/60 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-[#5A010E] truncate">
                {user?.role === 'client' && user?.clientId?.businessName
                  ? user.clientId.businessName
                  : user?.role === 'superadmin'
                  ? 'VIZtags Platform Administration'
                  : 'VIZtags Admin Operations'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'client' && (
              <Link
                to="/client/notifications"
                className="rounded-lg p-2 text-[#5A010E]/80 hover:bg-white/70 hover:text-[#5A010E] transition-colors"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
              </Link>
            )}
            <span className="inline-flex items-center rounded-full bg-[#F5C542] border border-[#5A010E]/15 px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs font-bold text-[#5A010E] capitalize shadow-xs shrink-0">
              {user?.role}
            </span>
          </div>
        </header>

        <main
          key={activeClientId || 'default'}
          className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto"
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
