'use client';

import React, { useState, useEffect, use } from 'react';
import { 
  FileCode, 
  Key, 
  Server, 
  Download, 
  HelpCircle, 
  ListTodo, 
  AlertCircle,
  Copy,
  Check,
  ChevronRight,
  BookOpen,
  Cpu,
  Layers,
  Shield,
  Terminal,
  Clock,
  History,
  Activity
} from 'lucide-react';

interface Params {
  connector: string;
}

export default function DocsPortalPage({ params: paramsPromise }: { params: Promise<Params> }) {
  const params = use(paramsPromise);
  const [activeTab, setActiveTab] = useState<string>('getting-started');
  const [stats, setStats] = useState<any | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const connector = params?.connector || 'gather';

  const getConnectorDisplayName = (slug: string) => {
    const names: Record<string, string> = {
      gather: 'Gather',
      kindred: 'Kindred',
      passare: 'Passare',
      srs: 'SRS Computing',
      generic: 'Generic Fallback'
    };
    return names[slug.toLowerCase()] || slug.toUpperCase();
  };

  const displayName = getConnectorDisplayName(connector);

  const fetchStats = async () => {
    try {
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) setStats(await statsRes.json());
      const configRes = await fetch('/api/config');
      if (configRes.ok) setConfig(await configRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const port = config?.env?.PORT || 3000;
  const connectorSecret = config?.[connector]?.secret || config?.env?.WEBHOOK_SECRET || 'whsec_token_7718FEqiz2JzVdBP4r90XRCK';
  const endpointUrl = `http://localhost:${port}/api/${connector}/new-case`;

  const curlExample = `curl -X POST "${endpointUrl}" \\
  -H "Authorization: Bearer ${connectorSecret}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "${connector.toUpperCase()}-99218",
    "deceased": {
      "firstName": "George",
      "lastName": "Davis",
      "email": "george.davis@example.com",
      "phone": "512-555-0199"
    },
    "location": {
      "name": "Grace Gardens Funeral Home",
      "address": "456 Oak Ave",
      "city": "Austin",
      "state": "TX",
      "zip": "78704"
    },
    "service": {
      "date": "2026-07-20",
      "director": "Sarah Connor"
    },
    "status": "Arranging",
    "triggerType": "At Need"
  }'`;

  // Left sub-navigation links
  const navigationItems = [
    { id: 'getting-started', label: 'Getting Started', icon: BookOpen },
    { id: 'architecture', label: 'Platform Architecture', icon: Cpu },
    { id: 'connectors', label: 'Workspace Registry', icon: Layers },
    { id: 'api', label: 'API Reference', icon: FileCode },
    { id: 'security', label: 'Security & Secrets', icon: Shield },
    { id: 'deployment', label: 'Deployment Specs', icon: Server },
    { id: 'troubleshooting', label: 'Troubleshooting & FAQ', icon: HelpCircle },
    { id: 'connector-sdk', label: 'Connector SDK', icon: Terminal },
    { id: 'changelog', label: 'Platform Changelog', icon: History },
  ];

  return (
    <div className="flex-grow flex flex-col min-w-0 bg-zinc-950">
      <div className="flex-1 flex max-h-[calc(100vh-64px)] overflow-hidden">
        
        {/* Left Sub-Sidebar (Stripe/Supabase style) */}
        <aside className="w-56 border-r border-zinc-900 bg-zinc-950/40 p-4 flex flex-col space-y-1.5 shrink-0 overflow-y-auto">
          <div className="px-3 py-1 mb-2">
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Docs Navigation</span>
          </div>
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-zinc-900 text-zinc-100 border border-zinc-800'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-blue-500' : 'text-zinc-500'}`} />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Content columns */}
        <div className="flex-grow grid grid-cols-1 xl:grid-cols-12 overflow-hidden">
          
          {/* Main Content Area */}
          <div className="xl:col-span-8 p-8 overflow-y-auto max-h-[calc(100vh-64px)] space-y-10 border-r border-zinc-900">
            
            {/* Dynamic Content sections based on activeTab */}
            {activeTab === 'getting-started' && (
              <div className="space-y-8">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-blue-950/40 text-blue-400 border border-blue-900/60 px-2.5 py-1 rounded-md uppercase">Onboarding Portal</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Integrating {displayName} Webhooks</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Official developer guidelines for {displayName} systems to synchronize case logs with the FCA Integration Gateway.</p>
                </div>

                <div className="p-5 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
                  <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <ListTodo className="h-4 w-4 text-blue-500" />
                    Integration Checklist
                  </h3>
                  <ul className="space-y-3.5 text-xs text-zinc-400 font-semibold">
                    <li className="flex items-start gap-3">
                      <span className="h-5 w-5 bg-blue-950/80 border border-blue-900/50 rounded-md text-[10px] text-blue-400 flex items-center justify-center font-bold mt-0.5 shrink-0">1</span>
                      <div>
                        <span className="text-zinc-200 block mb-0.5">Bind Target URL</span>
                        Configure outbound payload dispatches to target the ingestion URL: <code className="text-zinc-300 text-[10px] bg-zinc-950 px-1 py-0.5 rounded">/api/{connector}/new-case</code>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="h-5 w-5 bg-blue-950/80 border border-blue-900/50 rounded-md text-[10px] text-blue-400 flex items-center justify-center font-bold mt-0.5 shrink-0">2</span>
                      <div>
                        <span className="text-zinc-200 block mb-0.5">Authorization Headers</span>
                        Embed the specific workspace secret inside the HTTP <code className="text-zinc-300 font-mono">Authorization</code> header as a Bearer token.
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="h-5 w-5 bg-blue-950/80 border border-blue-900/50 rounded-md text-[10px] text-blue-400 flex items-center justify-center font-bold mt-0.5 shrink-0">3</span>
                      <div>
                        <span className="text-zinc-200 block mb-0.5">Construct JSON Struct</span>
                        Map the CRM's native deceased, funeral service, and location parameters matching the expected validation schema.
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="h-5 w-5 bg-blue-950/80 border border-blue-900/50 rounded-md text-[10px] text-blue-400 flex items-center justify-center font-bold mt-0.5 shrink-0">4</span>
                      <div>
                        <span className="text-zinc-200 block mb-0.5">Dispatch Trigger Filters</span>
                        Verify trigger settings filter for appropriate events (e.g. at-need dispatches) to optimize pipeline traffic.
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'architecture' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-purple-950/40 text-purple-400 border border-purple-900/60 px-2.5 py-1 rounded-md uppercase">Core System Design</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Platform Architecture</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">The decoupled translation flow resolving vendor anomalies into standard models.</p>
                </div>

                <div className="space-y-4 text-xs text-zinc-400 font-semibold leading-relaxed">
                  <p>
                    The FCA Integration Gateway decouples CRM variation. Instead of mapping Pipedrive pipelines to each vendor directly, the Gateway instantiates dynamic workspaces from the **Connector Registry** upon request.
                  </p>
                  
                  <div className="border border-zinc-900 bg-zinc-900/20 p-5 rounded-xl space-y-3">
                    <h4 className="text-zinc-200 font-bold">Key Architectural Layers:</h4>
                    <ul className="list-disc pl-4 space-y-2">
                      <li><strong className="text-zinc-300">Ingestion Router:</strong> Intercepts webhooks, authenticates headers, and identifies the active CRM slug parameters.</li>
                      <li><strong className="text-zinc-300">Connector Interface:</strong> Exposes standardized methods (`validate`, `map`, `normalize`, `transform`) ensuring consistent gateway interaction.</li>
                      <li><strong className="text-zinc-300">Internal FCA Model:</strong> A strict canonical JSON scheme representing standard fields (Case ID, contacts, dates) that acts as the source-of-truth.</li>
                      <li><strong className="text-zinc-300">Destination Service (Pipedrive Adapter):</strong> Resolves organization duplicates, duplicates matching contact emails, and maps deals to visual Pipedrive stages.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'connectors' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 px-2.5 py-1 rounded-md uppercase">Workspace Registry</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Connector Status Matrix</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Status matrix and API registry coverage for registered integrations.</p>
                </div>

                <div className="overflow-x-auto border border-zinc-900 rounded-xl">
                  <table className="w-full text-xs text-left text-zinc-400 font-semibold">
                    <thead className="text-[10px] uppercase text-zinc-500 tracking-wider bg-zinc-950/40 border-b border-zinc-900">
                      <tr>
                        <th className="py-3 px-4">Workspace</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Authentication</th>
                        <th className="py-3 px-4">Simulator</th>
                        <th className="py-3 px-4">Replay Support</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900">
                      <tr>
                        <td className="py-3.5 px-4 font-bold text-zinc-200">Gather</td>
                        <td className="py-3.5 px-4"><span className="px-2.5 py-0.5 rounded-full bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 text-[9px] font-bold">Production Ready</span></td>
                        <td className="py-3.5 px-4 font-mono text-zinc-500">Bearer Token</td>
                        <td className="py-3.5 px-4 text-emerald-500 font-bold">Available</td>
                        <td className="py-3.5 px-4 text-emerald-500 font-bold">Supported</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 px-4 font-bold text-zinc-300">Kindred</td>
                        <td className="py-3.5 px-4"><span className="px-2.5 py-0.5 rounded-full bg-zinc-900 text-zinc-500 border border-zinc-800 text-[9px] font-bold">Planned</span></td>
                        <td className="py-3.5 px-4 font-mono text-zinc-500">Bearer Token</td>
                        <td className="py-3.5 px-4 text-zinc-600">Unavailable</td>
                        <td className="py-3.5 px-4 text-emerald-500 font-bold">Supported</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 px-4 font-bold text-zinc-300">Passare</td>
                        <td className="py-3.5 px-4"><span className="px-2.5 py-0.5 rounded-full bg-zinc-900 text-zinc-500 border border-zinc-800 text-[9px] font-bold">Planned</span></td>
                        <td className="py-3.5 px-4 font-mono text-zinc-500">Bearer Token</td>
                        <td className="py-3.5 px-4 text-zinc-600">Unavailable</td>
                        <td className="py-3.5 px-4 text-emerald-500 font-bold">Supported</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 px-4 font-bold text-zinc-300">SRS Computing</td>
                        <td className="py-3.5 px-4"><span className="px-2.5 py-0.5 rounded-full bg-zinc-900 text-zinc-500 border border-zinc-800 text-[9px] font-bold">Planned</span></td>
                        <td className="py-3.5 px-4 font-mono text-zinc-500">Bearer Token</td>
                        <td className="py-3.5 px-4 text-zinc-600">Unavailable</td>
                        <td className="py-3.5 px-4 text-emerald-500 font-bold">Supported</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'api' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-orange-950/40 text-orange-400 border border-orange-900/60 px-2.5 py-1 rounded-md uppercase">Ingestion API</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">API Specification Reference</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Webhook targets, HTTP protocols, status responses, and mapping logic.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3.5 bg-zinc-950 border border-zinc-900 rounded-xl font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-900 rounded font-bold uppercase text-[9px]">POST</span>
                      <span className="text-zinc-300 select-all truncate">{endpointUrl}</span>
                    </div>
                    <button 
                      onClick={() => copyToClipboard(endpointUrl, 'endpoint')}
                      className="text-zinc-500 hover:text-zinc-300 transition"
                    >
                      {copiedText === 'endpoint' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>

                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-bold text-zinc-455 uppercase tracking-wider block">Response Status Handlers</span>
                    <div className="overflow-x-auto border border-zinc-900 rounded-xl">
                      <table className="w-full text-xs text-left text-zinc-400 font-semibold">
                        <thead className="text-[10px] text-zinc-500 uppercase tracking-widest bg-zinc-950/40 border-b border-zinc-900">
                          <tr>
                            <th className="py-2.5 px-4">Code</th>
                            <th className="py-2.5 px-4">Meaning</th>
                            <th className="py-2.5 px-4">Gateway Resolution Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-900">
                          <tr>
                            <td className="py-3 px-4 font-bold text-emerald-400">201 Created</td>
                            <td className="py-3 px-4 text-zinc-300">Successfully Processed</td>
                            <td className="py-3 px-4 text-zinc-500">Normal execution; mapped canonical model created in Pipedrive.</td>
                          </tr>
                          <tr>
                            <td className="py-3 px-4 font-bold text-blue-400">200 OK</td>
                            <td className="py-3 px-4 text-zinc-300">Ignored Event type</td>
                            <td className="py-3 px-4 text-zinc-500">The request is syntax valid but skipped due to trigger filter rules.</td>
                          </tr>
                          <tr>
                            <td className="py-3 px-4 font-bold text-yellow-500">400 Bad Request</td>
                            <td className="py-3 px-4 text-zinc-300">Validation Fail</td>
                            <td className="py-3 px-4 text-zinc-500">Required payload properties are missing or map keys fail.</td>
                          </tr>
                          <tr>
                            <td className="py-3 px-4 font-bold text-rose-500">401 Unauthorized</td>
                            <td className="py-3 px-4 text-zinc-300">Authentication Fail</td>
                            <td className="py-3 px-4 text-zinc-500">Missing or invalid Bearer token mapping configs.</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-red-950/40 text-red-400 border border-red-900/60 px-2.5 py-1 rounded-md uppercase">Security Protocol</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Auth, Secrets & Validation</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Platform credentials, encryption, validation parameters, and rotation policies.</p>
                </div>

                <div className="space-y-4 text-xs text-zinc-400 font-semibold leading-relaxed">
                  <div className="p-4 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-2">
                    <h4 className="text-zinc-200 font-bold">Bearer Authentication Scheme:</h4>
                    <p>
                      Connector endpoints verify requests using authorization header matching:
                      <code className="text-zinc-300 font-mono block mt-2 bg-zinc-950 p-2.5 rounded border border-zinc-900">
                        Authorization: Bearer whsec_{connector}_...
                      </code>
                    </p>
                  </div>

                  <div className="p-4 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-2">
                    <h4 className="text-zinc-200 font-bold">Secret Rotation Policies:</h4>
                    <p>
                      Connector keys are saved inside configuration logs (`config/[slug].json`).
                      Gateway in-memory validations query dynamic properties instantly upon modification. No downtime or process restarting is required to cycle security credentials.
                    </p>
                  </div>

                  <div className="p-4 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-2">
                    <h4 className="text-zinc-200 font-bold">Future HMAC Protection:</h4>
                    <p>
                      The platform architecture roadmap includes transitioning from Bearer validations to raw payload hashing via SHA256 HMAC headers to guarantee cryptographic source integrity.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'deployment' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-zinc-805 text-zinc-300 border border-zinc-700 px-2.5 py-1 rounded-md uppercase">System Operations</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Server Deployment Details</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Deploy options, ports, environment controls, and execution scripts.</p>
                </div>

                <div className="space-y-4 text-xs text-zinc-400 font-semibold">
                  <p className="leading-relaxed">
                    The Express application runs on Port 3000 by default (customizable via `.env`). The Admin UI operates on Port 3001.
                  </p>
                  
                  <div className="space-y-3 bg-zinc-900/40 border border-zinc-900 p-5 rounded-xl">
                    <h4 className="text-zinc-200 font-bold mb-2">Required Environment Configurations:</h4>
                    <div className="space-y-2 font-mono text-[11px]">
                      <div className="flex justify-between border-b border-zinc-850 pb-1.5">
                        <span className="text-zinc-500">PORT</span>
                        <span className="text-zinc-300">Express listening port (e.g. 3000)</span>
                      </div>
                      <div className="flex justify-between border-b border-zinc-850 pb-1.5">
                        <span className="text-zinc-500">PIPEDRIVE_API_TOKEN</span>
                        <span className="text-zinc-300">API secret for downstream Adapter</span>
                      </div>
                      <div className="flex justify-between border-b border-zinc-850 pb-1.5">
                        <span className="text-zinc-500">PIPEDRIVE_DOMAIN</span>
                        <span className="text-zinc-300">Corporate client workspace subdomain</span>
                      </div>
                      <div className="flex justify-between border-b border-zinc-850 pb-1.5">
                        <span className="text-zinc-500">MOCK_PIPEDRIVE</span>
                        <span className="text-zinc-350 font-bold">true/false (Local sandbox mode)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">WEBHOOK_SECRET</span>
                        <span className="text-zinc-300">Default fallback bearer key</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'troubleshooting' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-indigo-950/40 text-indigo-400 border border-indigo-900/60 px-2.5 py-1 rounded-md uppercase">Support Wiki</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Troubleshooting & FAQ</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Frequently asked questions, common webhook failures, and debugging keys.</p>
                </div>

                <div className="space-y-4 text-xs font-semibold leading-relaxed">
                  <div className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-xl space-y-1.5">
                    <span className="text-zinc-200 font-extrabold">Q: What causes 401 Unauthorized codes?</span>
                    <p className="text-zinc-400">
                      The Authorization header has not been sent, is missing the <code className="text-zinc-300 bg-zinc-950 px-1 py-0.5 rounded">Bearer</code> prefix, or utilizes a configuration token value that does not match the slug mapping secret inside the registry config directory.
                    </p>
                  </div>
                  <div className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-xl space-y-1.5">
                    <span className="text-zinc-200 font-extrabold">Q: Why are webhooks returning 200 OK but not appearing in Pipedrive?</span>
                    <p className="text-zinc-400">
                      This represents an event validation filter match (e.g. trigger type mismatch). The payload is syntactically correct, but skipped according to mapping logic configurations (e.g. skipping updates that are not flagged as At-Need).
                    </p>
                  </div>
                  <div className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-xl space-y-1.5">
                    <span className="text-zinc-200 font-extrabold">Q: How can we replay failed request entries?</span>
                    <p className="text-zinc-400">
                      Operator logs are saved to <code className="text-zinc-300 bg-zinc-950 px-1 py-0.5 rounded">data/request_history.json</code>. Navigate to the **Replay Center** workspace to inspect details, adjust values, and trigger manual ingestion replays.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'connector-sdk' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-rose-950/40 text-rose-400 border border-rose-900/60 px-2.5 py-1 rounded-md uppercase">DX Scaffolding</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Connector SDK Scaffolding</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Specifications for scaffolding connector files and workspace registration.</p>
                </div>

                <div className="space-y-4 text-xs text-zinc-400 font-semibold">
                  <p className="leading-relaxed">
                    The platform provides conceptual tools for scaffolding codebases for new integrations.
                  </p>
                  
                  <div className="bg-zinc-900/40 border border-zinc-900 p-5 rounded-xl space-y-3">
                    <h4 className="text-zinc-200 font-bold">Scaffolding Command:</h4>
                    <pre className="p-3 bg-zinc-950 rounded border border-zinc-900 font-mono text-[10px] text-zinc-300">
                      npm run create:connector
                    </pre>
                    <p className="text-[11px] text-zinc-500 font-medium">
                      Scaffolder prompts for CRM Slug and credentials, automatically building `index.js`, config folders, mock specs, and registering import files in the main Connector Registry.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'changelog' && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider bg-teal-950/40 text-teal-400 border border-teal-900/60 px-2.5 py-1 rounded-md uppercase">Version History</span>
                  <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Changelog & Updates</h2>
                  <p className="text-xs text-zinc-400 font-semibold mt-1">Platform development sprint details and milestone versions.</p>
                </div>

                <div className="space-y-5 text-xs">
                  <div className="border-l-2 border-emerald-500 pl-4 space-y-1">
                    <span className="text-zinc-200 font-bold block">v2.2.0 (Current Release)</span>
                    <p className="text-zinc-550 font-medium">Overhauled platform documentation, added developer SDK guide, and integrated platform overview telemetry specifications in the Admin dashboard.</p>
                  </div>
                  <div className="border-l-2 border-zinc-800 pl-4 space-y-1">
                    <span className="text-zinc-400 font-bold block">v2.1.0 (July 9, 2026)</span>
                    <p className="text-zinc-550 font-medium">Refactored layout router to workspace-scoped dynamic directories (`/[connector]`) and added TopNav workspace selectors.</p>
                  </div>
                  <div className="border-l-2 border-zinc-800 pl-4 space-y-1">
                    <span className="text-zinc-400 font-bold block">v2.0.0 (July 7, 2026)</span>
                    <p className="text-zinc-550 font-medium">Created core connector registries, mapped standard internal model requirements, and built first-class Gather mock simulator.</p>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Right Column - Code Explorer & Telemetry */}
          <div className="xl:col-span-4 p-8 bg-zinc-950 space-y-6 overflow-y-auto max-h-[calc(100vh-64px)]">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
              <FileCode className="h-4 w-4 text-blue-500" />
              <span>Workspace CLI Example</span>
            </h3>

            <div className="relative">
              <pre className="p-4 bg-zinc-900/80 border border-zinc-800 rounded-xl text-[10px] font-mono text-zinc-300 overflow-x-auto leading-relaxed shadow-lg max-h-96">
                {curlExample}
              </pre>
              <button 
                onClick={() => copyToClipboard(curlExample, 'curl')}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-zinc-300 transition"
              >
                {copiedText === 'curl' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="p-4.5 bg-zinc-900/30 border border-zinc-900 rounded-xl space-y-3">
              <span className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider block">Workspace Information</span>
              <div className="space-y-2 text-xs font-semibold text-zinc-400">
                <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                  <span>Slug Code</span>
                  <span className="font-mono text-zinc-200">{connector}</span>
                </div>
                <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                  <span>Display Name</span>
                  <span className="text-zinc-200">{displayName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Port Target</span>
                  <span className="font-mono text-zinc-200">{port}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-xl space-y-3">
              <span className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider block">Ingestion Engine Health</span>
              <div className="flex items-center gap-3">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-semibold text-zinc-300">Gateway engine is actively monitoring POST targets</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}