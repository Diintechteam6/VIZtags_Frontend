import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Bell, CheckCheck, Send, Search, Trash2, LifeBuoy, TicketCheck } from 'lucide-react';

const COMMON_HELP_PROBLEMS = [
  { label: 'RFID Printer Not Connecting / Print Issue', category: 'RFID Printing' },
  { label: 'RFID Scanner / Reader Not Detecting Tags', category: 'RFID Scanner' },
  { label: 'Damaged / Unreadable RFID Tag Replacement', category: 'RFID Tags' },
  { label: 'Stock Count / Verification Mismatch', category: 'Inventory & Verify' },
  { label: 'Checkout / Billing / Invoice Issue', category: 'Checkout & History' },
  { label: 'Product / Category / Stock In-Out Issue', category: 'Products & Stock' },
  { label: 'Login / Password / Shop Settings Issue', category: 'Settings' },
  { label: 'Other Issue', category: 'General Help' },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [reqForm, setReqForm] = useState({ category: '', title: '', message: '' });
  const [search, setSearch] = useState('');
  const [readFilter, setReadFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      const adminMsgs = (data.notifications || []).filter(
        (n) =>
          n.senderRole === 'admin' ||
          n.senderRole === 'superadmin' ||
          (n.type !== 'low_stock' && n.type !== 'discrepancy')
      );
      setNotifications(adminMsgs);
      const seenTitles = new Set();
      const uniqueTickets = (data.sentRequests || []).filter((r) => {
        if (seenTitles.has(r.title)) return false;
        seenTitles.add(r.title);
        return true;
      });
      setSentRequests(uniqueTickets);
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

  const handleSelectProblem = (problem) => {
    setReqForm((prev) => ({
      ...prev,
      category: problem.category,
      title: problem.label === 'Other Issue' ? '' : problem.label,
    }));
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/notifications/support-request', {
        ...reqForm,
        recipient: 'both',
      });
      setSuccessMsg(
        `Help Ticket ${data.ticketId || ''} created and sent to both your City Admin and Super Admin.`
      );
      setReqForm({ category: '', title: '', message: '' });
      loadNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create help ticket');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Help</h1>
        </div>
        <button onClick={markAllRead} className="btn-secondary text-xs">
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
          <TicketCheck className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Help Ticket */}
        <div className="card p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <LifeBuoy className="h-4 w-4 text-[#5A010E]" />
            <h2 className="text-base font-bold text-slate-900">Create Help Ticket</h2>
          </div>

          <form onSubmit={handleSendRequest} className="space-y-3.5">
            <div>
              <label className="text-xs font-medium text-slate-700">Select Common Problem</label>
              <select
                className="input-field mt-1"
                value={reqForm.category}
                onChange={(e) => {
                  const selected = COMMON_HELP_PROBLEMS.find((p) => p.category === e.target.value);
                  if (selected) {
                    handleSelectProblem(selected);
                  } else {
                    setReqForm((prev) => ({ ...prev, category: '' }));
                  }
                }}
              >
                <option value="">Choose an issue...</option>
                {COMMON_HELP_PROBLEMS.map((p) => (
                  <option key={p.category} value={p.category}>
                    {p.category} — {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Problem Subject *</label>
              <input
                required
                placeholder="Select problem above or type subject..."
                className="input-field mt-1"
                value={reqForm.title}
                onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Description *</label>
              <textarea
                required
                rows={4}
                placeholder="Describe what happened in detail..."
                className="input-field mt-1"
                value={reqForm.message}
                onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full justify-center py-2.5">
              <Send className="h-4 w-4" /> {submitting ? 'Creating Ticket...' : 'Create Help Ticket'}
            </button>
          </form>

          {sentRequests.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">My Help Tickets</p>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {sentRequests.map((r) => (
                  <div key={r._id} className="rounded-xl bg-[#FAF6F0] border border-[#5A010E]/10 p-3 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">{r.title}</p>
                    <p className="text-slate-600 text-[11px] line-clamp-2">{r.message}</p>
                    <p className="text-[10px] text-slate-400">{new Date(r.createdAt).toLocaleString()}</p>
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
                placeholder="Search admin messages..."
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
              <div className="p-8 text-center text-sm text-slate-500">
                No messages from Admin or Super Admin yet.
              </div>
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
