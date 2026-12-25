import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ProfilePage from '../ProfilePage';
import { Settings, MapPin, ShieldCheck, LogOut } from 'lucide-react';

export default function AdminSettings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout('admin');
    navigate('/admin/login');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Admin Settings</h1>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Settings className="h-5 w-5 text-[#5A010E]" />
          <h2 className="text-base font-bold text-slate-900">Operations Territory</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-slate-500 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#5A010E]" /> Assigned City
            </span>
            <span className="font-semibold text-slate-900">{user?.city || 'Not assigned'}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-slate-500">State</span>
            <span className="font-semibold text-slate-900">{user?.state || '—'}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-slate-500 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#5A010E]" /> Role
            </span>
            <span className="font-semibold text-[#5A010E]">City Operations Admin</span>
          </div>
        </div>
      </div>

      <ProfilePage embedded />

      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Account Session</h2>
          <p className="text-xs text-slate-500 mt-0.5">Sign out from your Admin session on this device.</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-5 py-2.5 text-sm font-semibold text-rose-700 transition-colors shrink-0"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
