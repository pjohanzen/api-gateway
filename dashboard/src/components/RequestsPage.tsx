import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Search, 
  Filter, 
  Calendar, 
  RefreshCw, 
  Eye, 
  CheckCircle, 
  XCircle,
  Clock
} from 'lucide-react';
import { RequestHistoryEntry } from '@/utils/shared-loader';

interface RequestsPageProps {
  onInspectRequest: (entry: RequestHistoryEntry) => void;
}

export default function RequestsPage({ onInspectRequest }: RequestsPageProps) {
  const [history, setHistory] = useState<RequestHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [search, setSearch] = useState('');
  const [crm, setCrm] = useState('all');
  const [status, setStatus] = useState('all');
  const [dateRange, setDateRange] = useState('all');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        search,
        crm,
        status,
        dateRange
      });
      const res = await fetch(`/api/history?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [search, crm, status, dateRange]);

  return (
    <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">Integration Request Monitor</h2>
          <p className="text-xs text-zinc-500 font-semibold mt-1">Live table feed of incoming CRM webhook payloads and Pipedrive synchronization details.</p>
        </div>
        <button 
          onClick={fetchHistory}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-xs font-semibold rounded-lg transition"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh Table
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-4 bg-zinc-900/40 border border-zinc-900 rounded-xl p-4">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-zinc-500" />
          </span>
          <input
            type="text"
            placeholder="Search by case ID, client name, org..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 pl-9 pr-4 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-zinc-800 transition"
          />
        </div>

        {/* CRM filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-zinc-500" />
          <select
            value={crm}
            onChange={(e) => setCrm(e.target.value)}
            className="bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
          >
            <option value="all">All Connectors</option>
            <option value="generic">Generic/Legacy</option>
            <option value="kindred">Kindred</option>
            <option value="gather">Gather</option>
            <option value="passare">Passare</option>
            <option value="srs">SRS</option>
          </select>
        </div>

        {/* Status Filter */}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="success">Success (2xx)</option>
          <option value="failed">Failed (5xx/4xx)</option>
          <option value="unauthorized">Unauthorized (401)</option>
          <option value="validation_error">Validation Error (400)</option>
        </select>

        {/* Date Filter */}
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-zinc-500" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Main logs list table */}
      <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl overflow-hidden">
        {loading && history.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center gap-2 text-xs text-zinc-500">
            <RefreshCw className="h-6 w-6 text-zinc-600 animate-spin" />
            Scanning Request Logs...
          </div>
        ) : history.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center border border-dashed border-zinc-800 rounded-xl bg-zinc-950/50">
            <div className="h-12 w-12 rounded-full bg-blue-900/20 text-blue-500 flex items-center justify-center mb-4">
              <Activity className="h-5 w-5" />
            </div>
            <h4 className="text-lg font-bold text-zinc-200 mb-2">Waiting for webhook traffic...</h4>
            <p className="text-sm text-zinc-400 font-medium max-w-md text-center">
              The Request Monitor is actively listening for incoming webhook events. Send a payload from your CRM to see transactions appear here in real-time.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-zinc-400 font-semibold">
              <thead className="text-[10px] uppercase text-zinc-500 tracking-wider border-b border-zinc-800 bg-zinc-900/20">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">CRM</th>
                  <th className="py-3 px-4">Case ID</th>
                  <th className="py-3 px-4">Person name</th>
                  <th className="py-3 px-4">Funeral Home</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {history.map((entry) => {
                  const isOk = entry.status >= 200 && entry.status < 300;
                  return (
                    <tr key={entry.requestId} className="hover:bg-zinc-900/40 transition">
                      <td className="py-3.5 px-4 font-mono text-zinc-500">
                        {new Date(entry.timestamp).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-zinc-200 capitalize">{entry.crm}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400">{entry.mappedPayload?.caseId || entry.rawPayload?.caseId || 'None'}</td>
                      <td className="py-3.5 px-4 text-zinc-300 font-bold">{entry.mappedPayload?.name || 'None'}</td>
                      <td className="py-3.5 px-4 text-zinc-300">{entry.mappedPayload?.organization || 'None'}</td>
                      <td className="py-3.5 px-4 text-zinc-500 font-semibold flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" />
                        {entry.processingTimeMs}ms
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isOk 
                            ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' 
                            : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
                        }`}>
                          {isOk ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {entry.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button 
                          onClick={() => onInspectRequest(entry)}
                          className="px-2.5 py-1.5 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 hover:text-zinc-200 text-[10px] font-bold rounded-lg transition"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
