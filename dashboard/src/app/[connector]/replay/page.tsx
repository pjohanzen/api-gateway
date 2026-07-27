'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCw,
  Trash2,
  Download,
  Eye,
  FileJson,
  CheckCircle,
  Clock,
  X
} from 'lucide-react';
import RequestDrawer from '@/components/RequestDrawer';
import { RequestHistoryEntry } from '@/utils/shared-loader';

export default function FailedRequestsPage({ params }: { params: { connector: string } }) {
  const [stats, setStats] = useState<any | null>(null);
  const [history, setHistory] = useState<RequestHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [crmFilter, setCrmFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Drawer
  const [selectedRequest, setSelectedRequest] = useState<RequestHistoryEntry | null>(null);

  // Retrying state trackers
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);

  // Notification Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      
      const historyRes = await fetch('/api/history');
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setHistory(historyData.history || []);
      }
    } catch (err) {
      console.error('Failed to load failed requests history:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(true);

    // Keyboard shortcuts (Esc to close drawer)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedRequest(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter list down to failed requests (status >= 400)
  const failedRequests = history.filter(entry => {
    if (entry.status < 400) return false;

    // Search query match
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchSearch = 
        (entry.requestId || '').toLowerCase().includes(query) ||
        (entry.mappedPayload?.caseId || '').toLowerCase().includes(query) ||
        (entry.mappedPayload?.name || '').toLowerCase().includes(query) ||
        (entry.errorMessage || '').toLowerCase().includes(query);
      if (!matchSearch) return false;
    }

    // CRM match
    if (crmFilter !== 'all') {
      if (entry.crm.toLowerCase() !== crmFilter.toLowerCase()) return false;
    }

    // Status filter match
    if (statusFilter !== 'all') {
      if (statusFilter === '400' && entry.status !== 400) return false;
      if (statusFilter === '401' && entry.status !== 401) return false;
      if (statusFilter === '403' && entry.status !== 403) return false;
      if (statusFilter === '500' && entry.status !== 500) return false;
      if (statusFilter === '501' && entry.status !== 501) return false;
    }

    return true;
  });

  // Pagination bounds
  const totalPages = Math.max(Math.ceil(failedRequests.length / itemsPerPage), 1);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRequests = failedRequests.slice(startIndex, startIndex + itemsPerPage);

  const handleRetrySingle = async (requestId: string) => {
    setRetryingId(requestId);
    triggerToast('Initiating case replay retry...', 'success');

    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'retry',
          requestId
        })
      });

      const data = await res.json();
      if (data.success) {
        triggerToast('Retry succeeded! Deal registered in Pipedrive.', 'success');
        fetchData();
      } else {
        triggerToast(`Retry failed: ${data.message || data.error}`, 'error');
        fetchData();
      }
    } catch (err: any) {
      triggerToast(err.message, 'error');
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAll = async () => {
    setRetryingAll(true);
    triggerToast('Executing bulk recovery retry on all failed requests...', 'success');

    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'retry-all'
        })
      });

      const data = await res.json();
      if (data.success) {
        triggerToast(data.message || 'Bulk recovery finished successfully.', 'success');
        fetchData();
      } else {
        triggerToast(`Bulk recovery encountered errors: ${data.error}`, 'error');
        fetchData();
      }
    } catch (err: any) {
      triggerToast(err.message, 'error');
    } finally {
      setRetryingAll(false);
    }
  };

  const handleDelete = async (requestId: string) => {
    if (!confirm('Are you sure you want to delete this log trace?')) return;
    
    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          requestId
        })
      });

      if (res.ok) {
        triggerToast('Request log erased successfully', 'success');
        fetchData();
      } else {
        triggerToast('Failed to delete request log', 'error');
      }
    } catch (err: any) {
      triggerToast(err.message, 'error');
    }
  };

  const handleExportJSON = (entry: RequestHistoryEntry) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(entry, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `request_trace_${entry.requestId}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast('JSON trace exported', 'success');
  };

  const handleDownloadLogs = (entry: RequestHistoryEntry) => {
    const logContent = `FCA Gateway Request Log Trace\n` +
      `==================================\n` +
      `Request ID: ${entry.requestId}\n` +
      `Timestamp: ${entry.timestamp}\n` +
      `CRM Connector: ${entry.crm}\n` +
      `Endpoint: ${entry.endpoint}\n` +
      `HTTP Status: ${entry.status}\n` +
      `Processing Time: ${entry.processingTimeMs}ms\n` +
      `Attempts: ${entry.attempts || 1}\n` +
      `Error Message: ${entry.errorMessage || 'None'}\n\n` +
      `Raw Payload:\n${JSON.stringify(entry.rawPayload, null, 2)}\n\n` +
      `Mapped Payload:\n${JSON.stringify(entry.mappedPayload, null, 2)}\n\n` +
      `Pipedrive Response:\n${JSON.stringify(entry.pipedriveResponse, null, 2)}\n`;
      
    const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(logContent);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `request_log_${entry.requestId}.txt`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast('Log file downloaded', 'success');
  };

  return (
    <React.Fragment>
      <div className="flex-1 flex flex-col min-w-0">

        <main className="flex-grow p-8 overflow-y-auto max-h-[calc(100vh-64px)] flex flex-col gap-6">
          {/* Header section */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="text-[10px] font-extrabold tracking-wider bg-rose-950/40 text-rose-400 border border-rose-900/60 px-2 py-1 rounded-md uppercase flex items-center gap-1.5 w-max">
                <AlertTriangle className="h-3 w-3 animate-pulse" />
                Pipeline Errors
              </span>
              <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Failed Request Replay Center</h2>
              <p className="text-xs text-zinc-500 font-semibold mt-1">Review webhook validation check faults, auth block logs, and retry transactions back into Pipedrive pipelines.</p>
            </div>
            
            {failedRequests.length > 0 && (
              <button
                onClick={handleRetryAll}
                disabled={retryingAll}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-800/40 text-white rounded-lg text-xs font-extrabold shadow flex items-center gap-2 transition glow-rose w-max"
              >
                {retryingAll ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
                Retry All Failed ({failedRequests.length})
              </button>
            )}
          </div>

          {/* Filtering Console */}
          <div className="flex flex-col md:flex-row md:items-center gap-4 bg-zinc-900/20 border border-zinc-900 rounded-xl p-4">
            <div className="relative flex-grow">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Search className="h-3.5 w-3.5 text-zinc-500" />
              </span>
              <input
                type="text"
                placeholder="Search by ID, Case number, name, or error..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-1.5 pl-9 pr-4 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-zinc-700 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-500" />
                <span className="text-[10px] text-zinc-500 font-bold uppercase">CRM</span>
              </div>
              <select
                value={crmFilter}
                onChange={(e) => { setCrmFilter(e.target.value); setCurrentPage(1); }}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-400 font-semibold focus:outline-none"
              >
                <option value="all">All Connectors</option>
                <option value="kindred">Kindred CRM</option>
                <option value="gather">Gather CRM</option>
                <option value="passare">Passare CRM</option>
                <option value="srs">SRS CRM</option>
                <option value="generic">Generic/Legacy</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-400 font-semibold focus:outline-none"
              >
                <option value="all">All Errors</option>
                <option value="400">400 Bad Request (Validation)</option>
                <option value="401">401 Unauthorized (Auth)</option>
                <option value="403">403 Forbidden (Disabled)</option>
                <option value="500">500 Internal Error (Sync)</option>
                <option value="501">501 Not Implemented</option>
              </select>
            </div>
          </div>

          {/* Table list */}
          <div className="flex-1 min-h-[400px] border border-zinc-900 bg-zinc-900/10 rounded-xl overflow-hidden shadow-xl flex flex-col justify-between">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-semibold">
                <thead>
                  <tr className="bg-zinc-900/30 text-zinc-500 border-b border-zinc-900 text-[10px] font-bold uppercase tracking-wider">
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">CRM</th>
                    <th className="p-4">Request ID</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Error message</th>
                    <th className="p-4 text-center">Attempts</th>
                    <th className="p-4">Duration</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900 text-zinc-300">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-24 text-center text-xs text-zinc-500 font-semibold uppercase tracking-wider">
                        <div className="flex flex-col items-center gap-3">
                          <RefreshCw className="h-6 w-6 text-blue-500 animate-spin" />
                          Parsing error traces...
                        </div>
                      </td>
                    </tr>
                  ) : paginatedRequests.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-24 text-center text-xs text-zinc-500 font-semibold">
                        No failed requests matching current filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedRequests.map((entry) => (
                      <tr 
                        key={entry.requestId}
                        className="hover:bg-zinc-900/30 transition duration-150 group"
                      >
                        <td className="p-4 text-zinc-400 font-medium whitespace-nowrap">
                          {new Date(entry.timestamp).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <span className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                            {entry.crm}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-zinc-500 text-[10px]">
                          {entry.requestId}
                        </td>
                        <td className="p-4">
                          <span className="bg-rose-950/40 text-rose-400 border border-rose-900/60 px-2 py-0.5 rounded text-[10px] font-bold">
                            {entry.status}
                          </span>
                        </td>
                        <td className="p-4 text-zinc-400 font-medium max-w-xs truncate" title={entry.errorMessage || ''}>
                          {entry.errorMessage || 'Unknown Error'}
                        </td>
                        <td className="p-4 text-center font-mono text-zinc-300 font-bold">
                          {entry.attempts || 1}
                        </td>
                        <td className="p-4 text-zinc-500 font-mono text-[10px] flex items-center gap-1.5 pt-6">
                          <Clock className="h-3.5 w-3.5" />
                          {entry.processingTimeMs}ms
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition">
                            <button
                              onClick={() => handleRetrySingle(entry.requestId)}
                              disabled={retryingId === entry.requestId}
                              className="p-1.5 bg-blue-600/10 hover:bg-blue-600 border border-blue-900/40 hover:border-blue-500 text-blue-400 hover:text-white rounded-lg transition"
                              title="Replay (Retry) Request"
                            >
                              {retryingId === entry.requestId ? (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => setSelectedRequest(entry)}
                              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-zinc-400 hover:text-zinc-200 rounded-lg transition"
                              title="View Full Payload Drawer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleExportJSON(entry)}
                              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-zinc-400 hover:text-zinc-200 rounded-lg transition"
                              title="Export JSON Trace"
                            >
                              <FileJson className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDownloadLogs(entry)}
                              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-zinc-400 hover:text-zinc-200 rounded-lg transition"
                              title="Download Trace Log File"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(entry.requestId)}
                              className="p-1.5 bg-rose-950/20 hover:bg-rose-900/30 border border-rose-900/40 text-rose-400 hover:text-rose-200 rounded-lg transition"
                              title="Erase Trace Log"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Panel */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-zinc-900 bg-zinc-950/40 flex items-center justify-between">
                <span className="text-[10px] text-zinc-500 font-bold uppercase">
                  Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, failedRequests.length)} of {failedRequests.length} Errors
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 border border-zinc-800 disabled:opacity-40 bg-zinc-900 hover:bg-zinc-850 rounded-lg transition"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-bold text-zinc-400 px-2">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 border border-zinc-800 disabled:opacity-40 bg-zinc-900 hover:bg-zinc-850 rounded-lg transition"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Slide-out drawer details */}
      <RequestDrawer 
        entry={selectedRequest}
        onClose={() => setSelectedRequest(null)}
      />

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-3 shadow-2xl ${
              toast.type === 'success' 
                ? 'bg-emerald-950/90 text-emerald-400 border-emerald-900 glow-emerald' 
                : 'bg-rose-950/90 text-rose-400 border-rose-900 glow-rose'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    
    </React.Fragment>
  );
}