import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../services/api';
import { LoadingSpinner, ErrorAlert, StatusBadge, DetailModal, Pagination } from '../../components/Common';
import { confirmAction } from '../../utils/confirmDialog';
import { Printer, Plus, RotateCcw, Code, Trash2, Search, MoreVertical } from 'lucide-react';

export default function PrintingPage() {
  const [printers, setPrinters] = useState([]);
  const [printJobs, setPrintJobs] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTags, setActiveTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const [zplPreview, setZplPreview] = useState(null);
  const [printBatchModal, setPrintBatchModal] = useState(null);
  const [detailJob, setDetailJob] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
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
      const [prRes, pjRes, pdRes, tgRes] = await Promise.all([
        api.get('/printers'),
        api.get('/print-jobs'),
        api.get('/products'),
        api.get('/rfid-tags', { params: { status: 'active' } }),
      ]);
      setPrinters(prRes.data.printers);
      setPrintJobs(pjRes.data.printJobs);
      setProducts(pdRes.data.products);
      setActiveTags(tgRes.data.tags || []);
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
      let createdJobs = [];
      if (jobForm.EPC === '__ALL__') {
        const productTags = activeTags.filter(
          (t) => (t.productId?._id || t.productId) === jobForm.productId
        );
        if (productTags.length === 0) {
          setError('No active tags found for this product.');
          return;
        }
        const responses = await Promise.all(
          productTags.map((t) =>
            api.post('/print-jobs', {
              printerId: jobForm.printerId,
              productId: jobForm.productId,
              labelFormat: jobForm.labelFormat,
              EPC: t.EPC,
            })
          )
        );
        createdJobs = responses.map((r) => r.data.printJob).filter(Boolean);
      } else {
        const res = await api.post('/print-jobs', jobForm);
        if (res.data.printJob) createdJobs = [res.data.printJob];
      }
      setJobForm((prev) => ({ ...prev, EPC: '' }));
      if (createdJobs.length > 0) {
        setPrintBatchModal(createdJobs);
      }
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
    const ok = await confirmAction({
      title: 'Delete Printer?',
      text: `Delete printer "${pr.printerName}"?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
    try {
      await api.delete(`/printers/${pr._id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete printer');
    }
  };

  const handleDeleteJob = async (job) => {
    const ok = await confirmAction({
      title: 'Delete Print Job?',
      text: `Delete print job for ${job.EPC}?`,
      confirmText: 'Yes, Delete',
    });
    if (!ok) return;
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
        <div className="card p-4 sm:p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Printer className="h-4 w-4 text-[#5A010E]" /> Send Print &amp; Encode Job
            </h2>
          </div>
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
                onChange={(e) => {
                  const pid = e.target.value;
                  const matchingTags = activeTags.filter(
                    (t) => (t.productId?._id || t.productId) === pid
                  );
                  setJobForm({
                    ...jobForm,
                    productId: pid,
                    EPC: matchingTags[0]?.EPC || '',
                  });
                }}
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.productName} ({p.SKU}) — {p.activeTags?.length || 0} Active Tag(s)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Select RFID Tag (EPC) *</label>
              <select
                required
                className="input-field mt-1 font-mono text-xs"
                value={jobForm.EPC}
                onChange={(e) => setJobForm({ ...jobForm, EPC: e.target.value })}
              >
                <option value="">
                  {jobForm.productId ? 'Select tag EPC...' : 'Select a product first...'}
                </option>
                {(() => {
                  const productTags = activeTags.filter(
                    (t) => (t.productId?._id || t.productId) === jobForm.productId
                  );
                  return (
                    <>
                      {productTags.length > 1 && (
                        <option value="__ALL__">
                          All Active Tags ({productTags.length} Labels Together)
                        </option>
                      )}
                      {productTags.map((t) => (
                        <option key={t._id} value={t.EPC}>
                          {t.EPC} {t.replacesTagId ? '★ Replaced Tag' : ''}
                        </option>
                      ))}
                    </>
                  );
                })()}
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
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="btn-primary w-full sm:w-auto px-6 justify-center py-2.5">
                <Printer className="h-4 w-4" /> Encode &amp; Print Label
              </button>
            </div>
          </form>
        </div>

        <div className="card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">Registered Printers</h2>
            <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-[11px] font-bold text-[#5A010E]">
              {printers.length}
            </span>
          </div>
          <div className="space-y-2.5">
            {printers.map((pr) => (
              <div key={pr._id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 flex items-center justify-between gap-2">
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
            {printers.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center space-y-2.5">
                <p className="text-xs text-slate-500">No RFID printers registered yet.</p>
                <button
                  type="button"
                  onClick={() => setShowPrinterModal(true)}
                  className="btn-secondary py-1.5 px-3 text-xs mx-auto"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Printer
                </button>
              </div>
            )}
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
            <div className="pt-2 border-t border-slate-100 flex justify-end relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenActionId((prev) => (prev === job._id ? null : job._id))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                title="Actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {openActionId === job._id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                  <div className="absolute right-0 bottom-10 z-20 w-40 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        setZplPreview(job);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Code className="h-3.5 w-3.5" /> View ZPL &amp; QR
                    </button>
                    {job.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenActionId(null);
                          handleRetry(job._id);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionId(null);
                        handleDeleteJob(job);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Print History */}
      <div className="hidden md:block card overflow-visible">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Print History</h2>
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
            {paginatedJobs.map((job, idx) => (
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
                <td className="px-4 py-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setOpenActionId((prev) => (prev === job._id ? null : job._id))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                    title="Actions"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {openActionId === job._id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenActionId(null)} />
                      <div
                        className={`absolute right-4 z-20 w-40 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-left ${
                          idx >= paginatedJobs.length - 2 && paginatedJobs.length > 2 ? 'bottom-11' : 'top-11'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            setZplPreview(job);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Code className="h-3.5 w-3.5" /> View ZPL &amp; QR
                        </button>
                        {job.status === 'failed' && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenActionId(null);
                              handleRetry(job._id);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5A010E] hover:bg-[#F2E6D4]/40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Retry
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionId(null);
                            handleDeleteJob(job);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {paginatedJobs.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                  No print jobs yet. Register a printer and send a label job above.
                </td>
              </tr>
            )}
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

      {printBatchModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setPrintBatchModal(null)}
          >
            <div
              className={`bg-white rounded-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 ${
                printBatchModal.length > 1 ? 'max-w-3xl' : 'max-w-md'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">
                  Ready to Print ({printBatchModal.length} {printBatchModal.length === 1 ? 'Label' : 'Labels'})
                </h2>
                <span className="rounded-full bg-[#F2E6D4] px-2.5 py-0.5 text-xs font-mono font-semibold text-[#5A010E]">
                  {printBatchModal[0]?.labelFormat}
                </span>
              </div>

              <div
                className={`max-h-[65vh] overflow-y-auto pr-1 grid gap-2.5 ${
                  printBatchModal.length >= 3
                    ? 'grid-cols-2 sm:grid-cols-3'
                    : printBatchModal.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1'
                }`}
              >
                {printBatchModal.map((job, idx) => (
                  <div
                    key={job._id || idx}
                    className="rounded-xl border border-dashed border-[#5A010E]/25 bg-[#FAF6F0]/60 p-2.5 text-center space-y-1.5"
                  >
                    {printBatchModal.length > 1 && (
                      <span className="inline-block rounded-full bg-[#5A010E] px-2 py-0.5 text-[9px] font-bold text-[#F2E6D4]">
                        Label {idx + 1} of {printBatchModal.length}
                      </span>
                    )}
                    <div className="flex justify-center bg-white p-1.5 rounded-lg border border-slate-100 w-fit mx-auto">
                      <QRCodeSVG
                        value={JSON.stringify({
                          name: job.productId?.productName,
                          sku: job.productId?.SKU,
                          epc: job.EPC,
                          format: job.labelFormat,
                        })}
                        size={printBatchModal.length > 1 ? 68 : 96}
                      />
                    </div>
                    <p className="font-bold text-xs text-slate-900 truncate">{job.productId?.productName}</p>
                    <p className="text-[10px] font-mono text-slate-500">SKU: {job.productId?.SKU}</p>
                    <p className="font-mono text-[9px] bg-white rounded border border-slate-200 px-1.5 py-0.5 text-slate-700 break-all leading-tight">
                      {job.EPC}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setPrintBatchModal(null)} className="btn-secondary">
                  Close
                </button>
                <button type="button" onClick={() => window.print()} className="btn-primary">
                  <Printer className="h-4 w-4" /> Print {printBatchModal.length > 1 ? `All (${printBatchModal.length})` : 'Label'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {zplPreview &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setZplPreview(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-bold text-slate-900">RFID Sticker &amp; ZPL Payload</h2>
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
          </div>,
          document.body
        )}

      {showPrinterModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 sm:p-6"
            onClick={() => setShowPrinterModal(false)}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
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
        </div>,
          document.body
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
