import React, { useState } from 'react';
import { 
  Play, 
  Terminal, 
  Clipboard, 
  Check, 
  Key, 
  Info,
  Layers,
  ArrowRight,
  RefreshCw
} from 'lucide-react';

interface ApiExplorerPageProps {
  secret: string;
  port: number;
}

export default function ApiExplorerPage({ secret, port }: ApiExplorerPageProps) {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  
  // Tester States
  const [testerCrm, setTesterCrm] = useState('generic');
  const [testerType, setTesterType] = useState('valid');
  const [testResult, setTestResult] = useState<any | null>(null);
  const [testing, setTesting] = useState(false);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const getBaseUrl = () => `http://localhost:${port}`;

  const getCurlSnippet = () => {
    const endpoint = testerCrm === 'generic' ? '/api/new-case' : `/api/${testerCrm}/new-case`;
    const payload = testerType === 'valid' ? {
      caseId: "CASE-10001",
      firstName: "John",
      lastName: "Smith",
      email: "john.smith@example.com",
      phone: "+1-555-123-4567",
      funeralHome: "Smith Funeral Home",
      director: "Jane Doe",
      serviceDate: "2026-08-10",
      caseStatus: "New Case"
    } : {
      caseId: "CASE-10001",
      firstName: "John"
    };

    return `curl -X POST ${getBaseUrl()}${endpoint} \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer ${secret}" \\\n  -d '${JSON.stringify(payload, null, 2)}'`;
  };

  const handleRunTester = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: testerType, crm: testerCrm })
      });
      if (res.ok) {
        const data = await res.json();
        setTestResult(data);
      } else {
        setTestResult({ error: `Server returned HTTP ${res.status}` });
      }
    } catch (err: any) {
      setTestResult({ error: err.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950 flex">
      {/* Left Column: API Documentation (Stripe Style) */}
      <div className="w-1/2 p-8 space-y-8 border-r border-zinc-800">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">Stripe-style API Explorer</h2>
          <p className="text-xs text-zinc-500 font-semibold mt-1">Integrate external CRM webhooks directly into the FCA Integration Gateway.</p>
        </div>

        {/* Authentication Section */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <Key className="h-4 w-4 text-zinc-500" />
            Authentication
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
            All gateway webhook requests require Bearer token validation inside the <code className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-1 py-0.5 rounded-md text-[10px] font-mono">Authorization</code> header:
          </p>
          <div className="p-4 bg-zinc-900/60 border border-zinc-900 rounded-xl flex items-center justify-between text-xs">
            <span className="font-mono text-zinc-400">Authorization: Bearer <span className="text-zinc-500">{secret}</span></span>
            <button 
              onClick={() => copyToClipboard(`Authorization: Bearer ${secret}`, 'auth')}
              className="text-zinc-500 hover:text-zinc-300 transition"
            >
              {copiedText === 'auth' ? <Check className="h-4 w-4 text-emerald-400" /> : <Clipboard className="h-4 w-4" />}
            </button>
          </div>
        </section>

        {/* Endpoints Documentation */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Layers className="h-4 w-4 text-zinc-500" />
              Webhook Endpoints
            </h3>
            <span className="text-[10px] text-zinc-500 font-semibold italic px-2 py-1 bg-zinc-900 rounded-md">No connector mappings loaded.</span>
          </div>

          <div className="space-y-4">
            {/* Kindred Route */}
            <div className="space-y-2 border border-zinc-900 bg-zinc-900/20 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <span className="text-[9px] font-extrabold bg-blue-950/40 text-blue-400 border border-blue-900/60 px-2 py-0.5 rounded-md">POST</span>
                <span className="text-xs font-mono font-bold text-zinc-200">/api/kindred/new-case</span>
              </div>
              <p className="text-[11px] text-zinc-500 font-semibold leading-relaxed">
                Processes Kindred CRM webhook payloads. Maps fields using dynamically defined paths from <code className="font-mono text-[10px]">kindred.json</code>.
              </p>
            </div>

            {/* Legacy/Generic Route */}
            <div className="space-y-2 border border-zinc-900 bg-zinc-900/20 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <span className="text-[9px] font-extrabold bg-blue-950/40 text-blue-400 border border-blue-900/60 px-2 py-0.5 rounded-md">POST</span>
                <span className="text-xs font-mono font-bold text-zinc-200">/api/new-case</span>
              </div>
              <p className="text-[11px] text-zinc-500 font-semibold leading-relaxed">
                Legacy endpoint (Version 1.0) and versioned route (<code className="font-mono text-[10px]">/api/v1/new-case</code>) for generic JSON payloads.
              </p>
            </div>
          </div>
        </section>

        {/* Request Schema Specs */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Required Schema Parameters</h3>
          <ul className="space-y-2 text-xs font-medium text-zinc-400">
            <li className="flex items-center gap-2"><ArrowRight className="h-3 w-3 text-zinc-600" /> <span className="font-mono text-zinc-200">caseId</span> (String) — Unique external CRM file ID</li>
            <li className="flex items-center gap-2"><ArrowRight className="h-3 w-3 text-zinc-600" /> <span className="font-mono text-zinc-200">firstName</span> (String) — Client First Name</li>
            <li className="flex items-center gap-2"><ArrowRight className="h-3 w-3 text-zinc-600" /> <span className="font-mono text-zinc-200">lastName</span> (String) — Client Last Name</li>
            <li className="flex items-center gap-2"><ArrowRight className="h-3 w-3 text-zinc-600" /> <span className="font-mono text-zinc-200">email</span> (String) — Email used for duplicate search checks</li>
            <li className="flex items-center gap-2"><ArrowRight className="h-3 w-3 text-zinc-600" /> <span className="font-mono text-zinc-200">phone</span> (String) — Primary contact phone number</li>
          </ul>
        </section>
      </div>

      {/* Right Column: Code Snippets & Live Webhook Tester */}
      <div className="w-1/2 bg-zinc-950 flex flex-col h-full sticky top-0 overflow-y-auto p-8 space-y-8">
        {/* cURL Snippet Panel */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">cURL Webhook Request</span>
            <button 
              onClick={() => copyToClipboard(getCurlSnippet(), 'curl')}
              className="text-zinc-500 hover:text-zinc-300 text-xs font-semibold flex items-center gap-1"
            >
              {copiedText === 'curl' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Clipboard className="h-3.5 w-3.5" />}
              {copiedText === 'curl' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] font-mono text-zinc-300 overflow-x-auto">
            {getCurlSnippet()}
          </pre>
        </div>

        {/* Live API Console Tester */}
        <div className="border border-zinc-800 bg-zinc-900/20 rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Terminal className="h-4.5 w-4.5 text-blue-500" />
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Live API Request Console</h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Select Connector</label>
              <select
                value={testerCrm}
                onChange={(e) => setTesterCrm(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
              >
                <option value="generic">Generic/Legacy (/api/new-case)</option>
                <option value="kindred">Kindred (/api/kindred/new-case)</option>
                <option value="gather">Gather (/api/gather/new-case)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Payload Type</label>
              <div className="flex bg-zinc-950 p-1 rounded-lg border border-zinc-900">
                <button
                  type="button"
                  onClick={() => setTesterType('valid')}
                  className={`flex-1 text-[10px] font-bold py-1.5 rounded-md transition ${
                    testerType === 'valid' ? 'bg-zinc-900 text-zinc-200' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Valid Case
                </button>
                <button
                  type="button"
                  onClick={() => setTesterType('missing')}
                  className={`flex-1 text-[10px] font-bold py-1.5 rounded-md transition ${
                    testerType === 'missing' ? 'bg-zinc-900 text-zinc-200' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Missing Fields
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={handleRunTester}
            disabled={testing}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800/40 text-white text-xs font-extrabold rounded-lg shadow glow-blue transition"
          >
            {testing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Execute Test Request
          </button>

          {/* Test console response */}
          {testResult && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Response Sandbox</span>
              <pre className="p-4 bg-zinc-950 border border-zinc-900 rounded-xl text-[10px] font-mono text-zinc-300 overflow-x-auto max-h-48">
                {JSON.stringify(testResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
