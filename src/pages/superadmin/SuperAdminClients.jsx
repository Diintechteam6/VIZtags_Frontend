import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import api, { TOKEN_KEYS } from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal } from '../../components/Common';
import { INDIA_STATES, INDIA_STATES_CITIES } from '../../data/indiaStatesCities';
import { fileToCompressedLogoDataUrl } from '../../utils/imageResize';
import { Plus, Power, MoreVertical, LogIn, Edit2, Trash2, ImagePlus, X } from 'lucide-react';

export default function SuperAdminClients() {
  const [clients, setClients] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const [detailClient, setDetailClient] = useState(null);
  const [customBusinessType, setCustomBusinessType] = useState('');
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    gstNumber: '',
    panNumber: '',
    logo: '',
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

  const emptyForm = {
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    gstNumber: '',
    panNumber: '',
    logo: '',
    address: '',
    state: '',
    city: '',
    businessType: 'Retail & General Store',
    assignedAdminId: '',
    multiLocationEnabled: false,
    loginPassword: '',
  };

  const openCreateModal = () => {
    setEditingClient(null);
    setCustomBusinessType('');
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (c) => {
    setEditingClient(c);
    const presetTypes = [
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
    const isPreset = presetTypes.includes(c.businessType);
    const matchedState =
      c.state ||
      INDIA_STATES.find((st) =>
        (INDIA_STATES_CITIES[st] || []).some((ct) => ct.toLowerCase() === (c.city || '').toLowerCase())
      ) ||
      '';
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
      state: matchedState,
      city: c.city || '',
      businessType: isPreset ? c.businessType : 'Other',
      assignedAdminId: c.assignedAdminId?._id || c.assignedAdminId || '',
      multiLocationEnabled: Boolean(c.multiLocationEnabled),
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
        await api.patch(`/superadmin/clients/${editingClient._id}`, {
          businessName: form.businessName,
          ownerName: form.ownerName,
          email: form.email,
          phone: form.phone,
          gstNumber: form.gstNumber,
          panNumber: form.panNumber,
          logo: form.logo,
          address: form.address,
          state: form.state,
          city: form.city,
          businessType: finalBusinessType,
          assignedAdminId: form.assignedAdminId || null,
        });
      } else {
        await api.post('/superadmin/clients', { ...form, businessType: finalBusinessType });
      }
      setShowModal(false);
      setEditingClient(null);
      setCustomBusinessType('');
      setForm(emptyForm);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || (editingClient ? 'Failed to update client' : 'Failed to create client'));
    }
  };

  const handleLoginAsClient = async (c) => {
    try {
      const { data } = await api.post(`/superadmin/clients/${c._id}/impersonate`);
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
      await api.delete(`/superadmin/clients/${c._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete client');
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
          onClick={openCreateModal}
          className="btn-primary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Add Client
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {/* Mobile Card View (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        {clients.map((c) => (
          <div
            key={c._id}
            onClick={() => setDetailClient(c)}
            className="card p-4 space-y-3 cursor-pointer"
          >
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
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Tags Used</span>
                <span className="font-bold text-[#5A010E]">{c.totalTags ?? 0}</span>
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
              <th className="px-4 py-3">Assigned Admin</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Tags Used</th>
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
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                    {c.totalTags ?? 0}
                  </span>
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
          </tbody>
        </table>
      </div>

      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingClient ? 'Edit Client Business' : 'Register New Client Business'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSave} autoComplete="off" className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                  <label className="text-xs font-medium text-slate-700">Shop Logo</label>
                  <div className="mt-1 flex items-center gap-2.5">
                    {form.logo ? (
                      <div className="relative h-11 w-11 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                        <img src={form.logo} alt="Shop Logo" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, logo: '' })}
                          className="absolute top-0.5 right-0.5 rounded-full bg-white/90 p-0.5 text-rose-600 shadow hover:bg-white"
                          title="Remove logo"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="h-11 w-11 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="h-4 w-4" />
                      </div>
                    )}
                    <label className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors truncate">
                      <span>{form.logo ? 'Change Logo' : 'Upload Logo (PNG/JPG)'}</span>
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
                    placeholder="Shop / street address..."
                    className="input-field mt-1"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
              </div>
                </div>
              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2 shrink-0">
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
                { label: 'Assigned Admin', value: detailClient.assignedAdminId?.name || 'Unassigned' },
                { label: 'Status', value: detailClient.status },
                { label: 'Total Tags Used', value: String(detailClient.totalTags ?? 0) },
                { label: 'Address', value: detailClient.address || '—', fullWidth: true },
              ]
            : []
        }
      />
    </div>
  );
}
