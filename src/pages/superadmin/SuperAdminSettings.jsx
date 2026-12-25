import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import ProfilePage from '../ProfilePage';
import { Save, Settings, Shield, LogOut } from 'lucide-react';

export default function SuperAdminSettings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    api
      .get('/superadmin/settings')
      .then((res) => setSettings(res.data.settings))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const { data } = await api.put('/superadmin/settings', settings);
      setSettings(data.settings);
      setSavedMsg('Platform settings saved successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = (key) => {
    setSettings((prev) => ({
      ...prev,
      rolePermissions: {
        ...prev.rolePermissions,
        [key]: !prev.rolePermissions?.[key],
      },
    }));
  };

  if (loading) return <LoadingSpinner />;
  if (!settings) return <ErrorAlert message={error} onClose={() => setError('')} />;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-3xl font-bold text-slate-900">Platform Settings</h1>
          <p className="text-sm text-slate-500"></p>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {savedMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General & RFID Defaults */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Settings className="h-5 w-5 text-[#5A010E]" />
            <h2 className="text-base font-bold text-slate-900">General &amp; RFID Defaults</h2>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Platform Name</label>
            <input
              className="input-field mt-1"
              value={settings.platformName || ''}
              onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700">Default Duplicate Read Window (ms)</label>
              <input
                type="number"
                className="input-field mt-1"
                value={settings.defaultDuplicateReadWindowMs || 5000}
                onChange={(e) =>
                  setSettings({ ...settings, defaultDuplicateReadWindowMs: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Default Low Stock Threshold</label>
              <input
                type="number"
                className="input-field mt-1"
                value={settings.defaultLowStockThreshold || 10}
                onChange={(e) => setSettings({ ...settings, defaultLowStockThreshold: Number(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Default GS1 EPC Hex Prefix</label>
            <input
              className="input-field mt-1 font-mono uppercase"
              maxLength={4}
              value={settings.systemPreferences?.epcPrefix || 'E280'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  systemPreferences: { ...settings.systemPreferences, epcPrefix: e.target.value.toUpperCase() },
                })
              }
            />
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center justify-between rounded-xl border border-slate-200/80 px-4 py-3 text-sm text-slate-700 cursor-pointer hover:bg-slate-50">
              <span>Enable Multi-Location by Default</span>
              <input
                type="checkbox"
                checked={Boolean(settings.enableMultiLocationByDefault)}
                onChange={(e) => setSettings({ ...settings, enableMultiLocationByDefault: e.target.checked })}
                className="h-4 w-4 accent-[#5A010E]"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-slate-200/80 px-4 py-3 text-sm text-slate-700 cursor-pointer hover:bg-slate-50">
              <span>Require RFID Encode Verification on Print</span>
              <input
                type="checkbox"
                checked={Boolean(settings.systemPreferences?.requireEncodeVerification)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    systemPreferences: {
                      ...settings.systemPreferences,
                      requireEncodeVerification: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-[#5A010E]"
              />
            </label>
          </div>
        </div>

        {/* Role Permissions */}
        <div className="card p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Shield className="h-5 w-5 text-[#5A010E]" />
              <h2 className="text-base font-bold text-slate-900">Role Permissions</h2>
            </div>

            <div className="space-y-2.5">
              {[
                { key: 'adminCanManageProducts', label: 'Admins can manage assigned client products' },
                { key: 'adminCanManageRfid', label: 'Admins can manage RFID tag assignments' },
                { key: 'adminCanPrintLabels', label: 'Admins can encode & print RFID labels' },
                { key: 'adminCanScan', label: 'Admins can run RFID scan sessions' },
                { key: 'adminCanManageInventory', label: 'Admins can perform inventory adjustments' },
                { key: 'clientCanManageLocations', label: 'Clients can manage store locations' },
              ].map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 px-4 py-3 text-sm text-slate-700 cursor-pointer hover:bg-slate-50"
                >
                  <span>{perm.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.rolePermissions?.[perm.key])}
                    onChange={() => togglePermission(perm.key)}
                    className="h-4 w-4 accent-[#5A010E]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto px-6">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </form>

      <ProfilePage embedded />

      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Account Session</h2>
          <p className="text-xs text-slate-500 mt-0.5">Sign out from your SuperAdmin session on this device.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout('superadmin');
            navigate('/superadmin/login');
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
