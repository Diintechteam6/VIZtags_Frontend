import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, ErrorAlert, StatusBadge } from '../../components/Common';
import { useNavigate } from 'react-router-dom';

export default function AdminClients() {
  const { selectClientContext } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/clients')
      .then((res) => setClients(res.data.clients))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load assigned clients'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Assigned Clients</h1>
        <p className="text-sm text-slate-500">Select a client to perform authorized inventory & RFID operations</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {clients.map((c) => (
          <div key={c._id} className="card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{c.businessName}</h3>
                <p className="text-sm text-slate-600">{c.ownerName} • {c.email}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {c.businessType}{c.city ? ` • ${c.city}` : ''} • {c.address || 'No address'}
                </p>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  selectClientContext(c._id);
                  navigate('/client/products');
                }}
                className="btn-primary text-xs py-1.5"
              >
                Open Client Workspace
              </button>
            </div>
          </div>
        ))}
        {clients.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500 md:col-span-2">
            No clients assigned to your city yet.
          </div>
        )}
      </div>
    </div>
  );
}
