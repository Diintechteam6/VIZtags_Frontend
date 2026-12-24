import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Bell, CheckCheck, Send, AlertCircle } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [reqForm, setReqForm] = useState({ title: '', message: '', recipient: 'admin' });

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setSentRequests(data.sentRequests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    window.dispatchEvent(new Event('viztags-notifications-updated'));
    loadNotifications();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    window.dispatchEvent(new Event('viztags-notifications-updated'));
    loadNotifications();
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      await api.post('/notifications/support-request', reqForm);
      setSuccessMsg('Your problem request has been sent.');
      setReqForm({ title: '', message: '', recipient: 'admin' });
      loadNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send request');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Notifications & Support</h1>
        </div>
        <button onClick={markAllRead} className="btn-secondary text-xs">
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Send Support Request */}
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <AlertCircle className="h-4 w-4 text-[#5A010E]" />
            <h2 className="text-base font-bold text-slate-900">Report a Problem</h2>
          </div>
          <form onSubmit={handleSendRequest} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-700">Send Request To</label>
              <select
                className="input-field mt-1"
                value={reqForm.recipient}
                onChange={(e) => setReqForm({ ...reqForm, recipient: e.target.value })}
              >
                <option value="admin">My City Admin</option>
                <option value="superadmin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Problem Subject *</label>
              <input
                required
                placeholder="e.g., Printer not connecting, Tag issue..."
                className="input-field mt-1"
                value={reqForm.title}
                onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Description *</label>
              <textarea
                required
                rows={3}
                placeholder="Describe the problem..."
                className="input-field mt-1"
                value={reqForm.message}
                onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary w-full justify-center">
              <Send className="h-4 w-4" /> Send Request
            </button>
          </form>

          {sentRequests.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase">My Recent Requests</p>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {sentRequests.map((r) => (
                  <div key={r._id} className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-xs">
                    <p className="font-semibold text-slate-800">{r.title}</p>
                    <p className="text-slate-500 text-[11px] truncate">{r.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Inbox */}
        <div className="lg:col-span-2 card divide-y divide-slate-100">
          {notifications.map((n) => (
            <div key={n._id} className={`p-4 flex items-start justify-between gap-4 ${n.isRead ? 'opacity-65' : 'bg-[#F2E6D4]/20'}`}>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-[#F2E6D4] p-2 text-[#5A010E]">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    {n.senderName && (
                      <span className="text-[10px] rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                        From: {n.senderName}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </div>
              {!n.isRead && (
                <button onClick={() => markRead(n._id)} className="btn-secondary py-1 px-2.5 text-xs shrink-0">
                  Mark Read
                </button>
              )}
            </div>
          ))}
          {notifications.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
