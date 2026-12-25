import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import api, { TOKEN_KEYS } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal } from '../../components/Common';
import { fileToCompressedLogoDataUrl } from '../../utils/imageResize';
import { Plus, Power, MoreVertical, LogIn, Edit2, Trash2, ImagePlus, X } from 'lucide-react';

const PRESET_BUSINESS_TYPES = [
  'Jewellery',
  'Retail & General Store',
  'Clothing & Garment',
  'Electronics',
  'Warehouse & Wholesale',
  'Footwear & Accessories',
  'Pharmacy & Healthcare',
  'Cosmetics & Beauty',
  'Hardware & Tools',
  'Books & Stationery',
  'Automotive & Spare Parts',
  'Food & Beverage',
  'Logistics & Supply Chain',
  'Manufacturing',
];

export default function AdminClients() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [detailClient, setDetailClient] = useState(null);
  const [customBusinessType, setCustomBusinessType] = useState('');

  const emptyForm = {
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    gstNumber: '',
    panNumber: '',
    logo: '',
    address: '',
    businessType: 'Retail & General Store',
    loginPassword: '',
  };

  const [form, setForm] = useState(emptyForm);

  const loadClients = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/clients');
      setClients(res.data.clients || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assigned clients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const notifySidebar = () => {
    window.dispatchEvent(new Event('viztags-admin-clients-updated'));
  };

  const openCreateModal = () => {
    setEditingClient(null);
    setCustomBusinessType('');
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (c) => {
    setEditingClient(c);
    const isPreset = PRESET_BUSINESS_TYPES.includes(c.businessType);
    setCustomBusinessType(isPreset ? '' : c.businessType || '');
    setForm({
      businessName: c.businessName || '',
      ownerName: c.ownerName || '',
      email: c.email || '',
      phone: c.phone || '',
      gstNumber: c.gstNumber || '',
      panNumber: c.panNumber || '',
      logo: c.logo || '',
      address: c.address || '',
      businessType: isPreset ? c.businessType : 'Other',
      loginPassword: '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const finalBusinessType =
      form.businessType === 'Other' ? customBusinessType.trim() || 'Other' : form.businessType;
    try {
      if (editingClient) {
        await api.patch(`/admin/clients/${editingClient._id}`, {
          businessName: form.businessName,
          ownerName: form.ownerName,
          email: form.email,
          phone: form.phone,
          gstNumber: form.gstNumber,
          panNumber: form.panNumber,
          logo: form.logo,
          address: form.address,
          businessType: finalBusinessType,
        });
      } else {
        await api.post('/admin/clients', { ...form, businessType: finalBusinessType });
      }
      setShowModal(false);
      setEditingClient(null);
      setCustomBusinessType('');
      setForm(emptyForm);
      notifySidebar();
      loadClients();
    } catch (err) {
      setError(err.response?.data?.message || (editingClient ? 'Failed to update client' : 'Failed to create client'));
    }
  };

  const toggleStatus = async (c) => {
    const nextStatus = c.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/admin/clients/${c._id}/status`, { status: nextStatus });
      notifySidebar();
      loadClients();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleLoginAsClient = async (c) => {
    try {
      const { data } = await api.post(`/admin/clients/${c._id}/impersonate`);
      localStorage.setItem(TOKEN_KEYS.client.access, data.accessToken);
      localStorage.setItem(TOKEN_KEYS.client.refresh, data.refreshToken);
      localStorage.setItem(TOKEN_KEYS.client.user, JSON.stringify(data.user));
      localStorage.setItem('viztags_client_id', c._id);
      window.open('/client', '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login as client');
    }
  };

  const handleDelete = async (c) => {
    const res = await Swal.fire({
      icon: 'warning',
      title: 'Delete Client?',
      text: `Are you sure you want to delete ${c.businessName} (${c.email})?`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#64748B',
    });
    if (!res.isConfirmed) return;
    try {
      await api.delete(`/admin/clients/${c._id}`);
      notifySidebar();
      loadClients();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete client');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">
            Assigned Clients {user?.city ? `(${user.city})` : ''}
          </h1>
        </div>
        {user?.city && (
          <button
            onClick={openCreateModal}
            className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Add Client
          </button>
        )}
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {clients.map((c) => (
          <div
            key={c._id}
            onClick={() => setDetailClient(c)}
            className="card p-4 space-y-3 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {c.logo && (
                  <img
                    src={c.logo}
                    alt={c.businessName}
                    className="h-9 w-9 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 truncate">{c.businessName}</p>
                  <p className="text-xs text-slate-500 truncate">{c.email}</p>
                </div>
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
                <span className="text-[10px] uppercase text-slate-400 block">Phone</span>
                <span className="font-medium text-slate-800">{c.phone || '—'}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-end relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenActionId((prev) => (prev === c._id ? null : c._id))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                title="Actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {openActionId === c._id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                  <div className="absolute right-0 bottom-10 z-20 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        handleLoginAsClient(c);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                    >
                      <LogIn className="h-3.5 w-3.5" /> Login as Client
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        openEditModal(c);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        toggleStatus(c);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Power className="h-3.5 w-3.5" /> {c.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        handleDelete(c);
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
        {clients.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500">
            No clients assigned to your city yet.
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block card overflow-visible">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Business Name</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clients.map((c) => (
              <tr
                key={c._id}
                onClick={() => setDetailClient(c)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {c.logo && (
                      <img
                        src={c.logo}
                        alt={c.businessName}
                        className="h-8 w-8 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{c.businessName}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-700">{c.ownerName}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-semibold text-[#5A010E]">
                    {c.city || '—'}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{c.businessType}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setOpenActionId((prev) => (prev === c._id ? null : c._id))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                    title="Actions"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {openActionId === c._id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                      <div className="absolute right-4 top-11 z-20 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleLoginAsClient(c);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                        >
                          <LogIn className="h-3.5 w-3.5" /> Login as Client
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            openEditModal(c);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            toggleStatus(c);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Power className="h-3.5 w-3.5" /> {c.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleDelete(c);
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
            {clients.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No clients assigned to your city yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Client Modal (City locked to Admin's own city) */}
      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                {editingClient ? 'Edit Client Business' : `Add New Client in ${user?.city}`}
              </h2>
              <form onSubmit={handleSave} autoComplete="off" className="space-y-3">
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
                <div className={`grid grid-cols-1 ${editingClient ? '' : 'sm:grid-cols-2'} gap-3`}>
                  <div>
                    <label className="text-xs font-medium text-slate-700">Login Email *</label>
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      className="input-field mt-1"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  {!editingClient && (
                    <div>
                      <label className="text-xs font-medium text-slate-700">Login Password *</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        className="input-field mt-1"
                        value={form.loginPassword}
                        onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
                      />
                    </div>
                  )}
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
                      {PRESET_BUSINESS_TYPES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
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
                      placeholder="Enter custom business type..."
                      className="input-field mt-1"
                      value={customBusinessType}
                      onChange={(e) => setCustomBusinessType(e.target.value)}
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700">State (Locked to Admin)</label>
                    <input
                      disabled
                      className="input-field mt-1 opacity-75 bg-slate-100 cursor-not-allowed"
                      value={user?.state || '—'}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">City (Locked to Admin)</label>
                    <input
                      disabled
                      className="input-field mt-1 opacity-75 bg-slate-100 cursor-not-allowed"
                      value={user?.city || '—'}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700">GST Number</label>
                    <input
                      maxLength={15}
                      placeholder="e.g., 09ABCDE1234F1Z5"
                      className="input-field mt-1 font-mono uppercase"
                      value={form.gstNumber}
                      onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">PAN Number</label>
                    <input
                      maxLength={10}
                      placeholder="e.g., ABCDE1234F"
                      className="input-field mt-1 font-mono uppercase"
                      value={form.panNumber}
                      onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Shop Logo</label>
                  <div className="mt-1 flex items-center gap-3">
                    {form.logo ? (
                      <div className="relative h-14 w-14 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                        <img src={form.logo} alt="Shop Logo" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, logo: '' })}
                          className="absolute top-0.5 right-0.5 rounded-full bg-white/90 p-0.5 text-rose-600 shadow hover:bg-white"
                          title="Remove logo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="h-14 w-14 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                    )}
                    <label className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                      <span>{form.logo ? 'Change Shop Logo' : 'Upload Shop Logo (PNG/JPG)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await fileToCompressedLogoDataUrl(file);
                            setForm((prev) => ({ ...prev, logo: dataUrl }));
                          } catch (err) {
                            setError(err.message);
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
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
                    {editingClient ? 'Save Changes' : 'Create Client'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      <DetailModal
        open={Boolean(detailClient)}
        title={detailClient?.businessName}
        subtitle={detailClient?.email}
        onClose={() => setDetailClient(null)}
        fields={
          detailClient
            ? [
                { label: 'Business Name', value: detailClient.businessName },
                { label: 'Owner Name', value: detailClient.ownerName },
                { label: 'Email', value: detailClient.email },
                { label: 'Phone', value: detailClient.phone || '—' },
                { label: 'GST Number', value: detailClient.gstNumber || '—', mono: true },
                { label: 'PAN Number', value: detailClient.panNumber || '—', mono: true },
                { label: 'State', value: detailClient.state || '—' },
                { label: 'City', value: detailClient.city || '—' },
                { label: 'Business Type', value: detailClient.businessType },
                { label: 'Status', value: detailClient.status },
                { label: 'Address', value: detailClient.address || '—', fullWidth: true },
              ]
            : []
        }
      />
    </div>
  );
}
