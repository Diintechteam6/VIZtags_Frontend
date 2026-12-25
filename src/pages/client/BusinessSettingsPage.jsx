import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { TOKEN_KEYS } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Save, MapPin, Plus, Trash2, LogOut, ShieldCheck, Lock } from 'lucide-react';

export default function BusinessSettingsPage() {
  const { user, logout, refreshSessions } = useAuth();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [accountEmail, setAccountEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [locations, setLocations] = useState([]);
  const [locForm, setLocForm] = useState({ locationName: '', address: '', locationType: 'store' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, lRes] = await Promise.all([api.get('/client/settings'), api.get('/locations')]);
      setClient(sRes.data.client);
      setLocations(lRes.data.locations);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (user?.email) setAccountEmail(user.email);
  }, [user?.email]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const [{ data }, profileRes] = await Promise.all([
        api.put('/client/settings', client),
        api.put('/auth/profile', {
          name: client.ownerName,
          email: accountEmail,
          phone: client.phone || '',
          address: client.address || '',
          ...(newPassword.trim() ? { password: newPassword.trim() } : {}),
        }),
      ]);
      setClient(data.client);
      const role = user?.role || 'client';
      if (profileRes?.data?.user && TOKEN_KEYS[role]) {
        localStorage.setItem(TOKEN_KEYS[role].user, JSON.stringify(profileRes.data.user));
      }
      await refreshSessions();
      setNewPassword('');
      setSavedMsg('Profile & Business settings updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();
    try {
      await api.post('/locations', locForm);
      setLocForm({ locationName: '', address: '', locationType: 'store' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add location');
    }
  };

  const handleDeleteLocation = async (id) => {
    await api.delete(`/locations/${id}`);
    loadData();
  };

  if (loading) return <LoadingSpinner />;
  if (!client) return <ErrorAlert message={error} onClose={() => setError('')} />;

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Profile &amp; Business Settings</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {savedMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            {client.logo ? (
              <img
                src={client.logo}
                alt={client.businessName}
                className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-xl bg-[#5A010E] text-[#F5C542] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-base font-bold text-slate-900 truncate">{client.ownerName || user?.name}</p>
              <p className="text-xs text-slate-500 truncate">{accountEmail || user?.email}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2E6D4] px-3 py-1 text-xs font-bold text-[#5A010E]">
            <Lock className="h-3 w-3" /> Client Business
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-700">Business Name</label>
            <input
              required
              className="input-field mt-1"
              value={client.businessName}
              onChange={(e) => setClient({ ...client, businessName: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Owner Name</label>
            <input
              required
              className="input-field mt-1"
              value={client.ownerName}
              onChange={(e) => setClient({ ...client, ownerName: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Login Email</label>
            <input
              type="email"
              required
              className="input-field mt-1"
              value={accountEmail}
              onChange={(e) => setAccountEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Phone</label>
            <input
              className="input-field mt-1"
              value={client.phone || ''}
              onChange={(e) => setClient({ ...client, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Address</label>
            <input
              className="input-field mt-1"
              value={client.address || ''}
              onChange={(e) => setClient({ ...client, address: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Duplicate Read Filter Window (ms)</label>
            <input
              type="number"
              className="input-field mt-1"
              value={client.settings?.duplicateReadWindowMs || 5000}
              onChange={(e) =>
                setClient({
                  ...client,
                  settings: { ...client.settings, duplicateReadWindowMs: Number(e.target.value) },
                })
              }
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-700">New Password (optional)</label>
          <input
            type="password"
            placeholder="Leave blank to keep current password"
            className="input-field mt-1"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <div className="flex justify-end pt-1">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {client.multiLocationEnabled && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Store / Warehouse Locations</h2>
          </div>
          <form onSubmit={handleAddLocation} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              required
              placeholder="Location Name"
              className="input-field"
              value={locForm.locationName}
              onChange={(e) => setLocForm({ ...locForm, locationName: e.target.value })}
            />
            <input
              placeholder="Address"
              className="input-field"
              value={locForm.address}
              onChange={(e) => setLocForm({ ...locForm, address: e.target.value })}
            />
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" /> Add Location
            </button>
          </form>
          <div className="divide-y divide-slate-100">
            {locations.map((loc) => (
              <div key={loc._id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-slate-900">{loc.locationName}</p>
                  <p className="text-xs text-slate-500">{loc.address || loc.locationType}</p>
                </div>
                <button onClick={() => handleDeleteLocation(loc._id)} className="text-rose-500 hover:text-rose-700 p-1">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Account Session</h2>
          <p className="text-xs text-slate-500 mt-0.5">Sign out from your store workspace on this device.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            const role = user?.role || 'client';
            await logout(role);
            navigate(role === 'admin' ? '/admin/login' : '/client/login');
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-5 py-2.5 text-sm font-semibold text-rose-700 transition-colors shrink-0"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
