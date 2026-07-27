'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Cable, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  Shield,
  Zap,
  Sliders,
  Play,
  RotateCw,
  History,
  Terminal,
  Server,
  Plus
} from 'lucide-react';

export default function WebhooksPage({ params }: { params: { connector: string } }) {
  const [stats, setStats] = useState<any | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // UI state variables
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [testingCrm, setTestingCrm] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [showTestModal, setShowTestModal] = useState(false);

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    triggerToast('Copied to clipboard', 'success');
  };

  const fetchData = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      // 1. Fetch Stats
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      
      // 2. Fetch Config
      const configRes = await fetch('/api/config');
      if (configRes.ok) {
        const configData = await configRes.json();
        setConfig(configData);
      }

      // 3. Fetch Full History to compute analytics
      const historyRes = await fetch('/api/history');
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setHistory(historyData.history || []);
      }
    } catch (err) {
      console.error('Failed to load webhook manager resources:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(true);
    
    // Background polling
    const interval = setInterval(() => fetchData(false), 5000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleConnector = async (crmSlug: string) => {
    const crmConfig = config[crmSlug];
    if (!crmConfig) return;

    const newEnabled = !crmConfig.enabled;
    triggerToast(`${newEnabled ? 'Enabling' : 'Disabling'} ${crmConfig.name} connector...`, 'success');
    
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [crmSlug]: {
            ...crmConfig,
            enabled: newEnabled
          }
        })
      });

      const data = await res.json();
      if (data.success) {
        triggerToast(`${crmConfig.name} status updated successfully`, 'success');
        fetchData();
      } else {
        triggerToast(`Failed to update status: ${data.error}`, 'error');
      }
    } catch (err: any) {
      triggerToast(err.message, 'error');
    }
  };

  const handleRotateSecret = async (crmSlug: string) => {
    const crmConfig = config[crmSlug];
    if (!crmConfig) return;

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let randStr = '';
    for (let i = 0; i < 24; i++) {
      randStr += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const newSecret = `whsec_${crmSlug}_${randStr}`;

    triggerToast(`Rotating authentication key for ${crmConfig.name}...`, 'success');

    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [crmSlug]: {
            ...crmConfig,
            secret: newSecret
          }
        })
      });

      const data = await res.json();
      if (data.success) {
        triggerToast(`${crmConfig.name} webhook key rotated successfully`, 'success');
        fetchData();
      } else {
        triggerToast(`Failed to rotate key: ${data.error}`, 'error');
      }
    } catch (err: any) {
      triggerToast(err.message, 'error');
    }
  };

  const handleTestWebhook = async (crmSlug: string) => {
    setTestingCrm(crmSlug);
    setTestResult(null);
    setShowTestModal(true);

    try {
      const res = await fetch('/api/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crm: crmSlug,
          type: 'valid'
        })
      });

      const data = await res.json();
      setTestResult(data);
      if (data.success) {
        triggerToast('Test webhook processed successfully by Gateway', 'success');
      } else {
        triggerToast('Gateway rejected webhook payload', 'error');
      }
      fetchData();
    } catch (err: any) {
      setTestResult({ success: false, error: err.message });
      triggerToast(err.message, 'error');
    } finally {
      setTestingCrm(null);
    }
  };

  const computeCrmAnalytics = (crmSlug: string) => {
    const crmHistory = history.filter(e => (e.crm || '').toLowerCase() === crmSlug.toLowerCase());
    
    const lastRequest = crmHistory.length > 0 ? crmHistory[0].timestamp : null;
    
    const successHistory = crmHistory.filter(e => e.status >= 200 && e.status < 300);
    const lastSuccess = successHistory.length > 0 ? successHistory[0].timestamp : null;
    
    const failureHistory = crmHistory.filter(e => e.status >= 400);
    const lastFailure = failureHistory.length > 0 ? failureHistory[0].timestamp : null;
    
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayRequests = crmHistory.filter(e => new Date(e.timestamp) >= todayStart).length;
    
    const totalTime = crmHistory.reduce((sum, e) => sum + (e.processingTimeMs || 0), 0);
    const avgResponseTime = crmHistory.length > 0 ? Math.round(totalTime / crmHistory.length) : 0;
    
    // Determine connection health status (Green, Yellow, Red)
    let health: 'green' | 'yellow' | 'red' = 'green';
    const crmConfig = config ? config[crmSlug] : null;
    const isEnabled = crmConfig?.enabled ?? false;

    if (!isEnabled) {
      health = 'red';
    } else if (crmHistory.length > 0 && crmHistory[0].status >= 400) {
      health = 'yellow';
    }

    return {
      lastRequest,
      lastSuccess,
      lastFailure,
      avgResponseTime,
      requestsToday: todayRequests,
      health
    };
  };

  const port = config?.env?.PORT || 3000;
  const globalSecret = config?.env?.WEBHOOK_SECRET || 'my-super-secret';

  const connectorsList = [
    { slug: 'gather', name: 'Gather CRM', defaultEnabled: true },
    { slug: 'kindred', name: 'Kindred CRM', defaultEnabled: false },
    { slug: 'passare', name: 'Passare CRM', defaultEnabled: false },
    { slug: 'srs', name: 'SRS CRM', defaultEnabled: false }
  ];

  return (
    <React.Fragment>
      <div className="flex-1 flex flex-col min-w-0">

        <main className="flex-1 p-8 overflow-y-auto max-h-[calc(100vh-64px)] space-y-8">
          <div>
            <span className="text-[10px] font-extrabold tracking-wider bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 px-2 py-1 rounded-md uppercase">Console Panel</span>
            <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Webhook Connections Manager</h2>
            <p className="text-xs text-zinc-500 font-semibold mt-1">Add, modify, test, or toggle webhook integrations linking funeral home CRMs to the Pipedrive sales pipelines.</p>
          </div>

          {loading ? (
            <div className="py-24 flex flex-col items-center gap-3 text-xs text-zinc-500 font-semibold uppercase tracking-wider">
              <RefreshCw className="h-6 w-6 text-blue-500 animate-spin" />
              Loading connector settings...
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {connectorsList.map((connector) => {
                const crmConfig = config?.[connector.slug] || { name: connector.name, enabled: false, secret: '' };
                const analytics = computeCrmAnalytics(connector.slug);
                const endpoint = `http://localhost:${port}/api/${connector.slug}/new-case`;
                const displaySecret = crmConfig.secret || globalSecret;
                const maskedSecret = displaySecret.substring(0, 8) + '•'.repeat(displaySecret.length - 8);

                return (
                  <motion.div
                    key={connector.slug}
                    layoutId={`card-${connector.slug}`}
                    className="bg-zinc-900/30 border border-zinc-900 rounded-xl overflow-hidden shadow-xl hover:border-zinc-800 transition duration-300 flex flex-col justify-between"
                  >
                    {/* Top segment */}
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                            <Cable className="h-5 w-5 text-zinc-400" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-zinc-100">{connector.name}</h3>
                            <span className="text-[10px] font-semibold text-zinc-500 font-mono">{connector.slug}</span>
                          </div>
                        </div>

                        {/* Connection health bubble */}
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${
                            analytics.health === 'green' ? 'bg-emerald-500 animate-pulse' :
                            analytics.health === 'yellow' ? 'bg-yellow-500' :
                            'bg-rose-500'
                          }`} />
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${
                            analytics.health === 'green' ? 'text-emerald-400' :
                            analytics.health === 'yellow' ? 'text-yellow-400' :
                            'text-rose-400'
                          }`}>
                            {analytics.health === 'green' ? 'HEALTHY' :
                             analytics.health === 'yellow' ? 'WARNING' :
                             'DISABLED'}
                          </span>
                        </div>
                      </div>

                      {/* Detail attributes */}
                      <div className="space-y-2 pt-2 text-xs font-semibold">
                        <div className="flex justify-between border-b border-zinc-900 pb-2">
                          <span className="text-zinc-500">Webhook Endpoint</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-zinc-300 text-[10px]">{endpoint}</span>
                            <button 
                              onClick={() => copyToClipboard(endpoint, `${connector.slug}-endpoint`)} 
                              className="text-zinc-500 hover:text-zinc-300 transition"
                            >
                              {copiedId === `${connector.slug}-endpoint` ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>

                        <div className="flex justify-between border-b border-zinc-900 pb-2">
                          <span className="text-zinc-500">Authentication Method</span>
                          <span className="text-zinc-300 font-medium">Bearer Auth</span>
                        </div>

                        <div className="flex justify-between border-b border-zinc-900 pb-2">
                          <span className="text-zinc-500">Webhook Key (Secret)</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-zinc-400 text-[10px]" title={displaySecret}>{maskedSecret}</span>
                            <button 
                              onClick={() => copyToClipboard(displaySecret, `${connector.slug}-secret`)} 
                              className="text-zinc-500 hover:text-zinc-300 transition"
                            >
                              {copiedId === `${connector.slug}-secret` ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div className="p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
                            <span className="text-[10px] text-zinc-500 block mb-1">Average Response Time</span>
                            <span className="text-sm font-bold text-zinc-300 font-mono">{analytics.avgResponseTime}ms</span>
                          </div>
                          <div className="p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
                            <span className="text-[10px] text-zinc-500 block mb-1">Requests Today</span>
                            <span className="text-sm font-bold text-zinc-300 font-mono">{analytics.requestsToday}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[10px] text-zinc-500">
                          <div>
                            <span className="block text-[8px] uppercase tracking-widest text-zinc-600 font-bold">Last Run</span>
                            <span className="font-medium text-zinc-400 block truncate">
                              {analytics.lastRequest ? new Date(analytics.lastRequest).toLocaleTimeString() : 'Never'}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[8px] uppercase tracking-widest text-zinc-600 font-bold text-emerald-500/80">Last Success</span>
                            <span className="font-medium text-zinc-400 block truncate">
                              {analytics.lastSuccess ? new Date(analytics.lastSuccess).toLocaleTimeString() : 'Never'}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[8px] uppercase tracking-widest text-zinc-600 font-bold text-rose-500/80">Last Failure</span>
                            <span className="font-medium text-zinc-400 block truncate">
                              {analytics.lastFailure ? new Date(analytics.lastFailure).toLocaleTimeString() : 'Never'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom action panel */}
                    <div className="p-4 bg-zinc-950/40 border-t border-zinc-900/60 flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleToggleConnector(connector.slug)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold shadow transition ${
                            crmConfig.enabled 
                              ? 'bg-rose-950/40 border border-rose-900/60 text-rose-400 hover:bg-rose-900/30' 
                              : 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 hover:bg-emerald-900/30'
                          }`}
                        >
                          {crmConfig.enabled ? 'Disable Connector' : 'Enable Connector'}
                        </button>
                        {crmConfig.enabled && (
                          <React.Fragment>
                            <button
                              onClick={() => handleRotateSecret(connector.slug)}
                              className="px-3 py-1.5 border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200 rounded-lg text-[10px] font-bold shadow flex items-center gap-1.5 transition"
                            >
                              <RotateCw className="h-3 w-3" />
                              Rotate Secret
                            </button>
                            <button
                              onClick={() => handleTestWebhook(connector.slug)}
                              disabled={testingCrm !== null}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-extrabold shadow flex items-center gap-1.5 transition glow-blue"
                            >
                              <Play className="h-3 w-3" />
                              Test Webhook
                            </button>
                          </React.Fragment>
                        )}
                      </div>

                      <div className="flex gap-1">
                        <a 
                          href={`/?tab=requests&crm=${connector.slug}`}
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 rounded-lg text-zinc-400 hover:text-zinc-200 transition"
                          title="View Request History"
                        >
                          <History className="h-3.5 w-3.5" />
                        </a>
                        <a 
                          href="/?tab=logs"
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 rounded-lg text-zinc-400 hover:text-zinc-200 transition"
                          title="View Live Logs"
                        >
                          <Terminal className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {/* Add Future Connector Card */}
              <div className="border border-dashed border-zinc-800 hover:border-zinc-700 bg-zinc-900/10 rounded-xl p-8 flex flex-col items-center justify-center text-center gap-4 transition duration-300 min-h-[300px]">
                <div className="h-12 w-12 rounded-full bg-zinc-900/50 border border-zinc-800 flex items-center justify-center text-zinc-500">
                  <Plus className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-400">Configure Additional Connectors</h3>
                  <p className="text-[11px] text-zinc-600 font-semibold mt-1 max-w-xs leading-relaxed">
                    Hook up bespoke REST mapper endpoints for next-gen CRMs. Placeholders can be mapped instantly.
                  </p>
                </div>
                <button
                  onClick={() => triggerToast('Select an inactive connector template above to enable its pipeline.', 'success')}
                  className="px-4 py-2 border border-zinc-800 hover:border-zinc-750 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 text-xs font-semibold rounded-lg shadow-sm transition"
                >
                  Configure Connector
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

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

      {/* Webhook Test Simulation Report Modal */}
      <AnimatePresence>
        {showTestModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => !testingCrm && setShowTestModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl p-6 overflow-hidden z-10 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                <span className="text-sm font-bold text-zinc-100 tracking-tight flex items-center gap-2">
                  <Server className="h-4.5 w-4.5 text-blue-500" />
                  Connector API Webhook Test Dispatch
                </span>
                {!testingCrm && (
                  <button 
                    onClick={() => setShowTestModal(false)}
                    className="text-zinc-500 hover:text-zinc-300 text-xs font-bold font-mono"
                  >
                    CLOSE
                  </button>
                )}
              </div>

              <div className="flex-1 py-2 space-y-4">
                {testingCrm ? (
                  <div className="py-12 flex flex-col items-center gap-3 text-xs text-zinc-500 font-semibold tracking-wider uppercase">
                    <RefreshCw className="h-6 w-6 text-blue-500 animate-spin" />
                    Executing integration webhook simulation...
                  </div>
                ) : testResult ? (
                  <div className="space-y-4 text-xs font-semibold">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-zinc-900/40 border border-zinc-900 rounded-lg">
                        <span className="text-[10px] text-zinc-500 block mb-1">Status Code</span>
                        <span className={`text-sm font-bold font-mono ${testResult.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {testResult.status} {testResult.statusText}
                        </span>
                      </div>
                      <div className="p-3 bg-zinc-900/40 border border-zinc-900 rounded-lg">
                        <span className="text-[10px] text-zinc-500 block mb-1">Execution Time</span>
                        <span className="text-sm font-bold text-zinc-300 font-mono">{testResult.durationMs}ms</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] text-zinc-500 uppercase tracking-widest block font-bold">Simulated Request Payload</span>
                      <pre className="p-3 bg-zinc-900/60 border border-zinc-900 rounded-lg text-[10px] font-mono text-zinc-400 overflow-x-auto max-h-32">
                        {JSON.stringify(testResult.payload, null, 2)}
                      </pre>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] text-zinc-500 uppercase tracking-widest block font-bold">Gateway Engine JSON Response</span>
                      <pre className="p-4 bg-zinc-900/60 border border-zinc-900 rounded-lg text-[10px] font-mono text-zinc-300 overflow-x-auto max-h-48 shadow-inner">
                        {JSON.stringify(testResult.response, null, 2)}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-zinc-500 font-medium">Dispatch failed to start.</div>
                )}
              </div>

              {!testingCrm && (
                <div className="flex items-center justify-end border-t border-zinc-900 pt-3">
                  <button
                    onClick={() => setShowTestModal(false)}
                    className="px-4 py-2 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 text-xs font-semibold rounded-lg transition"
                  >
                    Dismiss Report
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    
    </React.Fragment>
  );
}