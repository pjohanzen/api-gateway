import React, { useState, useEffect } from 'react';
import { 
  HeartPulse, 
  RefreshCw, 
  Cpu, 
  HardDrive, 
  Terminal, 
  Sliders,
  Server
} from 'lucide-react';

export default function SystemHealthPage() {
  const [health, setHealth] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
      }
    } catch (err) {
      console.error('Failed to load system health:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600*24));
    const h = Math.floor(seconds % (3600*24) / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    const s = Math.floor(seconds % 60);
    return `${d}d ${h}h ${m}m ${s}s`;
  };

  if (loading || !health) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
          <span className="text-xs text-zinc-500 font-semibold tracking-wider uppercase">Gathering System Diagnostics...</span>
        </div>
      </div>
    );
  }

  const { system, services, envVariables } = health;

  return (
    <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">System Health & Diagnostics</h2>
          <p className="text-xs text-zinc-500 font-semibold mt-1">Review live node execution states, platform allocations, and service response latency.</p>
        </div>
        <button 
          onClick={fetchHealth}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-xs font-semibold rounded-lg transition"
        >
          <RefreshCw className="h-3 w-3" />
          Refresh Stats
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Core Process metrics */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl space-y-6">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-500" />
            CPU & Process Details
          </h3>
          <div className="space-y-4 text-xs font-semibold text-zinc-300">
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">CPU Model</span>
              <span className="text-zinc-200 text-right">{system.cpuModel}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">CPU Cores</span>
              <span className="text-zinc-200">{system.cpuCores} Cores</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">Load Averages (1m, 5m, 15m)</span>
              <span className="text-zinc-200 font-mono">{system.loadAverage.join(', ')}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">Node Runtime Engine</span>
              <span className="text-zinc-200 font-mono">{health.nodeVersion}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">Platform OS</span>
              <span className="text-zinc-200 capitalize">{health.platform} ({health.arch})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Process Uptime</span>
              <span className="text-zinc-200">{formatUptime(health.uptime)}</span>
            </div>
          </div>
        </div>

        {/* Memory status */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl space-y-6">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-indigo-500" />
            Physical Memory allocation
          </h3>
          <div className="space-y-4 text-xs font-semibold text-zinc-300">
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">Total System Memory</span>
              <span className="text-zinc-200 font-mono">{formatBytes(system.totalMemoryBytes)}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">Used Memory Buffer</span>
              <span className="text-zinc-200 font-mono">{formatBytes(system.usedMemoryBytes)}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-2">
              <span className="text-zinc-500">Free Memory Remaining</span>
              <span className="text-zinc-200 font-mono">{formatBytes(system.freeMemoryBytes)}</span>
            </div>
            <div className="pt-2">
              <div className="flex justify-between mb-1">
                <span className="text-zinc-500">RAM Utilisation</span>
                <span className="text-zinc-200">{system.memoryUsagePercent}%</span>
              </div>
              <div className="h-2 w-full bg-zinc-850 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${system.memoryUsagePercent}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Latencies & API Connection checks */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl space-y-6">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-500" />
            Service Status & Latencies
          </h3>
          <div className="space-y-4 text-xs font-semibold text-zinc-300">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div>
                <span className="text-zinc-200 block font-bold">Express Server Engine</span>
                <span className="text-[10px] text-zinc-500 font-semibold">Local port listener: {services.expressServer.port}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-zinc-500 font-mono">{services.expressServer.latencyMs} ms</span>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  services.expressServer.status === 'ONLINE' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
                }`}>
                  {services.expressServer.status}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-zinc-200 block font-bold">Pipedrive API</span>
                <span className="text-[10px] text-zinc-500 font-semibold">{services.pipedriveApi.domain || 'Mock Mode'}</span>
              </div>
              <div className="flex items-center gap-4">
                {services.pipedriveApi.status !== 'MOCK_MODE' && (
                  <span className="text-zinc-500 font-mono">{services.pipedriveApi.latencyMs} ms</span>
                )}
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  services.pipedriveApi.status === 'MOCK_MODE'
                    ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/40 animate-pulse'
                    : services.pipedriveApi.status === 'ONLINE' 
                      ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' 
                      : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
                }`}>
                  {services.pipedriveApi.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Env vars list */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl space-y-6">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <Sliders className="h-4 w-4 text-purple-500" />
            Environment Values
          </h3>
          <div className="space-y-3 font-mono text-[10px] text-zinc-400">
            {Object.entries(envVariables).map(([key, val]) => (
              <div key={key} className="flex justify-between border-b border-zinc-900 pb-2">
                <span className="text-zinc-500 select-none">{key}</span>
                <span className="text-zinc-300 break-all select-all font-semibold">{String(val)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
