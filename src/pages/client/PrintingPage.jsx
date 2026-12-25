import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal, Pagination } from '../../components/Common';
import { Printer, Plus, RotateCcw, Code, Trash2, Search } from 'lucide-react';

export default function PrintingPage() {
  const [printers, setPrinters] = useState([]);
  const [printJobs, setPrintJobs] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const [zplPreview, setZplPreview] = useState(null);
  const [detailJob, setDetailJob] = useState(null);
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [jobForm, setJobForm] = useState({
    printerId: '',
    productId: '',
    labelFormat: '50x25mm',
    EPC: '',
  });

  const [printerForm, setPrinterForm] = useState({
    printerName: '',
    manufacturer: 'Zebra',
    model: 'ZD621R',
    connectionType: 'SDK',
    host: '',
    port: 9100,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [prRes, pjRes, pdRes] = await Promise.all([
        api.get('/printers'),
        api.get('/print-jobs'),
        api.get('/products'),
      ]);
      setPrinters(prRes.data.printers);
      setPrintJobs(pjRes.data.printJobs);
      setProducts(pdRes.data.products);
      if (prRes.data.printers.length > 0 && !jobForm.printerId) {
        setJobForm((prev) => ({ ...prev, printerId: prRes.data.printers[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load printing module');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegisterPrinter = async (e) => {
    e.preventDefault();
    try {
      await api.post('/printers', {
        printerName: printerForm.printerName,
        manufacturer: printerForm.manufacturer,
        model: printerForm.model,
        connectionType: printerForm.connectionType,
        connectionConfig: { host: printerForm.host, port: Number(printerForm.port) },
      });
      setShowPrinterModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register printer');
    }
  };

  const handlePrintJob = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/print-jobs', jobForm);
      setJobForm((prev) => ({ ...prev, EPC: '' }));
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Print job failed');
      loadData();
    }
  };

  const handleRetry = async (id) => {
    try {
      await api.post(`/print-jobs/${id}/retry`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Retry failed');
    }
  };

  const handleDeletePrinter = async (pr) => {
    if (!window.confirm(`Delete printer "${pr.printerName}"?`)) return;
    try {
      await api.delete(`/printers/${pr._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete printer');
    }
  };

  const handleDeleteJob = async (job) => {
    if (!window.confirm(`Delete print job for ${job.EPC}?`)) return;
    try {
      await api.delete(`/print-jobs/${job._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete print job');
    }
  };

  const filteredJobs = printJobs.filter((j) => {
    const q = jobSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (j.EPC || '').toLowerCase().includes(q) ||
      (j.productId?.productName || '').toLowerCase().includes(q) ||
      (j.printerId?.printerName || '').toLowerCase().includes(q);
    const matchesStatus = jobStatusFilter === 'all' || j.status === jobStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedJobs = filteredJobs.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">RFID Sticker Printing & Encoding</h1>
          <p className="text-xs sm:text-sm text-slate-500">
          </p>
        </div>
        <button
          onClick={() => setShowPrinterModal(true)}
          className="btn-secondary px-3 py-1.5 text-xs sm:px-4 sm:py-2.5 sm:text-sm whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Register Printer
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="card p-4 sm:p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Send Print & Encode Job</h2>
          <form onSubmit={handlePrintJob} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-700">RFID Printer *</label>
              <select
                required
                className="input-field mt-1"
                value={jobForm.printerId}
                onChange={(e) => setJobForm({ ...jobForm, printerId: e.target.value })}
              >
                <option value="">Select printer...</option>
                {printers.map((pr) => (
                  <option key={pr._id} value={pr._id}>
                    {pr.printerName} ({pr.model} - {pr.connectionType})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Product *</label>
              <select
                required
                className="input-field mt-1"
                value={jobForm.productId}
                onChange={(e) => setJobForm({ ...jobForm, productId: e.target.value })}
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.productName} ({p.SKU}) {p.activeTags?.length ? `[${p.activeTags[0].EPC}]` : '[No Tag]'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Label Format</label>
              <select
                className="input-field mt-1"
                value={jobForm.labelFormat}
                onChange={(e) => setJobForm({ ...jobForm, labelFormat: e.target.value })}
              >
                <option value="50x25mm">50x25mm Standard Retail</option>
                <option value="75x50mm">75x50mm Warehouse</option>
                <option value="100x50mm">100x50mm Carton</option>
                <option value="Jewellery-Flag">Jewellery Flag Tag</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Override EPC (optional)</label>
              <input
                placeholder="Uses product's active EPC if blank"
                className="input-field mt-1 font-mono uppercase"
                value={jobForm.EPC}
                onChange={(e) => setJobForm({ ...jobForm, EPC: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="btn-primary w-full sm:w-auto justify-center">
                <Printer className="h-4 w-4" /> Encode & Print Label
              </button>
            </div>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Registered Printers</h2>
          <div className="space-y-3">
            {printers.map((pr) => (
              <div key={pr._id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{pr.printerName}</p>
                  <p className="text-xs text-slate-500">
                    {pr.manufacturer} {pr.model} • {pr.connectionType}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge status={pr.status} />
                  <button
                    type="button"
                    onClick={() => handleDeletePrinter(pr)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete Printer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {printers.length === 0 && <p className="text-xs text-slate-500">No printers registered.</p>}
          </div>
        </div>
      </div>

      {/* Search & Filter Print Jobs */}
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search print jobs by EPC, product, or printer..."
            value={jobSearch}
            onChange={(e) => {
              setJobSearch(e.target.value);
              setPage(1);
            }}
            className="input-field pl-9"
          />
        </div>
        <select
          value={jobStatusFilter}
          onChange={(e) => {
            setJobStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="all">All Statuses ({printJobs.length})</option>
          <option value="completed">Completed</option>
          <option value="queued">Queued</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Mobile Print History (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-3">
        <h2 className="text-base font-semibold text-slate-900 px-1">Print & Encoding History</h2>
        {paginatedJobs.map((job) => (
          <div
            key={job._id}
            onClick={() => setDetailJob(job)}
            className="card p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-900 truncate">{job.productId?.productName}</p>
                <p className="font-mono text-[11px] text-slate-500 break-all mt-0.5">{job.EPC}</p>
              </div>
              <StatusBadge status={job.status} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Format</span>
                <span className="font-medium text-slate-800">{job.labelFormat}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Printer</span>
                <span className="text-slate-700 truncate block">{job.printerId?.printerName || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Verified</span>
                <span className="font-medium text-slate-800">{job.encodeVerified ? 'Yes' : 'No'}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setZplPreview(job)}
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                <Code className="h-3.5 w-3.5" /> ZPL
              </button>
              {job.status === 'failed' && (
                <button onClick={() => handleRetry(job._id)} className="btn-primary py-1 px-2.5 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </button>
              )}
              <button onClick={() => handleDeleteJob(job)} className="btn-secondary py-1 px-2 text-xs text-rose-600">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Print History */}
      <div className="hidden md:block card overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Print & Encoding History</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">EPC</th>
              <th className="px-4 py-3">Format</th>
              <th className="px-4 py-3">Printer</th>
              <th className="px-4 py-3">Verified</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedJobs.map((job) => (
              <tr
                key={job._id}
                onClick={() => setDetailJob(job)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 font-medium text-slate-900">{job.productId?.productName}</td>
                <td className="px-4 py-3 font-mono text-xs">{job.EPC}</td>
                <td className="px-4 py-3 text-slate-600">{job.labelFormat}</td>
                <td className="px-4 py-3 text-slate-600">{job.printerId?.printerName}</td>
                <td className="px-4 py-3 text-xs">{job.encodeVerified ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={job.status} />
                </td>
                <td className="px-4 py-3 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setZplPreview(job)}
                    className="btn-secondary py-1 px-2.5 text-xs"
                    title="View ZPL Command"
                  >
                    <Code className="h-3.5 w-3.5" /> ZPL
                  </button>
                  {job.status === 'failed' && (
                    <button onClick={() => handleRetry(job._id)} className="btn-primary py-1 px-2.5 text-xs">
                      <RotateCcw className="h-3.5 w-3.5" /> Retry
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteJob(job)}
                    className="btn-secondary py-1 px-2 text-xs text-rose-600"
                    title="Delete Print Job"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredJobs.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {zplPreview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">RFID Sticker & ZPL Payload</h2>
            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-[#F2E6D4]/25 p-3">
              <div className="bg-white p-2 rounded-lg shrink-0">
                <QRCodeSVG
                  value={JSON.stringify({
                    name: zplPreview.productId?.productName,
                    epc: zplPreview.EPC,
                    format: zplPreview.labelFormat,
                  })}
                  size={76}
                />
              </div>
              <div className="min-w-0 text-xs space-y-0.5">
                <p className="font-bold text-sm text-slate-900 truncate">{zplPreview.productId?.productName}</p>
                <p className="font-mono text-slate-600 break-all">EPC: {zplPreview.EPC}</p>
                <p className="text-slate-500">Format: {zplPreview.labelFormat}</p>
              </div>
            </div>
            <pre className="bg-slate-900 text-emerald-400 p-4 rounded-lg text-xs overflow-x-auto">
              {zplPreview.zplCommand}
            </pre>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setZplPreview(null)} className="btn-secondary">
                Close
              </button>
              <button onClick={() => window.print()} className="btn-primary">
                <Printer className="h-4 w-4" /> Print Sticker
              </button>
            </div>
          </div>
        </div>
      )}

      {showPrinterModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Register RFID Printer</h2>
            <form onSubmit={handleRegisterPrinter} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Printer Name *</label>
                <input
                  required
                  className="input-field mt-1"
                  value={printerForm.printerName}
                  onChange={(e) => setPrinterForm({ ...printerForm, printerName: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Manufacturer</label>
                  <input
                    className="input-field mt-1"
                    value={printerForm.manufacturer}
                    onChange={(e) => setPrinterForm({ ...printerForm, manufacturer: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Model</label>
                  <input
                    className="input-field mt-1"
                    value={printerForm.model}
                    onChange={(e) => setPrinterForm({ ...printerForm, model: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Connection Type</label>
                <select
                  className="input-field mt-1"
                  value={printerForm.connectionType}
                  onChange={(e) => setPrinterForm({ ...printerForm, connectionType: e.target.value })}
                >
                  <option value="SDK">SDK / Local Bridge</option>
                  <option value="USB">USB</option>
                  <option value="Ethernet">Ethernet (TCP/IP 9100)</option>
                  <option value="Wi-Fi">Wi-Fi (TCP/IP 9100)</option>
                  <option value="Bluetooth">Bluetooth</option>
                </select>
              </div>
              {(printerForm.connectionType === 'Ethernet' || printerForm.connectionType === 'Wi-Fi') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700">IP Address</label>
                    <input
                      className="input-field mt-1"
                      placeholder="192.168.1.50"
                      value={printerForm.host}
                      onChange={(e) => setPrinterForm({ ...printerForm, host: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700">Port</label>
                    <input
                      type="number"
                      className="input-field mt-1"
                      value={printerForm.port}
                      onChange={(e) => setPrinterForm({ ...printerForm, port: e.target.value })}
                    />
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowPrinterModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DetailModal
        open={Boolean(detailJob)}
        title={detailJob?.productId?.productName || 'Print Job Details'}
        subtitle={detailJob?.EPC}
        onClose={() => setDetailJob(null)}
        fields={
          detailJob
            ? [
                { label: 'Product', value: detailJob.productId?.productName || '—' },
                { label: 'EPC', value: detailJob.EPC, mono: true },
                { label: 'Label Format', value: detailJob.labelFormat },
                { label: 'Printer', value: detailJob.printerId?.printerName || '—' },
                { label: 'Encode Verified', value: detailJob.encodeVerified ? 'Yes' : 'No' },
                { label: 'Status', value: detailJob.status },
                {
                  label: 'Printed At',
                  value: detailJob.printedAt ? new Date(detailJob.printedAt).toLocaleString() : '—',
                },
              ]
            : []
        }
      />
    </div>
  );
}
