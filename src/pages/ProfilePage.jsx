import React, { useEffect, useState } from 'react';
import api, { TOKEN_KEYS } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ErrorAlert } from '../components/Common';
import { ShieldCheck, Save, Lock } from 'lucide-react';

export default function ProfilePage({ embedded = false }) {
  const { user, refreshSessions } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      phone: user.clientId?.phone || '',
      address: user.clientId?.address || '',
    });
  }, [user]);

  const roleLabel =
    user?.role === 'superadmin'
      ? 'Super Admin'
      : user?.role === 'admin'
        ? 'City Admin'
        : 'Client Business';

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const payload = {
        name: form.name,
        email: form.email,
      };
      if (form.password.trim()) payload.password = form.password.trim();
      if (user?.role === 'client') {
        payload.phone = form.phone;
        payload.address = form.address;
      }

      const { data } = await api.put('/auth/profile', payload);
      if (data?.user && user?.role && TOKEN_KEYS[user.role]) {
        localStorage.setItem(TOKEN_KEYS[user.role].user, JSON.stringify(data.user));
      }
      await refreshSessions();
      setForm((prev) => ({ ...prev, password: '' }));
      setSavedMsg('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={embedded ? 'space-y-4' : 'max-w-2xl mx-auto space-y-6'}>
      {!embedded && (
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">My Profile</h1>
        </div>
      )}

      <ErrorAlert message={error} onClose={() => setError('')} />
      {savedMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {savedMsg}
        </div>
      )}

      <div className="card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <div className="h-12 w-12 rounded-2xl bg-[#5A010E] text-[#F5C542] flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#F2E6D4] border border-[#5A010E]/15 px-3 py-1 text-xs font-bold text-[#5A010E] shrink-0">
            <Lock className="h-3 w-3" /> {roleLabel}
          </span>
        </div>

        <form onSubmit={handleSave} autoComplete="off" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700">Position / Role (Locked)</label>
              <input
                disabled
                className="input-field mt-1 bg-slate-100 opacity-75 cursor-not-allowed font-semibold"
                value={roleLabel}
              />
            </div>

            {user?.role === 'admin' && (
              <div>
                <label className="text-xs font-semibold text-slate-700">Assigned City (Locked)</label>
                <input
                  disabled
                  className="input-field mt-1 bg-slate-100 opacity-75 cursor-not-allowed font-semibold"
                  value={user?.city ? `${user.city}${user.state ? `, ${user.state}` : ''}` : 'All / Unassigned'}
                />
              </div>
            )}

            {user?.role === 'client' && (
              <div>
                <label className="text-xs font-semibold text-slate-700">Shop / Business (Locked)</label>
                <input
                  disabled
                  className="input-field mt-1 bg-slate-100 opacity-75 cursor-not-allowed font-semibold"
                  value={user?.clientId?.businessName || '—'}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700">Full Name *</label>
              <input
                required
                className="input-field mt-1"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Email *</label>
              <input
                type="email"
                required
                className="input-field mt-1"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          {user?.role === 'client' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">Phone</label>
                <input
                  className="input-field mt-1"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Address</label>
                <input
                  className="input-field mt-1"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700">New Password (optional)</label>
            <input
              type="password"
              minLength={6}
              autoComplete="new-password"
              placeholder="Leave blank to keep current password"
              className="input-field mt-1"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto px-6">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
