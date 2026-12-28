import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import {
  Bell,
  CheckCheck,
  Send,
  Search,
  Trash2,
  LifeBuoy,
  TicketCheck,
  Plus,
  X,
  Inbox,
  Clock,
  CheckCircle2,
  Wrench,
  XCircle,
} from 'lucide-react';

const COMMON_HELP_PROBLEMS = [
  { label: 'RFID Printer Not Connecting / Print Issue', category: 'RFID Printing' },
  { label: 'RFID Scanner / Reader Not Detecting Tags', category: 'RFID Scanner' },
  { label: 'Damaged / Unreadable RFID Tag Replacement', category: 'RFID Tags' },
  { label: 'Stock Count / Verification Mismatch', category: 'Inventory & Verify' },
  { label: 'Billing / Invoice Issue', category: 'Billing & History' },
  { label: 'Product / Category / Stock In-Out Issue', category: 'Products & Stock' },
  { label: 'Login / Password / Shop Settings Issue', category: 'Settings' },
  { label: 'Other Issue', category: 'General Help' },
];

const parseTicketTitle = (rawTitle = '') => {
  let text = String(rawTitle || '').trim();
  let ticketId = '';
  const idMatch = text.match(/^\[([^\]]+)\]\s*/);
  if (idMatch) {
    ticketId = idMatch[1];
    text = text.slice(idMatch[0].length);
  }
  const known = COMMON_HELP_PROBLEMS.map((p) => p.category);
  const sepIdx = text.indexOf(' — ');
  if (sepIdx !== -1) {
    const maybeCat = text.slice(0, sepIdx).trim();
    const subject = text.slice(sepIdx + 3).trim();
    return { ticketId, category: maybeCat || 'General Help', subject };
  }
  const matchedCat = known.find((c) => text.toLowerCase().includes(c.toLowerCase()));
  return {
    ticketId,
    category: matchedCat || 'General Help',
    subject: text || 'Help Request',
  };
};

export default function NotificationsPage() {
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [detailTicket, setDetailTicket] = useState(null);
  const [activeTab, setActiveTab] = useState(() =>
    location.state?.tab === 'inbox' ? 'inbox' : 'sent'
  ); // 'sent' | 'inbox'
  const [reqForm, setReqForm] = useState({ category: '', title: '', message: '' });
  const [complaintTypeFilter, setComplaintTypeFilter] = useState('All');
  const [ticketSearch, setTicketSearch] = useState('');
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
    if (location.state?.tab === 'inbox') {
      setActiveTab('inbox');
    }
  }, [location.state]);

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

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const parsedTickets = sentRequests.map((r) => ({
    ...r,
    ...parseTicketTitle(r.title),
  }));

  const complaintCounts = COMMON_HELP_PROBLEMS.reduce((acc, p) => {
    acc[p.category] = parsedTickets.filter((t) => t.category === p.category).length;
    return acc;
  }, {});

  const filteredTickets = parsedTickets.filter((t) => {
    const matchesType = complaintTypeFilter === 'All' || t.category === complaintTypeFilter;
    const q = ticketSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.subject.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (t.ticketId || '').toLowerCase().includes(q) ||
      (t.message || '').toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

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
      setShowTicketModal(false);
      loadNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create help ticket');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Help</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`${activeTab === 'inbox' ? 'btn-primary' : 'btn-secondary'} text-xs sm:text-sm relative`}
          >
            <Inbox className="h-4 w-4" /> Inbox
            {unreadCount > 0 && (
              <span
                className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  activeTab === 'inbox' ? 'bg-[#F5C542] text-[#5A010E]' : 'bg-[#5A010E] text-[#F2E6D4]'
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sent')}
            className={`${activeTab === 'sent' ? 'btn-primary' : 'btn-secondary'} text-xs sm:text-sm`}
          >
            <Send className="h-4 w-4" /> Sent ({parsedTickets.length})
          </button>

          <button
            type="button"
            onClick={() => setShowTicketModal(true)}
            className="btn-primary text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" /> Create Help Ticket
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
          <TicketCheck className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {activeTab === 'sent' ? (
        /* My Complaints / Help Tickets List */
        <div className="card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-[#5A010E]" />
            <span>
              My Complaints {complaintTypeFilter !== 'All' ? `• ${complaintTypeFilter}` : ''} ({filteredTickets.length})
            </span>
          </h2>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search complaints or ticket ID..."
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                className="input-field pl-9 h-9 text-xs"
              />
            </div>
            <select
              value={complaintTypeFilter}
              onChange={(e) => setComplaintTypeFilter(e.target.value)}
              className="input-field h-9 w-full sm:w-56 text-xs font-medium bg-white"
            >
              <option value="All">All Complaint Types ({parsedTickets.length})</option>
              {COMMON_HELP_PROBLEMS.map((p) => (
                <option key={p.category} value={p.category}>
                  {p.category} ({complaintCounts[p.category] || 0})
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredTickets.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredTickets.map((t) => {
              const tStatus = t.ticketStatus || 'submitted';
              const statusBadgeMap = {
                submitted: { label: 'Submitted', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                accepted: { label: 'Accepted', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                in_progress: { label: 'In Progress', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
                resolved: { label: 'Resolved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
              };
              const badge = statusBadgeMap[tStatus] || statusBadgeMap.submitted;
              const lastEvent =
                Array.isArray(t.ticketHistory) && t.ticketHistory.length > 0
                  ? t.ticketHistory[t.ticketHistory.length - 1]
                  : null;
              return (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setDetailTicket(t)}
                  className="w-full text-left py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {t.ticketId && (
                        <span className="font-mono text-[11px] font-bold text-[#5A010E] bg-[#F2E6D4]/70 px-2 py-0.5 rounded-md">
                          {t.ticketId}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {t.category}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <p className="text-sm font-bold text-slate-900">{t.subject}</p>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-1">{t.message}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-[11px] font-medium text-slate-500">
                      {lastEvent
                        ? `${lastEvent.title} • ${new Date(lastEvent.timestamp).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : new Date(t.createdAt).toLocaleString()}
                    </p>
                    <p className="text-[10px] font-semibold text-[#5A010E] mt-0.5">Track Status →</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center space-y-2.5">
            <LifeBuoy className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500">
              {complaintTypeFilter === 'All'
                ? 'No help tickets or complaints created yet.'
                : `No complaints found in "${complaintTypeFilter}".`}
            </p>
            <button
              type="button"
              onClick={() => setShowTicketModal(true)}
              className="btn-primary mx-auto text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Create Help Ticket
            </button>
          </div>
        )}
      </div>
      ) : (
        /* Inbox Tab: Admin & Super Admin Messages */
        <div className="space-y-3">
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
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: 'All', count: notifications.length },
                  { key: 'unread', label: 'Unread', count: notifications.filter((n) => !n.isRead).length },
                  { key: 'read', label: 'Read', count: notifications.filter((n) => n.isRead).length },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setReadFilter(tab.key);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                      readFilter === tab.key
                        ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        readFilter === tab.key
                          ? 'bg-white/20 text-[#F2E6D4]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
              {notifications.length > 0 && (
                <button onClick={markAllRead} className="btn-secondary text-xs shrink-0">
                  <CheckCheck className="h-4 w-4" /> Mark All Read
                </button>
              )}
            </div>
          </div>

          <div className="card divide-y divide-slate-100">
            {paginatedNotifications.map((n) => (
              <div
                key={n._id}
                className={`p-4 flex items-start justify-between gap-4 ${
                  n.isRead ? 'opacity-65' : 'bg-[#F2E6D4]/20'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-lg bg-[#F2E6D4] p-2 text-[#5A010E]">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      {n.senderName && (
                        <span className="text-[10px] rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                          From: {n.senderName}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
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
              <div className="p-10 text-center text-sm text-slate-500">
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
      )}

      {/* Create Help Ticket Modal */}
      {showTicketModal &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-[#5A010E]" />
                <h2 className="text-base font-bold text-slate-900">Create Help Ticket</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTicketModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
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
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTicketModal(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary py-2 px-5 text-xs">
                  <Send className="h-3.5 w-3.5" /> {submitting ? 'Creating...' : 'Create Help Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
      )}

      {/* Complaint Tracking Modal */}
      {detailTicket && (() => {
        const tStatus = detailTicket.ticketStatus || 'submitted';
        const isRejected = tStatus === 'rejected';
        const stepIdx =
          tStatus === 'resolved' ? 3 : tStatus === 'in_progress' ? 2 : tStatus === 'accepted' ? 1 : 0;
        const steps = [
          { label: 'Submitted', time: detailTicket.createdAt, Icon: Clock },
          { label: 'Accepted', time: detailTicket.acceptedAt, Icon: CheckCircle2 },
          { label: 'In Progress', time: detailTicket.inProgressAt, Icon: Wrench },
          { label: 'Resolved', time: detailTicket.resolvedAt, Icon: TicketCheck },
        ];
        const historyList =
          Array.isArray(detailTicket.ticketHistory) && detailTicket.ticketHistory.length > 0
            ? [...detailTicket.ticketHistory].sort(
                (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
              )
            : [
                {
                  status: 'submitted',
                  title: 'Complaint Submitted',
                  note: 'Ticket raised to support team',
                  timestamp: detailTicket.createdAt,
                  updatedByName: 'You',
                },
              ];

        return createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
            <div className="bg-white rounded-2xl border border-[#5A010E]/15 shadow-2xl w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {detailTicket.ticketId && (
                      <span className="font-mono text-xs font-bold text-[#5A010E] bg-[#F2E6D4] px-2 py-0.5 rounded-md">
                        {detailTicket.ticketId}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {detailTicket.category}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1.5">{detailTicket.subject}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTicket(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400 mb-1">Complaint Details</p>
                <p className="text-xs text-slate-700 whitespace-pre-wrap">{detailTicket.message}</p>
              </div>

              {/* 4-Step Progress Bar */}
              {isRejected ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center gap-2.5 text-rose-700">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold">Ticket Closed / Rejected</p>
                    {detailTicket.rejectedAt && (
                      <p className="text-[11px] text-rose-600">
                        {new Date(detailTicket.rejectedAt).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <div className="grid grid-cols-4 gap-2">
                    {steps.map((st, idx) => {
                      const done = idx <= stepIdx;
                      const StepIcon = st.Icon;
                      return (
                        <div key={st.label} className="flex flex-col items-center text-center">
                          <div
                            className={`h-8 w-8 rounded-full flex items-center justify-center border ${
                              done
                                ? 'bg-[#5A010E] text-[#F2E6D4] border-[#5A010E]'
                                : 'bg-slate-100 text-slate-400 border-slate-200'
                            }`}
                          >
                            <StepIcon className="h-3.5 w-3.5" />
                          </div>
                          <p
                            className={`text-[11px] font-semibold mt-1.5 ${
                              done ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {st.label}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                            {st.time
                              ? new Date(st.time).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Pending'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Activity Timeline */}
              <div>
                <p className="text-xs font-bold text-slate-800 mb-2">Complaint Activity Timeline</p>
                <div className="space-y-2.5 border-l-2 border-[#5A010E]/20 pl-3.5 ml-1.5">
                  {historyList.map((ev, i) => (
                    <div key={`${ev.status}-${i}`} className="relative">
                      <span className="absolute -left-[19px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#5A010E] ring-4 ring-white" />
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-900">{ev.title}</p>
                        <span className="text-[10px] text-slate-500">
                          {new Date(ev.timestamp).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {ev.note && <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>}
                      {ev.updatedByName && (
                        <p className="text-[10px] text-slate-400 mt-0.5">By: {ev.updatedByName}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}
    </div>
  );
}
