import React, { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../../components/Common';
import {
  Layers,
  Package,
  Boxes,
  Tags,
  User,
  LogOut,
  Download,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/client/app/layout', label: 'Layout', icon: Layers },
  { to: '/client/app/products', label: 'Products', icon: Package },
  { to: '/client/app/inventory', label: 'Inventory', icon: Boxes },
  { to: '/client/app/rfid', label: 'RFID', icon: Tags },
  { to: '/client/app/profile', label: 'Profile', icon: User },
];

export default function ClientAppShell() {
  const { sessions, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (loading) return <LoadingSpinner text="Loading VIZTags App..." />;

  const user = sessions?.client;
  if (!user) {
    return <Navigate to="/client/app/login" replace />;
  }

  const businessName = user.clientId?.businessName || user.name || 'My Store';
  const currentTab =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0];

  const handleLogout = async () => {
    await logout('client');
    navigate('/client/app/login', { replace: true });
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-[#F2E6D4]/40 text-slate-900 flex flex-col md:flex-row">
      {/* Desktop / Laptop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#5A010E] text-[#F2E6D4] z-30 shadow-xl">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <img
            src="/viztags-logo.jpg"
            alt="VIZTags"
            className="h-10 w-10 rounded-xl object-cover bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight text-white truncate">VizTags</p>
            <p className="text-[11px] text-[#F5C542] font-medium truncate">{businessName}</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                    isActive
                      ? 'bg-[#F5C542] text-[#5A010E] font-bold shadow-sm'
                      : 'font-medium text-[#F2E6D4]/85 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#F2E6D4]/85 hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Top App Bar */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-[#5A010E] text-[#F2E6D4] px-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/viztags-logo.jpg"
            alt="VIZTags"
            className="h-8 w-8 rounded-lg object-cover bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-white leading-tight truncate">
              {currentTab.label}
            </h1>
            <p className="text-[10px] text-[#F2E6D4]/75 truncate">{businessName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/client/app/profile')}
            className="h-8 w-8 rounded-full bg-[#F5C542] text-[#5A010E] text-xs font-extrabold flex items-center justify-center"
            title="Profile"
          >
            {(user.name || 'C').charAt(0).toUpperCase()}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-8 flex flex-col min-h-screen">
        {/* Desktop Top Header Bar (matches main VizTags theme) */}
        <header className="hidden md:flex sticky top-0 z-20 h-14 bg-[#FAF6F0]/95 backdrop-blur border-b border-[#E6DCD0] px-6 items-center justify-between shrink-0">
          <span className="text-sm font-bold text-[#5A010E]">{currentTab.label}</span>
          <button
            type="button"
            onClick={() => navigate('/client/app/profile')}
            className="rounded-full bg-[#F5C542] text-[#5A010E] px-3.5 py-1 text-xs font-bold shadow-2xs hover:brightness-95 transition"
          >
            {user.name || businessName}
          </button>
        </header>

        <div className="w-full p-4 sm:p-6 lg:p-8 flex-1">
          <Outlet />
        </div>
      </main>

      {/* Ultra-Compact Single-Row Bottom-Right Install App Pill */}
      {installPrompt && !installDismissed && (
        <div className="fixed bottom-20 right-3 md:bottom-5 md:right-5 z-50 rounded-full bg-white border border-[#5A010E]/20 shadow-lg px-2 py-1 flex items-center gap-1.5">
          <img
            src="/viztags-logo.jpg"
            alt="VIZTags"
            className="h-5 w-5 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <span className="text-[10px] font-bold text-slate-800 whitespace-nowrap">
            VIZTags App
          </span>
          <button
            type="button"
            onClick={handleInstall}
            className="rounded-full bg-[#5A010E] text-[#F2E6D4] hover:bg-[#43010A] px-2 py-0.5 text-[9px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <Download className="h-2.5 w-2.5" /> Install
          </button>
          <button
            type="button"
            onClick={() => setInstallDismissed(true)}
            className="p-0.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 shrink-0"
            aria-label="Close install popup"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Mobile & Tablet Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6DCD0] shadow-[0_-6px_24px_rgba(90,1,14,0.08)]">
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                    isActive ? 'text-[#5A010E]' : 'text-slate-400 hover:text-slate-700'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute top-0 inset-x-4 h-0.5 rounded-b-full bg-[#5A010E]" />
                    )}
                    <span
                      className={`px-3 py-1 rounded-full transition-colors ${
                        isActive ? 'bg-[#F5C542]/35 text-[#5A010E]' : ''
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className={isActive ? 'font-bold' : ''}>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
