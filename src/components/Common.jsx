import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';

export function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-[#5A010E] mb-2" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, color = 'oxblood' }) {
  const colors = {
    oxblood: 'bg-[#F2E6D4] text-[#5A010E]',
    indigo: 'bg-[#F5C542]/30 text-[#5A010E]',
    blue: 'bg-[#F2E6D4] text-[#5A010E]',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-[#F5C542]/35 text-[#5A010E]',
    rose: 'bg-rose-50 text-rose-700',
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-6 flex items-start justify-between gap-2 shadow-sm hover:shadow-md transition-all">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500 leading-tight">
          {title}
        </p>
        <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
          {value}
        </p>
        {subtitle && <p className="mt-1 text-[11px] sm:text-xs text-slate-600 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`rounded-xl p-2 sm:p-3 shadow-xs shrink-0 ${colors[color] || colors.oxblood}`}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    online: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    connected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    available: 'bg-blue-50 text-blue-700 border-blue-200',
    queued: 'bg-amber-50 text-amber-700 border-amber-200',
    encoding: 'bg-amber-50 text-amber-700 border-amber-200',
    retrying: 'bg-amber-50 text-amber-700 border-amber-200',
    unexpected: 'bg-amber-50 text-amber-700 border-amber-200',
    inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    offline: 'bg-slate-100 text-slate-600 border-slate-200',
    disconnected: 'bg-slate-100 text-slate-600 border-slate-200',
    archived: 'bg-slate-100 text-slate-600 border-slate-200',
    replaced: 'bg-purple-50 text-purple-700 border-purple-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
    error: 'bg-rose-50 text-rose-700 border-rose-200',
    missing: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

export function ErrorAlert({ message, onClose }) {
  useEffect(() => {
    if (!message) return;

    const safeMessage =
      /openssl|tlsv1|ssl3_read_bytes|stack|exception/i.test(message)
        ? 'Something went wrong while connecting. Please try again.'
        : message;

    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: safeMessage,
      confirmButtonText: 'OK',
      confirmButtonColor: '#5A010E',
      background: '#FFFFFF',
      color: '#0F172A',
      backdrop: 'rgba(15, 23, 42, 0.35)',
    }).then(() => {
      if (onClose) onClose();
    });
  }, [message, onClose]);

  return null;
}
