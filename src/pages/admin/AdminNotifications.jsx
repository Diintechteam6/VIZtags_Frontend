import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Bell, Send, Inbox, Check, AlertCircle, CheckCircle2, Wrench, XCircle, History } from 'lucide-react';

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
      inputPlaceholder: 'e.g., Technician assigned, Issue resolved...',
      showCancelButton: true,
      confirmButtonText: 'Update Status',
      confirmButtonColor: status === 'rejected' ? '#e11d48' : '#5A010E',
    });
    if (!res.isConfirmed) return;
    try {
      await api.patch(`/admin/notifications/${n._id}/ticket-status`, {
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
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Notifications</h1>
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

        {/* Inbox, History & Sent */}
        {(() => {
          const activeInbox = inbox.filter(
            (n) => !(n.type === 'support_request' && ['resolved', 'rejected'].includes(n.ticketStatus))
          );
          const historyTickets = inbox.filter(
            (n) => n.type === 'support_request' && ['resolved', 'rejected'].includes(n.ticketStatus)
          );
          return (
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'inbox' ? 'bg-[#5A010E] text-[#F2E6D4]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Inbox className="h-3.5 w-3.5 inline mr-1.5" />
              Inbox ({activeInbox.length})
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
                        <span className="inline-flex items-center rounded-full bg-[#F2E6D4] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5A010E]">
                          {n.senderRole === 'client' ? 'Client Request' : 'Super Admin'}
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
                        <span className="text-xs font-semibold text-slate-800">
                          {n.senderName || n.clientId?.businessName || 'System'}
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
                <div className="p-8 text-center text-sm text-slate-500">No active notifications or client requests.</div>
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
                              {n.senderName || n.clientId?.businessName || 'Client'}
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
          );
        })()}
      </div>
    </div>
  );
}
