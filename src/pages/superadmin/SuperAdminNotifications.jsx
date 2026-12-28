import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Bell, Send, Inbox, Check, Plus, X } from 'lucide-react';

export default function SuperAdminNotifications() {
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [tab, setTab] = useState('inbox');
  const [showSendModal, setShowSendModal] = useState(false);
  const [form, setForm] = useState({
    recipientType: 'all_clients',
    recipientId: '',
    title: '',
    message: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [nRes, aRes, cRes] = await Promise.all([
        api.get('/superadmin/notifications'),
        api.get('/superadmin/admins'),
        api.get('/superadmin/clients'),
      ]);
      setInbox(nRes.data.inbox || []);
      setSent(nRes.data.sent || []);
      setAdmins(aRes.data.admins || []);
      setClients(cRes.data.clients || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const { data } = await api.post('/superadmin/notifications', form);
      setSuccessMsg(`Notification sent to ${data.count} recipient(s).`);
      setForm({ recipientType: 'all_clients', recipientId: '', title: '', message: '' });
      setShowSendModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send notification');
    }
  };

  const markRead = async (id) => {
    try {
      await api.patch(`/superadmin/notifications/${id}/read`);
      window.dispatchEvent(new Event('viztags-notifications-updated'));
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark as read');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Notifications</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowSendModal(true)}
          className="btn-primary text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" /> Send Notification
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      {/* Full-Width Inbox & Sent */}
      <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'inbox' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Inbox className="h-3.5 w-3.5 inline mr-1.5" />
              Requests Inbox ({inbox.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('sent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'sent' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Bell className="h-3.5 w-3.5 inline mr-1.5" />
              Sent ({sent.length})
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {tab === 'inbox' ? (
              inbox.length > 0 ? (
                inbox.map((n) => (
                  <div key={n._id} className={`p-4 flex items-start justify-between gap-3 ${n.isRead ? 'opacity-70' : 'bg-[#F2E6D4]/20'}`}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700">
                          {n.senderRole || 'Request'}
                        </span>
                        <span className="text-xs font-semibold text-[#5A010E]">
                          {n.senderName || n.senderId?.name || 'User'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    {!n.isRead && (
                      <button onClick={() => markRead(n._id)} className="btn-secondary py-1 px-2.5 text-xs shrink-0">
                        <Check className="h-3.5 w-3.5" /> Read
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-sm text-slate-500">No incoming requests yet.</div>
              )
            ) : sent.length > 0 ? (
              sent.map((n) => (
                <div key={n._id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#5A010E]">
                      To: {n.clientId?.businessName || n.userId?.name || n.targetRole}
                    </span>
                    <span className="text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.message}</p>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">No sent notifications yet.</div>
            )}
        </div>
      </div>

      {/* Send Notification Modal */}
      {showSendModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4"
            onClick={() => setShowSendModal(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Send className="h-4 w-4 text-[#5A010E]" />
                  <h2 className="text-base font-bold text-slate-900">Send Notification</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSend} className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Send To</label>
                  <select
                    className="input-field mt-1"
                    value={form.recipientType}
                    onChange={(e) => setForm({ ...form, recipientType: e.target.value, recipientId: '' })}
                  >
                    <option value="all_clients">All Clients</option>
                    <option value="specific_client">Specific Client</option>
                    <option value="all_admins">All Admins</option>
                    <option value="specific_admin">Specific Admin</option>
                    <option value="all">All Admins & Clients</option>
                  </select>
                </div>

                {form.recipientType === 'specific_admin' && (
                  <div>
                    <label className="text-xs font-medium text-slate-700">Select Admin *</label>
                    <select
                      required
                      className="input-field mt-1"
                      value={form.recipientId}
                      onChange={(e) => setForm({ ...form, recipientId: e.target.value })}
                    >
                      <option value="">-- Choose Admin --</option>
                      {admins.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.name}{a.city ? ` (${a.city})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.recipientType === 'specific_client' && (
                  <div>
                    <label className="text-xs font-medium text-slate-700">Select Client *</label>
                    <select
                      required
                      className="input-field mt-1"
                      value={form.recipientId}
                      onChange={(e) => setForm({ ...form, recipientId: e.target.value })}
                    >
                      <option value="">-- Choose Client --</option>
                      {clients.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.businessName}{c.city ? ` (${c.city})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-xs font-medium text-slate-700">Title *</label>
                  <input
                    required
                    placeholder="Notification title..."
                    className="input-field mt-1"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700">Message *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Write your message..."
                    className="input-field mt-1"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowSendModal(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary py-2 px-5 text-xs">
                    <Send className="h-3.5 w-3.5" /> Send Notification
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
