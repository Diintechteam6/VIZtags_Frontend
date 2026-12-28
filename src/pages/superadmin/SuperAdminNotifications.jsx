import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Bell, Send, Inbox, Check, Plus, X, CheckCircle2, Wrench, XCircle, History } from 'lucide-react';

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

  const handleTicketStatus = async (n, status) => {
    const labelMap = {
      accepted: 'Accept Complaint',
      in_progress: 'Mark In Progress',
      resolved: 'Resolve Complaint',
      rejected: 'Reject / Close Complaint',
    };
    const res = await Swal.fire({
      title: labelMap[status] || 'Update Ticket',
      input: 'text',
      inputLabel: 'Note for client (optional)',
      inputPlaceholder: 'e.g., Support team assigned, Issue resolved...',
      showCancelButton: true,
      confirmButtonText: 'Update Status',
      confirmButtonColor: status === 'rejected' ? '#e11d48' : '#5A010E',
    });
    if (!res.isConfirmed) return;
    try {
      await api.patch(`/superadmin/notifications/${n._id}/ticket-status`, {
        status,
        note: res.value || '',
      });
      window.dispatchEvent(new Event('viztags-notifications-updated'));
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ticket status');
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

      {/* Full-Width Inbox, History & Sent */}
      {(() => {
        const activeInbox = inbox.filter(
          (n) => !(n.type === 'support_request' && ['resolved', 'rejected'].includes(n.ticketStatus))
        );
        const historyTickets = inbox.filter(
          (n) => n.type === 'support_request' && ['resolved', 'rejected'].includes(n.ticketStatus)
        );
        return (
      <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'inbox' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Inbox className="h-3.5 w-3.5 inline mr-1.5" />
              Requests Inbox ({activeInbox.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'history' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <History className="h-3.5 w-3.5 inline mr-1.5" />
              History ({historyTickets.length})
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
              activeInbox.length > 0 ? (
                activeInbox.map((n) => {
                  const tStatus = n.ticketStatus || 'submitted';
                  const isTicket = n.type === 'support_request' && n.senderRole === 'client';
                  return (
                  <div key={n._id} className={`p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${n.isRead ? 'opacity-80' : 'bg-[#F2E6D4]/20'}`}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700">
                          {n.senderRole || 'Request'}
                        </span>
                        {isTicket && (
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            tStatus === 'resolved' ? 'bg-emerald-50 text-emerald-700' :
                            tStatus === 'in_progress' ? 'bg-indigo-50 text-indigo-700' :
                            tStatus === 'accepted' ? 'bg-blue-50 text-blue-700' :
                            tStatus === 'rejected' ? 'bg-rose-50 text-rose-700' :
                            'bg-amber-50 text-amber-700'
                          }`}>
                            {tStatus.replace('_', ' ')}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-[#5A010E]">
                          {n.senderName || n.senderId?.name || 'User'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isTicket && tStatus === 'submitted' && (
                        <>
                          <button onClick={() => handleTicketStatus(n, 'accepted')} className="btn-primary py-1 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                          </button>
                          <button onClick={() => handleTicketStatus(n, 'rejected')} className="btn-secondary py-1 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {isTicket && tStatus === 'accepted' && (
                        <button onClick={() => handleTicketStatus(n, 'in_progress')} className="btn-secondary py-1 px-2.5 text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50">
                          <Wrench className="h-3.5 w-3.5" /> In Progress
                        </button>
                      )}
                      {isTicket && (tStatus === 'accepted' || tStatus === 'in_progress') && (
                        <button onClick={() => handleTicketStatus(n, 'resolved')} className="btn-primary py-1 px-2.5 text-xs">
                          <Check className="h-3.5 w-3.5" /> Resolve
                        </button>
                      )}
                      {!n.isRead && (
                        <button onClick={() => markRead(n._id)} className="btn-secondary py-1 px-2.5 text-xs">
                          <Check className="h-3.5 w-3.5" /> Read
                        </button>
                      )}
                    </div>
                  </div>
                );})
              ) : (
                <div className="p-8 text-center text-sm text-slate-500">No active incoming requests.</div>
              )
            ) : tab === 'history' ? (
              historyTickets.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF6F0] text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Ticket / Subject</th>
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Resolution Note</th>
                        <th className="px-4 py-3">Raised & Resolved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {historyTickets.map((n) => {
                        const resolvedTime = n.resolvedAt || n.rejectedAt;
                        return (
                          <tr key={n._id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-900">{n.title}</p>
                              <p className="text-[11px] text-slate-500 line-clamp-1">{n.message}</p>
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">
                              {n.senderName || n.clientId?.businessName || n.senderId?.name || 'Client'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                n.ticketStatus === 'resolved'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                {n.ticketStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600 max-w-xs">
                              {n.resolutionNote || (n.ticketStatus === 'resolved' ? 'Resolved' : 'Closed')}
                            </td>
                            <td className="px-4 py-3 text-[11px] text-slate-500 whitespace-nowrap">
                              <div>Raised: {new Date(n.createdAt).toLocaleString('en-IN')}</div>
                              {resolvedTime && (
                                <div className="text-emerald-700 font-medium">
                                  Closed: {new Date(resolvedTime).toLocaleString('en-IN')}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-slate-500">No resolved or closed complaints yet.</div>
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
        );
      })()}

      {/* Send Notification Modal */}
      {showSendModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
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
