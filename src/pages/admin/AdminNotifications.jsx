import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Bell, Send, Inbox, Check, AlertCircle } from 'lucide-react';

export default function AdminNotifications() {
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [tab, setTab] = useState('inbox');
  const [mode, setMode] = useState('notify_client');
  const [form, setForm] = useState({
    clientId: 'all',
    title: '',
    message: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [nRes, cRes] = await Promise.all([
        api.get('/admin/notifications'),
        api.get('/admin/clients'),
      ]);
      setInbox(nRes.data.inbox || []);
      setSent(nRes.data.sent || []);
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
      await api.post('/admin/notifications', {
        mode,
        clientId: form.clientId,
        title: form.title,
        message: form.message,
      });
      setSuccessMsg(
        mode === 'request_superadmin'
          ? 'Problem request sent to Super Admin.'
          : 'Notification sent to client(s).'
      );
      setForm({ clientId: 'all', title: '', message: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send');
    }
  };

  const markRead = async (id) => {
    try {
      await api.patch(`/admin/notifications/${id}/read`);
      window.dispatchEvent(new Event('viztags-notifications-updated'));
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark as read');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Notifications & Support</h1>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compose Card */}
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('notify_client')}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'notify_client' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600'
              }`}
            >
              Notify Client
            </button>
            <button
              type="button"
              onClick={() => setMode('request_superadmin')}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'request_superadmin' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600'
              }`}
            >
              Report Problem
            </button>
          </div>

          <form onSubmit={handleSend} className="space-y-3">
            {mode === 'notify_client' ? (
              <div>
                <label className="text-xs font-medium text-slate-700">Select Client</label>
                <select
                  className="input-field mt-1"
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                >
                  <option value="all">All My City Clients ({clients.length})</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.businessName}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>This request will be sent directly to Super Admin.</span>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-slate-700">
                {mode === 'request_superadmin' ? 'Problem Subject *' : 'Title *'}
              </label>
              <input
                required
                placeholder={mode === 'request_superadmin' ? 'e.g., Reader connectivity issue...' : 'Notification title...'}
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
                placeholder="Write details..."
                className="input-field mt-1"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>

            <button type="submit" className="btn-primary w-full justify-center">
              <Send className="h-4 w-4" />
              {mode === 'request_superadmin' ? 'Send Request to Super Admin' : 'Send to Client'}
            </button>
          </form>
        </div>

        {/* Inbox & Sent */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'inbox' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Inbox className="h-3.5 w-3.5 inline mr-1.5" />
              Inbox ({inbox.length})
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
                        <span className="inline-flex items-center rounded-full bg-[#F2E6D4] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5A010E]">
                          {n.senderRole === 'client' ? 'Client Request' : 'Super Admin'}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          {n.senderName || n.clientId?.businessName || 'System'}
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
                <div className="p-8 text-center text-sm text-slate-500">No notifications or client requests yet.</div>
              )
            ) : sent.length > 0 ? (
              sent.map((n) => (
                <div key={n._id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#5A010E]">
                      To: {n.targetRole === 'superadmin' ? 'Super Admin' : n.clientId?.businessName || 'Client'}
                    </span>
                    <span className="text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.message}</p>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">No sent messages yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
