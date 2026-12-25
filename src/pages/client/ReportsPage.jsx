import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, DetailModal, Pagination } from '../../components/Common';
import { Download, Shield, Search } from 'lucide-react';

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailLog, setDetailLog] = useState(null);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    Promise.all([api.get('/reports/summary'), api.get('/audit-logs')])
      .then(([rRes, aRes]) => {
        setReport(rRes.data.report);
        setAuditLogs(aRes.data.logs);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reports'))
      .finally(() => setLoading(false));
  }, []);

  const buildCsvFromState = (type) => {
    let headers = [];
    let rows = [];
    if (type === 'products' || type === 'inventory') {
      headers = ['Product Name', 'SKU', 'Category', 'Quantity', 'Low Stock Threshold', 'Selling Price', 'Status'];
      rows = (report?.products || []).map((p) => [
        `"${(p.productName || '').replace(/"/g, '""')}"`,
        `"${p.SKU || ''}"`,
        `"${p.categoryId?.categoryName || 'Uncategorized'}"`,
        p.totalQuantity ?? 0,
        p.lowStockThreshold ?? 0,
        p.sellingPrice || 0,
        p.status || 'active',
      ]);
    } else if (type === 'tags') {
      headers = ['EPC', 'Tag Type', 'Status', 'Product Name', 'SKU', 'Assigned At'];
      rows = (report?.tags || []).map((t) => [
        t.EPC || '',
        t.tagType || '',
        t.status || '',
        `"${(t.productId?.productName || 'Unassigned').replace(/"/g, '""')}"`,
        `"${t.productId?.SKU || ''}"`,
        t.assignedAt ? new Date(t.assignedAt).toISOString() : '',
      ]);
    } else if (type === 'movements') {
      headers = ['Date', 'Product', 'SKU', 'Type', 'Quantity', 'Previous', 'New', 'Reference', 'Performed By'];
      rows = (report?.transactions || []).map((tx) => [
        new Date(tx.createdAt).toISOString(),
        `"${(tx.productId?.productName || '').replace(/"/g, '""')}"`,
        `"${tx.productId?.SKU || ''}"`,
        tx.transactionType || '',
        tx.quantity ?? 0,
        tx.previousQuantity ?? 0,
        tx.newQuantity ?? 0,
        `"${(tx.reference || '').replace(/"/g, '""')}"`,
        `"${tx.performedBy?.name || ''}"`,
      ]);
    }
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  };

  const triggerCsvDownload = (csvText, type) => {
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `viztags-${type}-report.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  };

  const downloadCsv = async (type) => {
    try {
      const response = await api.get(`/reports/export?type=${type}`, { responseType: 'text' });
      triggerCsvDownload(response.data, type);
    } catch (err) {
      if (report) {
        triggerCsvDownload(buildCsvFromState(type), type);
      } else {
        setError(err.response?.data?.message || 'Failed to export CSV report');
      }
    }
  };

  const modules = [...new Set(auditLogs.map((l) => l.module).filter(Boolean))];
  const filteredLogs = auditLogs.filter((l) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (l.action || '').toLowerCase().includes(q) ||
      (l.module || '').toLowerCase().includes(q) ||
      (l.userId?.name || '').toLowerCase().includes(q);
    const matchesMod = moduleFilter === 'all' || l.module === moduleFilter;
    return matchesSearch && matchesMod;
  });

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = filteredLogs.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">Reports & Audit Logs</h1>
        <p className="text-xs sm:text-sm text-slate-500"></p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { type: 'products', label: 'Product Catalog Report', count: report?.products?.length || 0 },
          { type: 'inventory', label: 'Inventory Valuation Report', count: report?.products?.length || 0 },
          { type: 'tags', label: 'RFID Tag Assignment Report', count: report?.tags?.length || 0 },
          { type: 'movements', label: 'Stock Movement Report', count: report?.transactions?.length || 0 },
        ].map((item) => (
          <div key={item.type} className="card p-3 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-3">
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">{item.label}</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-1">{item.count} records</p>
            </div>
            <button onClick={() => downloadCsv(item.type)} className="btn-secondary px-2.5 py-1.5 text-[11px] sm:text-xs w-full justify-center">
              <Download className="h-3.5 w-3.5 shrink-0" /> Export CSV
            </button>
          </div>
        ))}
      </div>

      {/* Search & Filter Audit Trail */}
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search audit logs by action, module, or user..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <select
          value={moduleFilter}
          onChange={(e) => {
            setModuleFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44 capitalize"
        >
          <option value="all">All Modules ({auditLogs.length})</option>
          {modules.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile Audit Trail (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Shield className="h-4 w-4 text-[#5A010E]" />
          <h2 className="text-base font-semibold text-slate-900">Audit Trail</h2>
        </div>
        {paginatedLogs.map((log) => (
          <div
            key={log._id}
            onClick={() => setDetailLog(log)}
            className="card p-3.5 space-y-2 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-xs font-semibold text-slate-900 break-all">{log.action}</p>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium capitalize text-slate-600 shrink-0">
                {log.module}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
              <span className="font-medium text-slate-700">{log.userId?.name || 'System'}</span>
              <span>{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Audit Trail */}
      <div className="hidden md:block card overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">Audit Trail</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Module</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedLogs.map((log) => (
              <tr
                key={log._id}
                onClick={() => setDetailLog(log)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 text-xs text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-slate-800">{log.userId?.name || 'System'}</td>
                <td className="px-4 py-3 capitalize text-slate-600">{log.module}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{log.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredLogs.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <DetailModal
        open={Boolean(detailLog)}
        title="Audit Log Details"
        subtitle={detailLog ? new Date(detailLog.createdAt).toLocaleString() : ''}
        onClose={() => setDetailLog(null)}
        fields={
          detailLog
            ? [
                { label: 'Action', value: detailLog.action, mono: true },
                { label: 'Module', value: detailLog.module },
                { label: 'Performed By', value: detailLog.userId?.name || 'System' },
                { label: 'User Email', value: detailLog.userId?.email || '—' },
                {
                  label: 'Details',
                  value: detailLog.details ? JSON.stringify(detailLog.details) : '—',
                  mono: true,
                  fullWidth: true,
                },
              ]
            : []
        }
      />
    </div>
  );
}
