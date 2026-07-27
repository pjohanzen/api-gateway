import React, { useState } from 'react';
import { 
  Cable, 
  Play, 
  Terminal, 
  ExternalLink,
  Info,
  CheckCircle,
  AlertTriangle,
  Clipboard,
  ShieldAlert
} from 'lucide-react';

interface IntegrationsPageProps {
  stats: any;
  secret: string;
  connectors?: any[]; // Inject connectors dynamically
  onTriggerTestWebhook: (type: 'valid' | 'missing' | 'invalid_auth') => void;
}

export default function IntegrationsPage({
  stats,
  secret,
  connectors = [],
  onTriggerTestWebhook
}: IntegrationsPageProps) {
  const [copiedCrm, setCopiedCrm] = useState<string | null>(null);

  const getWebhookUrl = (id: string) => {
    const port = stats?.status?.port || 3000;
    return `http://localhost:${port}/api/${id}/new-case`;
  };

  const copyToClipboard = (text: string, crmId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCrm(crmId);
    setTimeout(() => setCopiedCrm(null), 2000);
  };

  return (
    <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950">
      <div>
        <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">CRM Integrations & Connectors</h2>
        <p className="text-xs text-zinc-500 font-semibold mt-1">Configure, inspect and test CRM webhook endpoints connected to Pipedrive.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {connectors.map((crm) => {
          const webhookUrl = getWebhookUrl(crm.id);
          const lastCrmRequest = stats?.recentActivity?.find((e: any) => e.crm.toLowerCase() === crm.id.toLowerCase());
          
          return (
            <div 
              key={crm.id} 
              className={`p-6 bg-zinc-905 border border-zinc-800 rounded-xl flex flex-col justify-between space-y-6 transition-all duration-300 ${
                crm.enabled ? 'glow-blue' : ''
              }`}
            >
              {/* Connector Card Header */}
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-zinc-200">{crm.name}</span>
                    <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-500 tracking-wider uppercase">
                      v{crm.version}
                    </span>
                    {crm.placeholder && (
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-500 tracking-wider uppercase">
                        Future Ready
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 font-medium">{crm.description}</p>
                </div>
                <div className={`p-2 rounded-lg ${
                  crm.enabled ? 'bg-blue-950/40 text-blue-400 border border-blue-900/60' : 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                }`}>
                  <Cable className="h-4.5 w-4.5" />
                </div>
              </div>

              {/* URL & Authentication */}
              <div className="space-y-3 bg-zinc-900/40 border border-zinc-900/80 rounded-xl p-4">
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block mb-1">Target Webhook URL</span>
                  <div className="flex items-center gap-2 bg-zinc-950 px-2 py-1.5 rounded-lg border border-zinc-900">
                    <span className="text-[10px] font-mono text-zinc-400 select-all truncate flex-1">{webhookUrl}</span>
                    <button 
                      onClick={() => copyToClipboard(webhookUrl, crm.id)}
                      className="text-zinc-500 hover:text-zinc-300 transition"
                      title="Copy URL"
                    >
                      <Clipboard className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block mb-1">Capabilities</span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {(crm.capabilities || []).map((cap: string) => (
                      <span key={cap} className="text-[9px] font-bold bg-zinc-900 border border-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded-md">
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-zinc-500 block font-medium">Sync Status</span>
                  <span className="flex items-center gap-1.5 font-bold mt-1 text-zinc-300">
                    {crm.enabled ? (
                      <>
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                        Active Listener
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 text-zinc-600" />
                        Inactive Placeholder
                      </>
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block font-medium">Last Activity</span>
                  <span className="text-zinc-300 font-bold block mt-1">
                    {lastCrmRequest ? new Date(lastCrmRequest.timestamp).toLocaleTimeString() : 'No Syncs'}
                  </span>
                </div>
              </div>

              {/* Actions footer */}
              <div className="border-t border-zinc-900 pt-4 flex items-center justify-between gap-3">
                {copiedCrm === crm.id ? (
                  <span className="text-[10px] text-emerald-400 font-bold">✓ Copied URL</span>
                ) : (
                  <span />
                )}
                
                {crm.enabled ? (
                  <button 
                    onClick={() => onTriggerTestWebhook('valid')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-extrabold rounded-lg shadow glow-blue transition"
                  >
                    <Play className="h-3 w-3" />
                    Test Connection
                  </button>
                ) : (
                  <button 
                    disabled
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-800 bg-zinc-900 text-zinc-600 text-[10px] font-extrabold rounded-lg cursor-not-allowed"
                  >
                    Connector Disabled
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
