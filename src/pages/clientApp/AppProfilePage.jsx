import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ErrorAlert } from '../../components/Common';
import { User, Mail, Lock, Eye, EyeOff, LogOut, CheckCircle2, Building2 } from 'lucide-react';

export default function AppProfilePage() {
  const { sessions, logout, fetchAllSessions } = useAuth();
  const navigate = useNavigate();
  const user = sessions?.client;

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = { name: name.trim(), email: email.trim() };
      if (password.trim()) payload.password = password.trim();
      await api.put('/auth/profile', payload);
      setPassword('');
      await fetchAllSessions();
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout('client');
    navigate('/client/app/login', { replace: true });
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">Profile &amp; Settings</h2>
        <p className="text-xs text-slate-500">Manage your account details &amp; password</p>
      </div>

      {/* Store & User Summary Card */}
      <div className="card p-5 flex items-center gap-3.5">
        <div className="h-12 w-12 rounded-2xl bg-[#5A010E] text-[#F2E6D4] font-extrabold text-lg flex items-center justify-center shrink-0">
          {(user?.name || 'C').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 truncate">{user?.name || 'Client User'}</h3>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          {user?.clientId?.businessName && (
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A010E] mt-1">
              <Building2 className="h-3 w-3" /> {user.clientId.businessName}
            </p>
          )}
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Profile & Password Form */}
      <form onSubmit={handleSave} className="card p-5 space-y-3.5">
        <div>
          <label className="text-xs font-semibold text-slate-700">Full Name</label>
          <div className="relative mt-1">
            <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              required
              className="input-field pl-9 text-xs"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">Email Address</label>
          <div className="relative mt-1">
            <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              className="input-field pl-9 text-xs"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">New Password (Optional)</label>
          <div className="relative mt-1">
            <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Leave blank to keep current password"
              className="input-field pl-9 pr-10 text-xs"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full py-2.5 text-xs justify-center">
          {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>

      {/* Logout Card */}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full py-3 px-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-rose-100 transition-colors"
      >
        <LogOut className="h-4 w-4" /> Logout from VIZTags App
      </button>
    </div>
  );
}
