import React, { useState, useEffect } from 'react';
import { 
  Terminal, 
  Search, 
  Filter, 
  RefreshCw, 
  Trash2,
  AlertCircle,
  Play
} from 'lucide-react';

export default function LogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('all');
  const [limit, setLimit] = useState(150);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchLogs = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const q = new URLSearchParams({
        search,
        level,
        limit: String(limit)
      });
      const res = await fetch(`/api/logs?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(true);
  }, [search, level, limit]);

  // Auto-refresh interval (tailing)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchLogs(false);
    }, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh, search, level, limit]);

  const getLogLevelStyle = (logLevel: string) => {
    const l = logLevel.toUpperCase();
    if (l === 'ERROR' || l.includes('FAIL') || l.includes('ERR')) {
      return 'text-rose-400 font-bold bg-rose-950/20 border-rose-900/40';
    }
    if (l === 'WARN' || l.includes('WARNING')) {
      return 'text-yellow-400 font-bold bg-yellow-950/20 border-yellow-900/40';
    }
    if (l === 'INFO') {
      return 'text-blue-400 bg-blue-950/20 border-blue-900/40';
    }
    return 'text-zinc-400 bg-zinc-900 border-zinc-800';
  };

  return (
    <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950 flex flex-col h-[calc(100vh-64px)]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">Winston Live Logs Feed</h2>
          <p className="text-xs text-zinc-500 font-semibold mt-1">Real-time scrollable feed of the integration gateway logger file trace.</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Auto Refresh Toggle */}
          <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-500 font-semibold">
            <input 
              type="checkbox" 
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="bg-zinc-950 border border-zinc-900 rounded-sm"
            />
            Auto-tail (3s)
          </label>
          <button 
            onClick={() => fetchLogs(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-xs font-semibold rounded-lg transition"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh Logs
          </button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-4 bg-zinc-900/40 border border-zinc-900 rounded-xl p-4">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-zinc-500" />
          </span>
          <input
            type="text"
            placeholder="Search logs message patterns..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 pl-9 pr-4 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-zinc-800 transition"
          />
        </div>

        {/* Level filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-zinc-500" />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
          >
            <option value="all">All Levels</option>
            <option value="info">INFO</option>
            <option value="warn">WARN</option>
            <option value="error">ERROR</option>
          </select>
        </div>

        {/* Limit filter */}
        <select
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
        >
          <option value="50">Last 50 Lines</option>
          <option value="150">Last 150 Lines</option>
          <option value="300">Last 300 Lines</option>
        </select>
      </div>

      {/* Logs Console Box */}
      <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden flex flex-col min-h-[300px]">
        {/* Terminal Header */}
        <div className="bg-zinc-900 px-4 py-2 border-b border-zinc-800 flex items-center justify-between text-[11px] font-bold text-zinc-500">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-zinc-500" />
            <span>combined.log</span>
          </div>
          <span className="font-mono text-zinc-600">PAGER=cat</span>
        </div>

        {/* Console Log lines */}
        <div className="flex-1 p-6 font-mono text-[11px] leading-relaxed overflow-y-auto space-y-2 bg-black select-all">
          {loading && logs.length === 0 ? (
            <div className="text-zinc-600 italic">Streaming gateway Winston logs...</div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-zinc-600">
              <Terminal className="h-8 w-8 mb-3 opacity-20" />
              <span className="italic font-bold">Gateway is idle.</span>
              <span className="text-[10px] mt-1">Awaiting webhook events to generate Winston trace logs.</span>
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex items-start gap-4 hover:bg-zinc-900/30 py-0.5 rounded transition">
                <span className="text-zinc-600 select-none shrink-0">{log.timestamp}</span>
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase select-none tracking-wider shrink-0 border ${getLogLevelStyle(log.level)}`}>
                  {log.level}
                </span>
                <span className="text-zinc-300 break-all">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
