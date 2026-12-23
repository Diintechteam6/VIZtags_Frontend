import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Save, MapPin, Plus, Trash2 } from 'lucide-react';

export default function BusinessSettingsPage() {
  const [client, setClient] = useState(null);
  const [locations, setLocations] = useState([]);
  const [locForm, setLocForm] = useState({ locationName: '', address: '', locationType: 'store' });
  const [loading, setLoading] = useState(true);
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

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    try {
      const { data } = await api.put('/client/settings', client);
      setClient(data.client);
      setSavedMsg('Business settings updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update settings');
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
  if (!client) return <ErrorAlert message={error} />;

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Business Settings & Locations</h1>
        <p className="text-sm text-slate-500">Manage business profile, RFID duplicate-read window, and store locations</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {savedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-700">Business Name</label>
            <input
              className="input-field mt-1"
              value={client.businessName}
              onChange={(e) => setClient({ ...client, businessName: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Owner Name</label>
            <input
              className="input-field mt-1"
              value={client.ownerName}
              onChange={(e) => setClient({ ...client, ownerName: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-700">Phone</label>
            <input
              className="input-field mt-1"
              value={client.phone || ''}
              onChange={(e) => setClient({ ...client, phone: e.target.value })}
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
          <label className="text-xs font-medium text-slate-700">Address</label>
          <input
            className="input-field mt-1"
            value={client.address || ''}
            onChange={(e) => setClient({ ...client, address: e.target.value })}
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary">
            <Save className="h-4 w-4" /> Save Settings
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
    </div>
  );
}
