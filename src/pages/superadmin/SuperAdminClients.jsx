import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { INDIA_STATES, INDIA_STATES_CITIES } from '../../data/indiaStatesCities';
import { Plus, Power } from 'lucide-react';

export default function SuperAdminClients() {
  const [clients, setClients] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [customBusinessType, setCustomBusinessType] = useState('');
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    state: '',
    city: '',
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
    const finalBusinessType =
      form.businessType === 'Other' ? customBusinessType.trim() || 'Other' : form.businessType;
    try {
      await api.post('/superadmin/clients', { ...form, businessType: finalBusinessType });
      setShowModal(false);
      setCustomBusinessType('');
      setForm({
        businessName: '',
        ownerName: '',
        email: '',
        phone: '',
        address: '',
        state: '',
        city: '',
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
          <p className="text-xs sm:text-sm text-slate-500"></p>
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
                <span className="text-[10px] uppercase text-slate-400 block">City</span>
                <span className="font-medium text-slate-800">{c.city || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Admin</span>
                <span className="font-medium text-slate-800">{c.assignedAdminId?.name || 'Unassigned'}</span>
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
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Assigned Admin</th>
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
                <td className="px-4 py-3 text-slate-600">
                  {c.city ? (
                    <span className="inline-flex items-center rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-semibold text-[#5A010E]">
                      {c.city}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">{c.businessType}</td>
                <td className="px-4 py-3 text-slate-600">{c.assignedAdminId?.name || 'Unassigned'}</td>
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

      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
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
                    onChange={(e) => {
                      setForm({ ...form, businessType: e.target.value });
                      if (e.target.value !== 'Other') setCustomBusinessType('');
                    }}
                  >
                    <option>Jewellery</option>
                    <option>Retail & General Store</option>
                    <option>Clothing & Garment</option>
                    <option>Electronics</option>
                    <option>Warehouse & Wholesale</option>
                    <option>Footwear & Accessories</option>
                    <option>Pharmacy & Healthcare</option>
                    <option>Cosmetics & Beauty</option>
                    <option>Hardware & Tools</option>
                    <option>Books & Stationery</option>
                    <option>Automotive & Spare Parts</option>
                    <option>Food & Beverage</option>
                    <option>Logistics & Supply Chain</option>
                    <option>Manufacturing</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Phone</label>
                  <input
                    className="input-field mt-1"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>
              {form.businessType === 'Other' && (
                <div>
                  <label className="text-xs font-medium text-slate-700">Specify Business Type *</label>
                  <input
                    required
                    placeholder="Enter custom business type (e.g., Furniture, Sports Goods)..."
                    className="input-field mt-1"
                    value={customBusinessType}
                    onChange={(e) => setCustomBusinessType(e.target.value)}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">State *</label>
                  <select
                    required
                    className="input-field mt-1"
                    value={form.state}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        state: e.target.value,
                        city: '',
                        assignedAdminId: '',
                      }));
                    }}
                  >
                    <option value="">-- Select State --</option>
                    {INDIA_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">City *</label>
                  <select
                    required
                    disabled={!form.state}
                    className="input-field mt-1 disabled:opacity-60"
                    value={form.city}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      const cityAdmin = admins.find(
                        (a) => a.city && a.city.toLowerCase() === nextCity.trim().toLowerCase()
                      );
                      setForm((prev) => ({
                        ...prev,
                        city: nextCity,
                        assignedAdminId: cityAdmin ? cityAdmin._id : '',
                      }));
                    }}
                  >
                    <option value="">{form.state ? '-- Select City --' : '-- Select State First --'}</option>
                    {(INDIA_STATES_CITIES[form.state] || []).map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {form.city && (
                <div className="rounded-lg bg-[#F2E6D4]/50 border border-[#5A010E]/15 px-3 py-2 text-xs text-[#5A010E]">
                  {(() => {
                    const matchedAdmin = admins.find(
                      (a) => a.city && a.city.toLowerCase() === form.city.trim().toLowerCase()
                    );
                    return matchedAdmin ? (
                      <span>
                        Auto-assigned Admin: <strong>{matchedAdmin.name}</strong> ({matchedAdmin.city})
                      </span>
                    ) : (
                      <span>
                        No active Admin for <strong>{form.city}</strong> yet — will auto-assign when an Admin is created for this city.
                      </span>
                    );
                  })()}
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-slate-700">Address</label>
                <input
                  className="input-field mt-1"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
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
        </div>,
        document.body
      )}
    </div>
  );
}
