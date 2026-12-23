import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { Plus, Power } from 'lucide-react';

export default function SuperAdminAdmins() {
  const [admins, setAdmins] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', assignedClients: [] });

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([api.get('/superadmin/admins'), api.get('/superadmin/clients')]);
      setAdmins(aRes.data.admins);
      setClients(cRes.data.clients);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admins');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/superadmin/admins', form);
      setShowModal(false);
      setForm({ name: '', email: '', password: '', assignedClients: [] });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create admin');
    }
  };

  const toggleStatus = async (admin) => {
    const status = admin.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/superadmin/admins/${admin._id}`, { status });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update admin');
    }
  };

  const toggleClientSelection = (cid) => {
    setForm((prev) => ({
      ...prev,
      assignedClients: prev.assignedClients.includes(cid)
        ? prev.assignedClients.filter((id) => id !== cid)
        : [...prev.assignedClients, cid],
    }));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Admin Accounts</h1>
          <p className="text-xs sm:text-sm text-slate-500">Create and manage platform administrators and client assignments</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Create Admin
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Mobile Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {admins.map((a) => (
          <div key={a._id} className="card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{a.name}</p>
                <p className="text-xs text-slate-500 truncate">{a.email}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs">
              <span className="text-[10px] uppercase text-slate-400 block mb-1">Assigned Clients</span>
              {a.assignedClients?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {a.assignedClients.map((c) => (
                    <span
                      key={c._id || c.businessName}
                      className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                    >
                      {c.businessName}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-500">None</span>
              )}
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button onClick={() => toggleStatus(a)} className="btn-secondary py-1 px-2.5 text-xs">
                <Power className="h-3.5 w-3.5" />
                {a.status === 'active' ? 'Deactivate' : 'Activate'}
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
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Assigned Clients</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a) => (
              <tr key={a._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{a.name}</td>
                <td className="px-4 py-3 text-slate-600">{a.email}</td>
                <td className="px-4 py-3 text-slate-600">
                  {a.assignedClients?.length > 0
                    ? a.assignedClients.map((c) => c.businessName).join(', ')
                    : 'None'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={a.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggleStatus(a)} className="btn-secondary py-1 px-2.5 text-xs">
                    <Power className="h-3.5 w-3.5" />
                    {a.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Create Admin Account</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Full Name *</label>
                <input
                  required
                  className="input-field mt-1"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  className="input-field mt-1"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="input-field mt-1"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Assign Clients</label>
                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
                  {clients.map((c) => (
                    <label key={c._id} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.assignedClients.includes(c._id)}
                        onChange={() => toggleClientSelection(c._id)}
                      />
                      {c.businessName}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
