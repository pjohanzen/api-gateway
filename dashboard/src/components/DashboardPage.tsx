import React from 'react';
import { 
  Server, 
  Database, 
  Activity, 
  Cpu, 
  CheckCircle, 
  XCircle, 
  Clock, 
  RefreshCw,
  Zap,
  ChevronRight,
  Terminal,
  Play
} from 'lucide-react';
import MetricCard from './MetricCard';

interface DashboardPageProps {
  stats: any;
  loading: boolean;
  onRefresh: () => void;
  onTriggerTestWebhook: (type: 'valid' | 'missing' | 'invalid_auth') => void;
  onRunIntegrityCheck: () => void;
  onInspectRequest: (requestId: string) => void;
}

export default function DashboardPage({
  stats,
  loading,
  onRefresh,
  onTriggerTestWebhook,
  onRunIntegrityCheck,
  onInspectRequest
}: DashboardPageProps) {
  if (loading || !stats) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
          <span className="text-xs text-zinc-500 font-semibold tracking-wider uppercase">Loading Gateway Telemetry...</span>
        </div>
      </div>
    );
  }

  const { status, metrics, recentActivity } = stats;

  const serverOnline = status.server === 'ONLINE';
  const pipedriveOnline = status.pipedrive === 'ONLINE' || status.pipedrive === 'MOCK_MODE';

  return (
    <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">Gateway Console Overview</h2>
          <p className="text-xs text-zinc-500 font-semibold mt-1">Monitor real-time Gateway Engine telemetry, Workspace configurations, and logs.</p>
        </div>
        <button 
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-xs font-semibold rounded-lg transition"
        >
          <RefreshCw className="h-3 w-3" />
          Refresh Stats
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard 
          title="Webhooks Processed" 
          value={metrics.requestsToday} 
          icon={Activity} 
          subtext="Total transaction requests processed"
          glowColor="blue"
        />
        <MetricCard 
          title="Successful Deliveries" 
          value={metrics.successfulRequests} 
          icon={CheckCircle} 
          subtext="Committed to Destination Adapter"
          glowColor="emerald"
        />
        <MetricCard 
          title="Failed Transactions" 
          value={metrics.failedRequests} 
          icon={XCircle} 
          subtext="Validation or engine errors"
          glowColor={metrics.failedRequests > 0 ? 'rose' : undefined}
        />
        <MetricCard 
          title="Avg Gateway Latency" 
          value={`${metrics.avgResponseTimeMs}ms`} 
          icon={Clock} 
          subtext="Average integration execution runtime"
          glowColor="blue"
        />
      </div>

      {/* Health gauges and CPU/Memory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Engine Health */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl space-y-6">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Gateway Engine status</h3>
          <div className="space-y-4">
            {/* Server */}
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div className="flex items-center gap-3">
                <Server className={`h-5 w-5 ${serverOnline ? 'text-emerald-500' : 'text-rose-500'}`} />
                <div>
                  <span className="text-xs font-bold text-zinc-200 block">Express Gateway</span>
                  <span className="text-[10px] text-zinc-500 font-semibold">Listening Port: {status.port}</span>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                serverOnline ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
              }`}>
                {serverOnline ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            {/* Pipedrive */}
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div className="flex items-center gap-3">
                <Database className={`h-5 w-5 ${pipedriveOnline ? 'text-emerald-500' : 'text-rose-500'}`} />
                <div>
                  <span className="text-xs font-bold text-zinc-200 block">Pipedrive API (Destination)</span>
                  <span className="text-[10px] text-zinc-500 font-semibold">{status.domain || 'demo'}.pipedrive.com</span>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                status.pipedrive === 'MOCK_MODE'
                  ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/40 animate-pulse'
                  : pipedriveOnline 
                    ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' 
                    : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
              }`}>
                {status.pipedrive === 'MOCK_MODE' ? 'MOCK MODE' : status.pipedrive}
              </span>
            </div>

            {/* Pipeline & Queues */}
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-zinc-900">
              <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex flex-col justify-center">
                 <div className="text-[10px] font-bold text-zinc-500 mb-1">Pipeline</div>
                 <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5"><CheckCircle className="h-3 w-3" /> {stats.gatewayHealth?.pipeline || 'Healthy'}</div>
              </div>
              <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex flex-col justify-center">
                 <div className="text-[10px] font-bold text-zinc-500 mb-1">Registry</div>
                 <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5"><CheckCircle className="h-3 w-3" /> {stats.gatewayHealth?.connectorRegistry || 'Healthy'}</div>
              </div>
              <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex flex-col justify-center">
                 <div className="text-[10px] font-bold text-zinc-500 mb-1">Retry Queue</div>
                 <div className="text-xs font-bold text-zinc-300">{stats.queues?.retry || 0} Pending</div>
              </div>
              <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex flex-col justify-center">
                 <div className="text-[10px] font-bold text-zinc-500 mb-1">Dead Letter</div>
                 <div className="text-xs font-bold text-zinc-300">{stats.queues?.deadLetter || 0} Failed</div>
              </div>
            </div>

            {/* CPU/Memory Metrics */}
            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-xs text-zinc-400 font-semibold mb-1">
                  <span>Server Memory Usage</span>
                  <span>{metrics.memoryUsage}%</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-850 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${metrics.memoryUsage}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 font-semibold mb-1">
                  <span>Server CPU Load</span>
                  <span>{metrics.cpuUsage}%</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-850 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${metrics.cpuUsage}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Operations panel */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl space-y-6">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Operational Commands</h3>
          <div className="grid grid-cols-1 gap-3">
            <button 
              onClick={onRunIntegrityCheck}
              className="w-full flex items-center justify-between p-3 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 text-left rounded-xl transition group"
            >
              <div className="flex items-center gap-3">
                <Zap className="h-4 w-4 text-yellow-400" />
                <div>
                  <span className="text-xs font-bold text-zinc-200 block">Run Integrity Audit</span>
                  <span className="text-[10px] text-zinc-500 font-semibold">Test entire pipeline validation loop</span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-400 transition" />
            </button>

            <div className="border border-zinc-800 bg-zinc-900/40 rounded-xl p-4 space-y-3">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Simulate CRM Payload</span>
              <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => onTriggerTestWebhook('valid')}
                  disabled={!serverOnline}
                  className="px-2 py-2 bg-emerald-950/40 text-emerald-400 hover:bg-emerald-950/80 border border-emerald-900/60 text-[10px] font-bold rounded-lg transition disabled:opacity-40"
                >
                  Valid
                </button>
                <button 
                  onClick={() => onTriggerTestWebhook('missing')}
                  disabled={!serverOnline}
                  className="px-2 py-2 bg-rose-950/40 text-rose-400 hover:bg-rose-950/80 border border-rose-900/60 text-[10px] font-bold rounded-lg transition disabled:opacity-40"
                >
                  Missing
                </button>
                <button 
                  onClick={() => onTriggerTestWebhook('invalid_auth')}
                  disabled={!serverOnline}
                  className="px-2 py-2 bg-yellow-950/40 text-yellow-400 hover:bg-yellow-950/80 border border-yellow-900/60 text-[10px] font-bold rounded-lg transition disabled:opacity-40"
                >
                  Bad Auth
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Live log mini console */}
        <div className="p-6 bg-zinc-900/60 border border-zinc-900 rounded-xl flex flex-col h-[280px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Workspace Registry</h3>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {Object.entries(stats.connectedCrms).map(([name, enabled]) => {
              const isGather = name.toLowerCase() === 'gather';
              return (
                <div key={name} className="flex items-center justify-between p-2.5 bg-zinc-950 border border-zinc-900 rounded-lg text-xs font-semibold">
                  <span className="text-zinc-300 capitalize">{name} CRM</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                    isGather
                      ? enabled 
                        ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' 
                        : 'bg-yellow-950/40 text-yellow-500 border border-yellow-900/40 animate-pulse'
                      : 'bg-zinc-850/40 text-zinc-500 border border-zinc-800'
                  }`}>
                    {isGather ? (enabled ? 'Ready' : 'Disabled') : 'Planned'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Platform & Architecture Specifications */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Platform Overview */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Platform Specifications</h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-zinc-800/60 pb-2">
              <span className="text-zinc-400 font-semibold">Gateway Core Version</span>
              <span className="text-zinc-200 font-mono font-bold">v{stats.status?.version || '1.6.0'}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-800/60 pb-2">
              <span className="text-zinc-400 font-semibold">Architecture Specification</span>
              <span className="text-zinc-200 font-mono font-bold">v2.6 (Decoupled Registry)</span>
            </div>
            <div className="flex justify-between border-b border-zinc-800/60 pb-2">
              <span className="text-zinc-400 font-semibold">Pipeline Execution Engine</span>
              <span className="text-zinc-200 font-mono font-bold">v2.0 (Strict Validation)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400 font-semibold">Deployment Mode</span>
              <span className="text-zinc-200 font-mono font-bold capitalize">{stats.status?.environment || 'development'}</span>
            </div>
          </div>
        </div>

        {/* Connector Registry Specs */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Connector Registry</h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-zinc-800/60 pb-2">
              <span className="text-zinc-400 font-semibold">Registered Connectors</span>
              <span className="text-zinc-200 font-mono font-bold">{Object.keys(stats.connectedCrms || {}).length} Total</span>
            </div>
            <div className="flex justify-between border-b border-zinc-800/60 pb-2">
              <span className="text-zinc-400 font-semibold">Production Ready (MVP)</span>
              <span className="text-emerald-400 font-mono font-bold">{Object.keys(stats.connectedCrms || {}).filter(k => stats.connectedCrms[k]).length} Active</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400 font-semibold">Planned & Under Review</span>
              <span className="text-zinc-500 font-mono font-bold">{Object.keys(stats.connectedCrms || {}).filter(k => !stats.connectedCrms[k]).length} Slugs</span>
            </div>
          </div>
        </div>

        {/* Platform Overview/Philosophy */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Platform Integration Overview</h3>
          <p className="text-xs text-zinc-400 font-medium leading-relaxed">
            The FCA Integration Gateway decouples CRM variations. Every workspace connector translates vendor webhooks into the standard <code className="text-zinc-300 font-mono bg-zinc-950 px-1 py-0.5 rounded">FCAInternalModel</code> before delivering payloads to our Pipedrive Destination.
          </p>
        </div>
      </div>

      {/* Recent Webhook Requests */}
      <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6">Recent Webhook Transactions</h3>
        {recentActivity.length === 0 ? (
          <div className="py-10 flex flex-col items-center justify-center border border-dashed border-zinc-800 rounded-xl bg-zinc-950/50">
            <div className="h-12 w-12 rounded-full bg-blue-900/20 text-blue-500 flex items-center justify-center mb-4">
              <Terminal className="h-5 w-5" />
            </div>
            <h4 className="text-lg font-bold text-zinc-200 mb-2">Gateway is Idle</h4>
            <p className="text-sm text-zinc-400 font-medium max-w-md text-center mb-6">
              Welcome to the FCA Integration Gateway. There are currently no webhook transactions recorded. Follow the steps below to start processing data.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl px-6">
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">1</div>
                <div>
                  <div className="text-xs font-bold text-zinc-200 mb-1">Select a Connector Workspace</div>
                  <div className="text-[10px] text-zinc-500 font-medium">Use the Connector Hub to select a vendor (e.g. Gather).</div>
                </div>
              </div>
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">2</div>
                <div>
                  <div className="text-xs font-bold text-zinc-200 mb-1">Verify Configuration</div>
                  <div className="text-[10px] text-zinc-500 font-medium">Ensure credentials and webhooks are mapped correctly.</div>
                </div>
              </div>
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">3</div>
                <div>
                  <div className="text-xs font-bold text-zinc-200 mb-1">Simulate Payload</div>
                  <div className="text-[10px] text-zinc-500 font-medium">Use the "Simulate CRM Payload" tools above to send a test event.</div>
                </div>
              </div>
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">4</div>
                <div>
                  <div className="text-xs font-bold text-zinc-200 mb-1">Monitor Pipeline</div>
                  <div className="text-[10px] text-zinc-500 font-medium">Watch the payload translate to the FCA Internal Model and sync.</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-zinc-400 font-semibold">
              <thead className="text-[10px] uppercase text-zinc-500 tracking-wider border-b border-zinc-800">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Connector</th>
                  <th className="py-3 px-4">Resolved Person</th>
                  <th className="py-3 px-4">Funeral Home</th>
                  <th className="py-3 px-4">Latency</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {recentActivity.slice(0, 5).map((activity: any) => {
                  const isOk = activity.status >= 200 && activity.status < 300;
                  return (
                    <tr key={activity.requestId} className="hover:bg-zinc-900/40 transition">
                      <td className="py-3.5 px-4 font-mono text-zinc-500">{new Date(activity.timestamp).toLocaleTimeString()}</td>
                      <td className="py-3.5 px-4"><span className="text-zinc-200 capitalize">{activity.crm}</span></td>
                      <td className="py-3.5 px-4"><span className="text-zinc-300 font-bold">{activity.details.person}</span></td>
                      <td className="py-3.5 px-4"><span className="text-zinc-300">{activity.details.organization}</span></td>
                      <td className="py-3.5 px-4 text-zinc-500">{activity.duration}ms</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isOk 
                            ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' 
                            : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
                        }`}>
                          {activity.status} {isOk ? 'OK' : 'FAIL'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button 
                          onClick={() => onInspectRequest(activity.requestId)}
                          className="px-2.5 py-1.5 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 hover:text-zinc-200 text-[10px] font-bold rounded-lg transition"
                        >
                          Inspect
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
