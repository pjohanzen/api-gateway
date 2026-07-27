'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle,
  FileCode, 
  Terminal, 
  Sliders, 
  Layers 
} from 'lucide-react';

export default function GatherSimulatorPage({ params }: { params: { connector: string } }) {
  const [stats, setStats] = useState<any | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Simulator states
  const [scenario, setScenario] = useState('at_need');
  const [payloadJson, setPayloadJson] = useState('{}');
  const [simResult, setSimResult] = useState<any | null>(null);
  const [authOverride, setAuthOverride] = useState<'valid' | 'invalid'>('valid');

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchStats = async () => {
    try {
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) setStats(await statsRes.json());
      const configRes = await fetch('/api/config');
      if (configRes.ok) setConfig(await configRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Pre-configured Scenarios payloads
  const scenarios: Record<string, any> = {
    at_need: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "George",
        lastName: `Davis-${Math.floor(Math.random() * 100)}`,
        email: `george.davis.${Math.floor(Math.random() * 1000)}@example.com`,
        phone: "512-555-0199"
      },
      location: {
        name: "Grace Gardens", // Exists in mock organization checks
        address: "456 Oak Ave",
        city: "Austin",
        state: "TX",
        zip: "78704"
      },
      service: {
        date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        director: "Sarah Connor"
      },
      status: "Arranging",
      triggerType: "At Need"
    },
    arrangement_conference: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "Martha",
        lastName: "Stewart",
        email: `martha.s.${Math.floor(Math.random() * 1000)}@example.com`,
        phone: "512-555-0211"
      },
      location: {
        name: "Grace Gardens",
        address: "123 Main St",
        city: "Austin",
        state: "TX",
        zip: "78701"
      },
      service: {
        date: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        director: "Jane Smith"
      },
      status: "Conference Scheduling",
      triggerType: "Arrangement Conference"
    },
    case_update: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "Robert",
        lastName: "Downey",
        email: "robert.d@example.com",
        phone: "512-555-0255"
      },
      location: {
        name: "Grace Gardens",
        address: "789 Pine Rd",
        city: "Austin",
        state: "TX",
        zip: "78703"
      },
      service: {
        date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        director: "Michael Scott"
      },
      status: "Pre-Planning Update",
      triggerType: "Case Updated"
    },
    duplicate_case: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com", // Duplicate contact email
        phone: "123-456-7890"
      },
      location: {
        name: "Grace Gardens",
        address: "123 Main St",
        city: "Austin",
        state: "TX",
        zip: "78701"
      },
      service: {
        date: "2026-08-15",
        director: "Jane Smith"
      },
      status: "Duplicate Sync Attempt",
      triggerType: "At Need"
    },
    missing_required: {
      id: "GATH-FAIL-100",
      deceased: {
        firstName: "Incomplete"
        // missing required fields: lastName, email, phone
      },
      triggerType: "At Need"
    },
    invalid_auth: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "Locked",
        lastName: "User",
        email: "locked@example.com",
        phone: "512-555-0300"
      },
      triggerType: "At Need"
    },
    org_exists: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "Thomas",
        lastName: "Jefferson",
        email: "tj@example.com",
        phone: "512-555-0444"
      },
      location: {
        name: "Grace Gardens", // Exists in Pipedrive Org index
        address: "789 Garden Way"
      },
      triggerType: "At Need"
    },
    org_does_not_exist: {
      id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
      deceased: {
        firstName: "Alexander",
        lastName: "Hamilton",
        email: "hamilton@example.com",
        phone: "512-555-0555"
      },
      location: {
        name: "Hamilton Memorial Gardens", // New organization creation trigger
        address: "1776 Revolution Ave",
        city: "New York",
        state: "NY",
        zip: "10001"
      },
      triggerType: "At Need"
    }
  };

  // Load selected scenario payload
  useEffect(() => {
    const sc = scenarios[scenario];
    if (sc) {
      setPayloadJson(JSON.stringify(sc, null, 2));
      if (scenario === 'invalid_auth') {
        setAuthOverride('invalid');
      } else {
        setAuthOverride('valid');
      }
    }
  }, [scenario]);

  const handleSendWebhook = async () => {
    setSending(true);
    setSimResult(null);
    triggerToast('Dispatching Gather webhook payload...', 'success');

    try {
      let parsedPayload = {};
      try {
        parsedPayload = JSON.parse(payloadJson);
      } catch (e) {
        triggerToast('Invalid JSON syntax in payload editor', 'error');
        setSending(false);
        return;
      }

      const res = await fetch('/api/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crm: 'gather',
          type: authOverride === 'invalid' ? 'invalid_auth' : 'custom',
          payload: parsedPayload
        })
      });

      const data = await res.json();
      setSimResult(data);
      if (data.success) {
        triggerToast('Gather webhook processed successfully', 'success');
      } else {
        triggerToast(`Gateway engine rejected payload: ${data.response?.message || 'Sync Error'}`, 'error');
      }
    } catch (e: any) {
      setSimResult({ success: false, error: e.message });
      triggerToast(e.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <React.Fragment>
      <div className="flex-1 flex flex-col min-w-0">

        <main className="flex-1 p-8 overflow-y-auto max-h-[calc(100vh-64px)] space-y-6">
          <div>
            <span className="text-[10px] font-extrabold tracking-wider bg-purple-950/40 text-purple-400 border border-purple-900/60 px-2 py-1 rounded-md uppercase">Integration Tools</span>
            <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Gather Payload Simulator</h2>
            <p className="text-xs text-zinc-500 font-semibold mt-1">Simulate webhook events from Gather. Inspect mapping schemas, database resolutions, and response logs.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column - JSON Editor & Scenario Selector */}
            <div className="lg:col-span-7 bg-zinc-900/30 border border-zinc-900 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Configure Scenario</span>
                <select
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value)}
                  className="bg-zinc-950 border border-zinc-900 rounded-lg py-1.5 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
                >
                  <option value="at_need">New At-Need Case</option>
                  <option value="arrangement_conference">Arrangement Conference</option>
                  <option value="case_update">Case Update</option>
                  <option value="duplicate_case">Duplicate Case Strategy</option>
                  <option value="missing_required">Missing Required Fields</option>
                  <option value="invalid_auth">Invalid Authentication (401)</option>
                  <option value="org_exists">Organization Exists (Resolution)</option>
                  <option value="org_does_not_exist">Organization Does Not Exist (Creation)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-500 uppercase block">Webhook Bearer Key</label>
                <div className="flex gap-4 text-xs font-semibold">
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input 
                      type="radio" 
                      name="auth" 
                      checked={authOverride === 'valid'} 
                      onChange={() => setAuthOverride('valid')}
                      className="accent-blue-500"
                    />
                    Valid Token Bearer
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input 
                      type="radio" 
                      name="auth" 
                      checked={authOverride === 'invalid'} 
                      onChange={() => setAuthOverride('invalid')}
                      className="accent-blue-500"
                    />
                    Bad Authorization Header
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold text-zinc-500 uppercase block">Gather JSON Payload Body</span>
                <textarea
                  value={payloadJson}
                  onChange={(e) => setPayloadJson(e.target.value)}
                  className="w-full h-96 bg-zinc-950 border border-zinc-900 rounded-xl p-4 font-mono text-[10px] text-zinc-300 focus:outline-none focus:border-zinc-800 leading-relaxed resize-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleSendWebhook}
                  disabled={sending}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-extrabold flex items-center gap-2 shadow glow-blue transition disabled:opacity-40"
                >
                  {sending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Dispatch Gather Webhook
                </button>
              </div>
            </div>

            {/* Right Column - Response & Logs inspector */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Response Stats Card */}
              <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-6 space-y-4">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-blue-500" />
                  Response Telemetry
                </h3>

                {simResult ? (
                  <div className="space-y-4 text-xs font-semibold">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
                        <span className="text-[10px] text-zinc-500 block mb-1">Status Code</span>
                        <span className={`text-sm font-bold font-mono ${simResult.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {simResult.status} {simResult.statusText}
                        </span>
                      </div>
                      <div className="p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
                        <span className="text-[10px] text-zinc-500 block mb-1">Execution Time</span>
                        <span className="text-sm font-bold text-zinc-300 font-mono">{simResult.durationMs}ms</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] text-zinc-500 uppercase tracking-widest block font-bold">Raw Response payload</span>
                      <pre className="p-4 bg-zinc-950/60 border border-zinc-900 rounded-lg text-[9px] font-mono text-zinc-350 overflow-x-auto max-h-48 leading-relaxed shadow-inner">
                        {JSON.stringify(simResult.response, null, 2)}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="py-24 text-center text-xs text-zinc-600 font-medium">
                    Trigger the webhook simulator to receive response logs.
                  </div>
                )}
              </div>

              {/* Mapper Specs helper */}
              <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-6 space-y-4">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-purple-400" />
                  Active Field Mappings
                </h3>
                <div className="space-y-2.5 text-[11px] font-semibold">
                  <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                    <span className="text-zinc-500">caseId ➔</span>
                    <span className="text-zinc-300 font-mono">id</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                    <span className="text-zinc-500">firstName ➔</span>
                    <span className="text-zinc-300 font-mono">deceased.firstName</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                    <span className="text-zinc-500">lastName ➔</span>
                    <span className="text-zinc-300 font-mono">deceased.lastName</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                    <span className="text-zinc-500">email ➔</span>
                    <span className="text-zinc-300 font-mono">deceased.email</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                    <span className="text-zinc-500">phone ➔</span>
                    <span className="text-zinc-300 font-mono">deceased.phone</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-900 pb-1.5">
                    <span className="text-zinc-500">funeralHome ➔</span>
                    <span className="text-zinc-300 font-mono">location.name</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Global Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-3 shadow-2xl ${
          toast.type === 'success' 
            ? 'bg-emerald-950/90 text-emerald-400 border-emerald-900 glow-emerald' 
            : 'bg-rose-950/90 text-rose-400 border-rose-900 glow-rose'
        }`}>
          {toast.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {toast.message}
        </div>
      )}
    
    </React.Fragment>
  );
}