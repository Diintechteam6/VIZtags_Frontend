import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/Common';
import { Download, Shield } from 'lucide-react';

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports & Audit Logs</h1>
        <p className="text-sm text-slate-500"></p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { type: 'products', label: 'Product Catalog Report', count: report?.products?.length || 0 },
          { type: 'inventory', label: 'Inventory Valuation Report', count: report?.products?.length || 0 },
          { type: 'tags', label: 'RFID Tag Assignment Report', count: report?.tags?.length || 0 },
          { type: 'movements', label: 'Stock Movement Report', count: report?.transactions?.length || 0 },
        ].map((item) => (
          <div key={item.type} className="card p-4 flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{item.label}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{item.count} records available</p>
            </div>
            <button onClick={() => downloadCsv(item.type)} className="btn-secondary text-xs w-full">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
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
            {auditLogs.map((log) => (
              <tr key={log._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-slate-800">{log.userId?.name || 'System'}</td>
                <td className="px-4 py-3 capitalize text-slate-600">{log.module}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{log.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
