import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Bell, CheckCheck } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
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
    loadNotifications();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    loadNotifications();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500"></p>
        </div>
        <button onClick={markAllRead} className="btn-secondary text-xs">
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="card divide-y divide-slate-100">
        {notifications.map((n) => (
          <div key={n._id} className={`p-4 flex items-start justify-between gap-4 ${n.isRead ? 'opacity-65' : 'bg-blue-50/30'}`}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg bg-blue-50 p-2 text-blue-600">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{n.title}</p>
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
  );
}
