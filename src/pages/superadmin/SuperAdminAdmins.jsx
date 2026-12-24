import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import api, { TOKEN_KEYS } from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal } from '../../components/Common';
import { INDIA_STATES, INDIA_STATES_CITIES } from '../../data/indiaStatesCities';
import { Plus, Power, MoreVertical, LogIn, Edit2, Trash2 } from 'lucide-react';

export default function SuperAdminAdmins() {
  const [admins, setAdmins] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [detailAdmin, setDetailAdmin] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', state: '', city: '', assignedClients: [] });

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

  const openCreateModal = () => {
    setEditingAdmin(null);
    setForm({ name: '', email: '', password: '', state: '', city: '', assignedClients: [] });
    setShowModal(true);
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    const matchedState =
      admin.state ||
      INDIA_STATES.find((st) =>
        (INDIA_STATES_CITIES[st] || []).some((ct) => ct.toLowerCase() === (admin.city || '').toLowerCase())
      ) ||
      '';
    setForm({
      name: admin.name || '',
      email: admin.email || '',
      password: '',
      state: matchedState,
      city: admin.city || '',
      assignedClients: (admin.assignedClients || []).map((c) => c._id || c),
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingAdmin) {
        const payload = {
          name: form.name,
          email: form.email,
          state: form.state,
          city: form.city,
        };
        if (form.password.trim()) payload.password = form.password.trim();
        await api.patch(`/superadmin/admins/${editingAdmin._id}`, payload);
      } else {
        await api.post('/superadmin/admins', form);
      }
      setShowModal(false);
      setEditingAdmin(null);
      setForm({ name: '', email: '', password: '', state: '', city: '', assignedClients: [] });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || (editingAdmin ? 'Failed to update admin' : 'Failed to create admin'));
    }
  };

  const handleLoginAsAdmin = async (admin) => {
    try {
      const { data } = await api.post(`/superadmin/admins/${admin._id}/impersonate`);
      localStorage.setItem(TOKEN_KEYS.admin.access, data.accessToken);
      localStorage.setItem(TOKEN_KEYS.admin.refresh, data.refreshToken);
      localStorage.setItem(TOKEN_KEYS.admin.user, JSON.stringify(data.user));
      localStorage.removeItem('viztags_admin_active_client_id');
      window.open('/admin', '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login as admin');
    }
  };

  const handleDelete = async (admin) => {
    const res = await Swal.fire({
      icon: 'warning',
      title: 'Delete Admin?',
      text: `Are you sure you want to delete ${admin.name} (${admin.email})?`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#64748B',
    });
    if (!res.isConfirmed) return;
    try {
      await api.delete(`/superadmin/admins/${admin._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete admin');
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
          <p className="text-xs sm:text-sm text-slate-500"></p>
        </div>
        <button
          onClick={openCreateModal}
          className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Create Admin
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Mobile Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {admins.map((a) => (
          <div
            key={a._id}
            onClick={() => setDetailAdmin(a)}
            className="card p-4 space-y-3 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{a.name}</p>
                <p className="text-xs text-slate-500 truncate">{a.email}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs space-y-2">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">City</span>
                <span className="font-semibold text-slate-800">{a.city || 'All / Unassigned'}</span>
              </div>
              <div>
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
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-end relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenActionId((prev) => (prev === a._id ? null : a._id))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                title="Actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {openActionId === a._id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                  <div className="absolute right-0 bottom-10 z-20 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        handleLoginAsAdmin(a);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                    >
                      <LogIn className="h-3.5 w-3.5" /> Login as Admin
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        openEditModal(a);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        toggleStatus(a);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Power className="h-3.5 w-3.5" /> {a.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        handleDelete(a);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block card overflow-visible">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Assigned Clients</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a) => (
              <tr
                key={a._id}
                onClick={() => setDetailAdmin(a)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 font-medium text-slate-900">{a.name}</td>
                <td className="px-4 py-3 text-slate-600">{a.email}</td>
                <td className="px-4 py-3">
                  {a.city ? (
                    <span className="inline-flex items-center rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-semibold text-[#5A010E]">
                      {a.city}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {a.assignedClients?.length > 0
                    ? a.assignedClients.map((c) => c.businessName).join(', ')
                    : 'None'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={a.status} />
                </td>
                <td className="px-4 py-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setOpenActionId((prev) => (prev === a._id ? null : a._id))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                    title="Actions"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {openActionId === a._id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                      <div className="absolute right-4 top-11 z-20 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleLoginAsAdmin(a);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                        >
                          <LogIn className="h-3.5 w-3.5" /> Login as Admin
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            openEditModal(a);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            toggleStatus(a);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Power className="h-3.5 w-3.5" /> {a.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleDelete(a);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editingAdmin ? 'Edit Admin Account' : 'Create Admin Account'}
            </h2>
            <form onSubmit={handleSave} autoComplete="off" className="space-y-3">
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
                  autoComplete="off"
                  className="input-field mt-1"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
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
                        assignedClients: [],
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
                      const matchingIds = nextCity.trim()
                        ? clients
                            .filter((c) => c.city?.toLowerCase() === nextCity.trim().toLowerCase())
                            .map((c) => c._id)
                        : [];
                      setForm((prev) => ({
                        ...prev,
                        city: nextCity,
                        assignedClients: matchingIds,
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
              <div>
                <label className="text-xs font-medium text-slate-700">
                  {editingAdmin ? 'New Password (optional)' : 'Password *'}
                </label>
                <input
                  type="password"
                  required={!editingAdmin}
                  minLength={6}
                  placeholder={editingAdmin ? 'Leave blank to keep current password' : ''}
                  autoComplete="new-password"
                  className="input-field mt-1"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              {form.city && (
                <div className="rounded-lg bg-[#F2E6D4]/50 border border-[#5A010E]/15 px-3 py-2 text-xs text-[#5A010E]">
                  This admin will automatically manage all clients in <strong>{form.city}</strong>
                  {form.assignedClients.length > 0
                    ? ` (${form.assignedClients.length} existing client${form.assignedClients.length > 1 ? 's' : ''} matched)`
                    : ''}.
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingAdmin ? 'Save Changes' : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <DetailModal
        open={Boolean(detailAdmin)}
        title={detailAdmin?.name}
        subtitle={detailAdmin?.email}
        onClose={() => setDetailAdmin(null)}
        fields={
          detailAdmin
            ? [
                { label: 'Full Name', value: detailAdmin.name },
                { label: 'Email', value: detailAdmin.email },
                { label: 'State', value: detailAdmin.state || '—' },
                { label: 'City', value: detailAdmin.city || '—' },
                { label: 'Status', value: detailAdmin.status },
                {
                  label: 'Assigned Clients',
                  value:
                    detailAdmin.assignedClients?.length > 0
                      ? detailAdmin.assignedClients.map((c) => c.businessName).join(', ')
                      : 'None',
                  fullWidth: true,
                },
              ]
            : []
        }
      />
    </div>
  );
}
