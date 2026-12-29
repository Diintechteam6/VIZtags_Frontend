import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import Swal from 'sweetalert2';

export function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="w-full space-y-5 py-4 animate-pulse" aria-label={text}>
      {/* Top header skeleton */}
      <div className="flex items-center justify-between gap-4">
        <div className="h-7 w-40 rounded-lg bg-slate-200/80" />
        <div className="h-9 w-28 rounded-xl bg-slate-200/70" />
      </div>

      {/* Summary cards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200/70 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-slate-200/80" />
              <div className="h-8 w-8 rounded-xl bg-[#F2E6D4]/70" />
            </div>
            <div className="h-6 w-16 rounded-md bg-slate-200/90" />
          </div>
        ))}
      </div>

      {/* Search & table/list skeleton */}
      <div className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="h-9 w-full max-w-xs rounded-xl bg-slate-200/70" />
          <div className="h-9 w-28 rounded-xl bg-slate-200/70 hidden sm:block" />
        </div>
        <div className="divide-y divide-slate-100">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="h-11 w-11 rounded-xl bg-slate-200/80 shrink-0" />
                <div className="space-y-2 flex-1 max-w-md">
                  <div className="h-3.5 w-3/4 rounded bg-slate-200/90" />
                  <div className="h-2.5 w-1/2 rounded bg-slate-200/70" />
                </div>
              </div>
              <div className="h-6 w-20 rounded-full bg-slate-200/70 shrink-0" />
            </div>
          ))}
        </div>
      </div>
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
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accepted: 'bg-blue-50 text-blue-700 border-blue-200',
    matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    available: 'bg-blue-50 text-blue-700 border-blue-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    queued: 'bg-amber-50 text-amber-700 border-amber-200',
    encoding: 'bg-amber-50 text-amber-700 border-amber-200',
    retrying: 'bg-amber-50 text-amber-700 border-amber-200',
    unexpected: 'bg-amber-50 text-amber-700 border-amber-200',
    inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    disabled: 'bg-slate-100 text-slate-600 border-slate-200',
    unknown: 'bg-amber-50 text-amber-700 border-amber-200',
    offline: 'bg-slate-100 text-slate-600 border-slate-200',
    disconnected: 'bg-slate-100 text-slate-600 border-slate-200',
    archived: 'bg-slate-100 text-slate-600 border-slate-200',
    replaced: 'bg-purple-50 text-purple-700 border-purple-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    error: 'bg-rose-50 text-rose-700 border-rose-200',
    missing: 'bg-rose-50 text-rose-700 border-rose-200',
    retired: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const labels = {
    retired: 'Sold',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export function ErrorAlert({ message, onClose }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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
      if (onCloseRef.current) onCloseRef.current();
    });
  }, [message]);

  return null;
}

export function DetailModal({ open, title, subtitle, fields = [], onClose }) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {fields.map((f, idx) => (
            <div
              key={idx}
              className={`rounded-xl bg-slate-50/80 border border-slate-100 p-3 ${
                f.fullWidth ? 'sm:col-span-2' : ''
              }`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                {f.label}
              </span>
              <span
                className={`text-slate-800 font-medium break-words ${
                  f.mono ? 'font-mono text-[11px]' : ''
                }`}
              >
                {f.value !== undefined && f.value !== null && f.value !== '' ? f.value : '—'}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 flex justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function Pagination({ page, totalPages, totalItems, pageSize, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
      <span>
        Showing <strong className="text-slate-900">{start}–{end}</strong> of{' '}
        <strong className="text-slate-900">{totalItems}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Prev
        </button>
        <span className="px-2 font-semibold text-[#5A010E]">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );
}
