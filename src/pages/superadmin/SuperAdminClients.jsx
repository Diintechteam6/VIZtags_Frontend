import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { Plus, Power } from 'lucide-react';

export default function SuperAdminClients() {
  const [clients, setClients] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    businessType: 'Retail & General Store',
    assignedAdminId: '',
    multiLocationEnabled: false,
    loginPassword: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, aRes] = await Promise.all([api.get('/superadmin/clients'), api.get('/superadmin/admins')]);
      setClients(cRes.data.clients);
      setAdmins(aRes.data.admins);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/superadmin/clients', form);
      setShowModal(false);
      setForm({
        businessName: '',
        ownerName: '',
        email: '',
        phone: '',
        address: '',
        businessType: 'Retail & General Store',
        assignedAdminId: '',
        multiLocationEnabled: false,
        loginPassword: '',
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create client');
    }
  };

  const toggleStatus = async (client) => {
    const nextStatus = client.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/superadmin/clients/${client._id}/status`, { status: nextStatus });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Client Businesses</h1>
          <p className="text-xs sm:text-sm text-slate-500">Create, assign admins, and manage multi-tenant client accounts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Add Client
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Mobile Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {clients.map((c) => (
          <div key={c._id} className="card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{c.businessName}</p>
                <p className="text-xs text-slate-500 truncate">{c.email}</p>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Owner</span>
                <span className="font-medium text-slate-800">{c.ownerName}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Type</span>
                <span className="font-medium text-slate-800">{c.businessType}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Admin</span>
                <span className="font-medium text-slate-800">{c.assignedAdminId?.name || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Locations</span>
                <span className="font-medium text-slate-800">{c.multiLocationEnabled ? 'Enabled' : 'Single Store'}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => toggleStatus(c)}
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                <Power className="h-3.5 w-3.5" />
                {c.status === 'active' ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Business Name</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Assigned Admin</th>
              <th className="px-4 py-3">Multi-Location</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clients.map((c) => (
              <tr key={c._id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{c.businessName}</p>
                  <p className="text-xs text-slate-500">{c.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-700">{c.ownerName}</td>
                <td className="px-4 py-3 text-slate-600">{c.businessType}</td>
                <td className="px-4 py-3 text-slate-600">{c.assignedAdminId?.name || 'Unassigned'}</td>
                <td className="px-4 py-3 text-slate-600">{c.multiLocationEnabled ? 'Enabled' : 'Single Store'}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => toggleStatus(c)}
                    className="btn-secondary py-1 px-2.5 text-xs"
                    title="Toggle Active/Inactive"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {c.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Register New Client Business</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Business Name *</label>
                  <input
                    required
                    className="input-field mt-1"
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Owner Name *</label>
                  <input
                    required
                    className="input-field mt-1"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Login Email *</label>
                  <input
                    type="email"
                    required
                    className="input-field mt-1"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Login Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="input-field mt-1"
                    value={form.loginPassword}
                    onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Business Type</label>
                  <select
                    className="input-field mt-1"
                    value={form.businessType}
                    onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                  >
                    <option>Jewellery</option>
                    <option>Retail & General Store</option>
                    <option>Clothing & Garment</option>
                    <option>Electronics</option>
                    <option>Warehouse & Wholesale</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Assign Admin</label>
                  <select
                    className="input-field mt-1"
                    value={form.assignedAdminId}
                    onChange={(e) => setForm({ ...form, assignedAdminId: e.target.value })}
                  >
                    <option value="">-- Unassigned --</option>
                    {admins.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Phone</label>
                <input
                  className="input-field mt-1"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Address</label>
                <input
                  className="input-field mt-1"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={form.multiLocationEnabled}
                  onChange={(e) => setForm({ ...form, multiLocationEnabled: e.target.checked })}
                />
                Enable Multi-Location Inventory
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
