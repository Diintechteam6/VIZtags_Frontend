import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Bell, CheckCheck, Send, AlertCircle, Search, Trash2 } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [reqForm, setReqForm] = useState({ title: '', message: '', recipient: 'admin' });
  const [search, setSearch] = useState('');
  const [readFilter, setReadFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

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

  const handleDeleteNotification = async (id) => {
    const ok = await confirmAction({
      title: 'Delete Notification?',
      text: 'This notification will be permanently removed.',
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    try {
      await api.delete(`/notifications/${id}`);
      window.dispatchEvent(new Event('viztags-notifications-updated'));
      loadNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete notification');
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (n.title || '').toLowerCase().includes(q) ||
      (n.message || '').toLowerCase().includes(q) ||
      (n.senderName || '').toLowerCase().includes(q);
    const matchesRead =
      readFilter === 'all' || (readFilter === 'unread' ? !n.isRead : n.isRead);
    return matchesSearch && matchesRead;
  });

  const totalPages = Math.max(1, Math.ceil(filteredNotifications.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedNotifications = filteredNotifications.slice((safePage - 1) * pageSize, safePage * pageSize);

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
        <div className="lg:col-span-2 space-y-3">
          <div className="card p-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search notifications..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="input-field pl-9"
              />
            </div>
            <select
              value={readFilter}
              onChange={(e) => {
                setReadFilter(e.target.value);
                setPage(1);
              }}
              className="input-field sm:w-40"
            >
              <option value="all">All ({notifications.length})</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
          </div>

          <div className="card divide-y divide-slate-100">
            {paginatedNotifications.map((n) => (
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
                <div className="flex items-center gap-1.5 shrink-0">
                  {!n.isRead && (
                    <button onClick={() => markRead(n._id)} className="btn-secondary py-1 px-2.5 text-xs">
                      Mark Read
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteNotification(n._id)}
                    className="btn-secondary py-1 px-2 text-xs text-rose-600"
                    title="Delete Notification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {paginatedNotifications.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">No notifications found.</div>
            )}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredNotifications.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
}
