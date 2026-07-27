'use client';

import React, { useState, useEffect } from 'react';
import { 
  Cable, 
  CheckCircle, 
  AlertTriangle,
  Play, 
  ArrowRight, 
  ArrowLeft, 
  Save, 
  RefreshCw, 
  ShieldCheck, 
  Sliders, 
  Activity, 
  Globe 
} from 'lucide-react';
export default function ConnectorWizardPage({ params }: { params: { connector: string } }) {
  const [stats, setStats] = useState<any | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Wizard parameters states
  const [webhookSecret, setWebhookSecret] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [triggerType, setTriggerType] = useState('At Need');
  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [duplicateStrategy, setDuplicateStrategy] = useState('');

  // Field mappings states (flat for inputs, maps to config.fieldMapping)
  const [caseIdPath, setCaseIdPath] = useState('id');
  const [firstNamePath, setFirstNamePath] = useState('deceased.firstName');
  const [lastNamePath, setLastNamePath] = useState('deceased.lastName');
  const [emailPath, setEmailPath] = useState('deceased.email');
  const [phonePath, setPhonePath] = useState('deceased.phone');
  const [funeralHomePath, setFuneralHomePath] = useState('location.name');

  // Test simulation states
  const [testing, setTesting] = useState(false);
  const [testResponse, setTestResponse] = useState<any | null>(null);

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = async () => {
    try {
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) setStats(await statsRes.json());
      
      const configRes = await fetch('/api/config');
      if (configRes.ok) {
        const data = await configRes.json();
        setConfig(data);
        
        // Map states
        setWebhookSecret(data.gather?.secret || 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK');
        setEnabled(data.gather?.enabled ?? true);
        setTriggerType(data.gather?.triggerType || 'At Need');
        setPipelineId(data.gather?.pipeline_id ? String(data.gather.pipeline_id) : '');
        setStageId(data.gather?.stage_id ? String(data.gather.stage_id) : '');
        setOwnerId(data.gather?.owner_id ? String(data.gather.owner_id) : '');
        setDuplicateStrategy((data.gather?.duplicateStrategy || ['email']).join(', '));

        const fm = data.gather?.fieldMapping || {};
        setCaseIdPath(fm.caseId || 'id');
        setFirstNamePath(fm.firstName || 'deceased.firstName');
        setLastNamePath(fm.lastName || 'deceased.lastName');
        setEmailPath(fm.email || 'deceased.email');
        setPhonePath(fm.phone || 'deceased.phone');
        setFuneralHomePath(fm.funeralHome || 'location.name');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const updatedConfig = {
        gather: {
          enabled,
          secret: webhookSecret,
          triggerType,
          pipeline_id: pipelineId === '' ? null : Number(pipelineId),
          stage_id: stageId === '' ? null : Number(stageId),
          owner_id: ownerId === '' ? null : Number(ownerId),
          duplicateStrategy: duplicateStrategy.split(',').map(s => s.trim()).filter(Boolean),
          fieldMapping: {
            caseId: caseIdPath,
            firstName: firstNamePath,
            lastName: lastNamePath,
            email: emailPath,
            phone: phonePath,
            funeralHome: funeralHomePath
          }
        }
      };

      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedConfig)
      });

      if (res.ok) {
        triggerToast('Gather parameters hot-saved successfully', 'success');
        fetchData();
      } else {
        triggerToast('Failed to save wizard configurations', 'error');
      }
    } catch (e: any) {
      triggerToast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerTest = async () => {
    setTesting(true);
    setTestResponse(null);
    try {
      const res = await fetch('/api/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crm: 'gather',
          type: 'valid'
        })
      });
      const data = await res.json();
      setTestResponse(data);
      if (data.success) {
        triggerToast('Pipeline test verification successful!', 'success');
      } else {
        triggerToast('Pipeline test failed. See step details.', 'error');
      }
    } catch (e: any) {
      triggerToast(e.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  const steps = [
    { number: 1, label: 'Overview' },
    { number: 2, label: 'Authentication' },
    { number: 3, label: 'Webhook URL' },
    { number: 4, label: 'Field Mapping' },
    { number: 5, label: 'Run Test' },
    { number: 6, label: 'Onboarding Complete' }
  ];

  return (
    <div className="w-full h-full flex flex-col flex-1">
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-8 overflow-y-auto max-h-[calc(100vh-64px)] max-w-4xl space-y-8">
          <div>
            <span className="text-[10px] font-extrabold tracking-wider bg-blue-950/40 text-blue-400 border border-blue-900/60 px-2 py-1 rounded-md uppercase">Onboarding Assistant</span>
            <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Gather CRM Integration Wizard</h2>
            <p className="text-xs text-zinc-500 font-semibold mt-1">Guided step-by-step setup to establish production sync pipeline for Gather cases.</p>
          </div>

          {/* Stepper Progress Bar */}
          <div className="flex items-center justify-between border border-zinc-900 bg-zinc-900/20 p-5 rounded-xl">
            {steps.map((s, idx) => (
              <React.Fragment key={s.number}>
                <div className="flex items-center gap-2">
                  <div className={`h-6 w-6 rounded-full flex items-center justify-center font-mono font-bold text-xs ${
                    currentStep === s.number ? 'bg-blue-600 text-white' :
                    currentStep > s.number ? 'bg-emerald-950 border border-emerald-900 text-emerald-400' :
                    'bg-zinc-900 border border-zinc-800 text-zinc-500'
                  }`}>
                    {s.number}
                  </div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${
                    currentStep === s.number ? 'text-zinc-200' :
                    currentStep > s.number ? 'text-zinc-400' :
                    'text-zinc-650'
                  }`}>
                    {s.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-3 ${currentStep > s.number ? 'bg-emerald-950' : 'bg-zinc-900'}`} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Step Panels */}
          {loading ? (
            <div className="py-24 flex flex-col items-center gap-3 text-xs text-zinc-500 font-semibold uppercase tracking-wider">
              <RefreshCw className="h-6 w-6 text-blue-500 animate-spin" />
              Initializing wizard states...
            </div>
          ) : (
            <div className="p-8 bg-zinc-900/30 border border-zinc-900 rounded-xl space-y-6">
              {/* Step 1: Overview */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-zinc-200">Step 1 — Integration Overview</h3>
                  <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
                    This wizard will configure the FCA Integration Gateway to receive cases directly from Gather.
                    Gather sends automated case creation payloads via HTTP webhooks, which FCA maps and synchronizes into your Pipedrive pipeline.
                  </p>
                  <div className="p-4 bg-zinc-950 border border-zinc-900 rounded-lg flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-emerald-500" />
                    <span className="text-xs font-semibold text-zinc-300">Ready to configure production channels.</span>
                  </div>
                </div>
              )}

              {/* Step 2: Authentication */}
              {currentStep === 2 && (
                <div className="space-y-5">
                  <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                    <ShieldCheck className="h-4.5 w-4.5 text-amber-500" />
                    Step 2 — Webhook Authentication
                  </h3>
                  <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
                    Establish a custom authorization secret for Gather endpoints. This overrides the default global token keys and ensures secure webhook handshakes.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Gather Webhook Secret Token</label>
                      <input
                        type="text"
                        value={webhookSecret}
                        onChange={(e) => setWebhookSecret(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Trigger Event Filtering</label>
                      <select
                        value={triggerType}
                        onChange={(e) => setTriggerType(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none"
                      >
                        <option value="At Need">At Need (Standard case creation)</option>
                        <option value="Arrangement Conference">Arrangement Conference</option>
                        <option value="Case Updated">Case Updated</option>
                        <option value="Weekly Batch">Weekly Batch</option>
                        <option value="Custom">Custom (Processes all events)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Webhook URL & Pipedrive Targets */}
              {currentStep === 3 && (
                <div className="space-y-5">
                  <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                    <Globe className="h-4.5 w-4.5 text-blue-500" />
                    Step 3 — Endpoint & Targets
                  </h3>
                  <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
                    Point Gather's outbound webhooks to the URL below. You can also specify Pipedrive overrides for Gather cases.
                  </p>

                  <div className="p-3 bg-zinc-950 border border-zinc-900 rounded-lg font-mono text-[11px] text-zinc-300 text-center select-all truncate">
                    http://localhost:{port}/api/gather/new-case
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Pipeline ID Override</label>
                      <input
                        type="text"
                        placeholder="Inherits global if empty"
                        value={pipelineId}
                        onChange={(e) => setPipelineId(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-350 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Stage ID Override</label>
                      <input
                        type="text"
                        placeholder="Inherits global if empty"
                        value={stageId}
                        onChange={(e) => setStageId(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-350 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Field Mapping */}
              {currentStep === 4 && (
                <div className="space-y-5">
                  <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                    <Sliders className="h-4.5 w-4.5 text-purple-500" />
                    Step 4 — Gather Field Mapping paths
                  </h3>
                  <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
                    Set up mapping paths for Gather's JSON payload using dot notation. The gateway maps these to standard internal model variables.
                  </p>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 block mb-1">Case ID Path</label>
                      <input
                        type="text"
                        value={caseIdPath}
                        onChange={(e) => setCaseIdPath(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 block mb-1">First Name Path</label>
                      <input
                        type="text"
                        value={firstNamePath}
                        onChange={(e) => setFirstNamePath(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 block mb-1">Last Name Path</label>
                      <input
                        type="text"
                        value={lastNamePath}
                        onChange={(e) => setLastNamePath(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 block mb-1">Email Address Path</label>
                      <input
                        type="text"
                        value={emailPath}
                        onChange={(e) => setEmailPath(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 5: Run Test */}
              {currentStep === 5 && (
                <div className="space-y-6">
                  <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                    <Activity className="h-4.5 w-4.5 text-blue-400" />
                    Step 5 — Run Verification Simulation
                  </h3>
                  <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
                    Test the complete Gather integration loop. This generates a mock Gather payload, authenticates using the custom secret, normalizes paths, resolves duplicate metrics, and syncs a test deal in Pipedrive.
                  </p>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleTriggerTest}
                      disabled={testing}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-extrabold flex items-center gap-2 shadow transition disabled:opacity-40"
                    >
                      {testing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      Dispatch Test Webhook
                    </button>
                  </div>

                  {testResponse && (
                    <div className={`p-4 rounded-xl border text-xs font-semibold space-y-2 ${
                      testResponse.success 
                        ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/40' 
                        : 'bg-rose-950/20 text-rose-400 border-rose-900/40'
                    }`}>
                      <div className="flex items-center gap-2">
                        {testResponse.success ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                        <span>Status: {testResponse.status} {testResponse.statusText} — Response: {testResponse.success ? 'SYNC COMPLETE' : 'SYNC FAILED'}</span>
                      </div>
                      <pre className="p-3 bg-zinc-950/60 border border-zinc-900 rounded-lg text-[9px] font-mono text-zinc-400 overflow-x-auto">
                        {JSON.stringify(testResponse.response, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Step 6: Integration Complete */}
              {currentStep === 6 && (
                <div className="text-center py-6 space-y-4">
                  <div className="h-12 w-12 rounded-full bg-emerald-950 border border-emerald-900 text-emerald-400 flex items-center justify-center mx-auto text-xl font-bold animate-bounce">
                    ✓
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-200">Onboarding Wizard Complete</h3>
                    <p className="text-xs text-zinc-500 font-semibold mt-1">
                      Gather CRM has been successfully configured as the primary connector mapping target.
                    </p>
                  </div>
                </div>
              )}

              {/* Wizard Footer Control Buttons */}
              <div className="border-t border-zinc-900 pt-6 flex items-center justify-between">
                <button
                  onClick={() => currentStep > 1 && setCurrentStep(currentStep - 1)}
                  disabled={currentStep === 1}
                  className="flex items-center gap-1.5 px-4 py-2 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 text-zinc-405 hover:text-zinc-200 text-xs font-bold rounded-lg transition disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="flex items-center gap-3">
                  {currentStep > 1 && currentStep < 5 && (
                    <button
                      onClick={handleSaveConfig}
                      disabled={saving}
                      className="flex items-center gap-1.5 px-4 py-2 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 text-xs font-bold rounded-lg transition disabled:opacity-40"
                    >
                      <Save className="h-4 w-4" />
                      Save Progress
                    </button>
                  )}

                  {currentStep < 6 ? (
                    <button
                      onClick={() => setCurrentStep(currentStep + 1)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-lg shadow glow-blue transition"
                    >
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        triggerToast(`${params.connector} Integration marked active`, 'success');
                        window.location.href = `/${params.connector}`;
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-lg shadow glow-emerald transition"
                    >
                      Go to Workspace Dashboard
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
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
    </div>
  );
}
