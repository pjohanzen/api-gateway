import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  RefreshCw, 
  Save, 
  RotateCcw, 
  ToggleLeft, 
  ToggleRight,
  Eye,
  EyeOff,
  Cable
} from 'lucide-react';

interface ConfigurationPageProps {
  onNotify: (msg: string, type: 'success' | 'error') => void;
  onRefreshStats: () => void;
}

export default function ConfigurationPage({ onNotify, onRefreshStats }: ConfigurationPageProps) {
  const [config, setConfig] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showGatherSecret, setShowGatherSecret] = useState(false);
  const [showToken, setShowToken] = useState(false);

  // Editable Form states (Global)
  const [port, setPort] = useState('3000');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [mockPipedrive, setMockPipedrive] = useState('false');
  const [pipedriveDomain, setPipedriveDomain] = useState('');
  const [pipedriveApiToken, setPipedriveApiToken] = useState('');
  
  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [duplicateStrategy, setDuplicateStrategy] = useState('');

  // Gather Config states
  const [gatherEnabled, setGatherEnabled] = useState(true);
  const [gatherSecret, setGatherSecret] = useState('');
  const [gatherPipelineId, setGatherPipelineId] = useState('');
  const [gatherStageId, setGatherStageId] = useState('');
  const [gatherOwnerId, setGatherOwnerId] = useState('');
  const [gatherDuplicateStrategy, setGatherDuplicateStrategy] = useState('');
  const [gatherTriggerType, setGatherTriggerType] = useState('At Need');

  // Placeholder CRM states
  const [kindredEnabled, setKindredEnabled] = useState(false);
  const [passareEnabled, setPassareEnabled] = useState(false);
  const [srsEnabled, setSrsEnabled] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
        
        // Map global states
        setPort(data.env.PORT || '3000');
        setWebhookSecret(data.env.WEBHOOK_SECRET || '');
        setMockPipedrive(data.env.MOCK_PIPEDRIVE || 'false');
        setPipedriveDomain(data.env.PIPEDRIVE_DOMAIN || '');
        setPipedriveApiToken(data.env.PIPEDRIVE_API_TOKEN || '');
        
        setPipelineId(data.pipedrive.pipeline_id ? String(data.pipedrive.pipeline_id) : '');
        setStageId(data.pipedrive.stage_id ? String(data.pipedrive.stage_id) : '');
        setOwnerId(data.pipedrive.owner_id ? String(data.pipedrive.owner_id) : '');
        setDuplicateStrategy((data.pipedrive.duplicateStrategy || []).join(', '));

        // Map Gather states
        setGatherEnabled(data.gather?.enabled ?? true);
        setGatherSecret(data.gather?.secret || '');
        setGatherPipelineId(data.gather?.pipeline_id ? String(data.gather.pipeline_id) : '');
        setGatherStageId(data.gather?.stage_id ? String(data.gather.stage_id) : '');
        setGatherOwnerId(data.gather?.owner_id ? String(data.gather.owner_id) : '');
        setGatherDuplicateStrategy((data.gather?.duplicateStrategy || []).join(', '));
        setGatherTriggerType(data.gather?.triggerType || 'At Need');

        // Other CRM states
        setKindredEnabled(data.kindred?.enabled ?? false);
        setPassareEnabled(data.passare?.enabled ?? false);
        setSrsEnabled(data.srs?.enabled ?? false);
      }
    } catch (err) {
      console.error('Failed to load configurations:', err);
      onNotify('Failed to read config files from filesystem', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleReset = () => {
    fetchConfig();
    onNotify('Settings form values reset to last saved state', 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        app: {
          defaultPort: Number(port) || 3000
        },
        pipedrive: {
          pipeline_id: pipelineId === '' ? null : Number(pipelineId),
          stage_id: stageId === '' ? null : Number(stageId),
          owner_id: ownerId === '' ? null : Number(ownerId),
          duplicateStrategy: duplicateStrategy.split(',').map(s => s.trim()).filter(Boolean)
        },
        gather: {
          ...config.gather,
          enabled: gatherEnabled,
          secret: gatherSecret,
          pipeline_id: gatherPipelineId === '' ? null : Number(gatherPipelineId),
          stage_id: gatherStageId === '' ? null : Number(gatherStageId),
          owner_id: gatherOwnerId === '' ? null : Number(gatherOwnerId),
          duplicateStrategy: gatherDuplicateStrategy.split(',').map(s => s.trim()).filter(Boolean),
          triggerType: gatherTriggerType
        },
        kindred: {
          ...config.kindred,
          enabled: kindredEnabled
        },
        passare: {
          ...config.passare,
          enabled: passareEnabled
        },
        srs: {
          ...config.srs,
          enabled: srsEnabled
        },
        env: {
          PORT: port,
          WEBHOOK_SECRET: webhookSecret,
          MOCK_PIPEDRIVE: mockPipedrive,
          PIPEDRIVE_DOMAIN: pipedriveDomain,
          PIPEDRIVE_API_TOKEN: pipedriveApiToken
        }
      };

      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        onNotify('Configurations saved and hot-reloaded successfully', 'success');
        onRefreshStats();
        fetchConfig();
      } else {
        const errorData = await res.json();
        onNotify(errorData.error || 'Failed to save config options', 'error');
      }
    } catch (err: any) {
      onNotify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
          <span className="text-xs text-zinc-500 font-semibold tracking-wider uppercase">Loading Configurations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)] bg-zinc-950">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight">System & Connector Configuration</h2>
        <p className="text-xs text-zinc-500 font-semibold mt-1">Configure global connection values and specific Gather Production settings.</p>
        <div className="mt-4 p-3 border border-zinc-800 bg-zinc-900/40 rounded-lg text-xs text-zinc-400 font-medium">
          <span className="font-bold text-zinc-300">Using default connector configuration.</span> Any unsaved overrides will be lost on container restart.
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 max-w-4xl pb-12">
        {/* Environment Settings Card */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <span>Environment Variables</span>
          </h3>
          
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Server Port</label>
              <input
                type="text"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Mock Pipedrive Calls</label>
              <select
                value={mockPipedrive}
                onChange={(e) => setMockPipedrive(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none focus:border-zinc-800 transition"
              >
                <option value="true">True (Mock connection responses)</option>
                <option value="false">False (Live sync to Pipedrive)</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Global Webhook Secret Key</label>
              <div className="relative">
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 pl-3 pr-10 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute inset-y-0 right-3 flex items-center text-zinc-500 hover:text-zinc-300"
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Pipedrive Parameters Card */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Global Pipedrive Mappings</h3>
          
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Pipedrive Company Domain</label>
              <div className="flex bg-zinc-950 border border-zinc-900 rounded-lg focus-within:border-zinc-800 transition">
                <input
                  type="text"
                  value={pipedriveDomain}
                  onChange={(e) => setPipedriveDomain(e.target.value)}
                  className="bg-transparent flex-1 py-2 px-3 text-xs text-zinc-300 focus:outline-none"
                  placeholder="acme"
                />
                <span className="text-[11px] text-zinc-500 font-semibold flex items-center pr-3 border-l border-zinc-900 pl-3">.pipedrive.com</span>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Pipedrive API Token</label>
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={pipedriveApiToken}
                  onChange={(e) => setPipedriveApiToken(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 pl-3 pr-10 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute inset-y-0 right-3 flex items-center text-zinc-500 hover:text-zinc-300"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Pipeline ID (Target)</label>
              <input
                type="text"
                placeholder="Pipeline ID (e.g. 1)"
                value={pipelineId}
                onChange={(e) => setPipelineId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Stage ID (Target)</label>
              <input
                type="text"
                placeholder="Stage ID (e.g. 3)"
                value={stageId}
                onChange={(e) => setStageId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Owner User ID (Assignee)</label>
              <input
                type="text"
                placeholder="Owner ID"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Duplicate Strategies (eval order)</label>
              <input
                type="text"
                placeholder="email, phone"
                value={duplicateStrategy}
                onChange={(e) => setDuplicateStrategy(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 focus:outline-none focus:border-zinc-800 transition"
              />
            </div>
          </div>
        </div>

        {/* Gather Connector Settings Card */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-widest flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              <span>Gather production MVP configuration</span>
            </h3>
            
            <button
              type="button"
              onClick={() => setGatherEnabled(!gatherEnabled)}
              className="flex items-center gap-2"
            >
              <span className="text-xs text-zinc-400 font-semibold">{gatherEnabled ? 'Connector Enabled' : 'Connector Disabled'}</span>
              {gatherEnabled ? (
                <ToggleRight className="h-8 w-8 text-blue-500" />
              ) : (
                <ToggleLeft className="h-8 w-8 text-zinc-700" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Gather Webhook Secret Key</label>
              <div className="relative">
                <input
                  type={showGatherSecret ? 'text' : 'password'}
                  value={gatherSecret}
                  onChange={(e) => setGatherSecret(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 pl-3 pr-10 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
                  placeholder="Inherits global secret if blank"
                />
                <button
                  type="button"
                  onClick={() => setShowGatherSecret(!showGatherSecret)}
                  className="absolute inset-y-0 right-3 flex items-center text-zinc-500 hover:text-zinc-300"
                >
                  {showGatherSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Trigger Type</label>
              <select
                value={gatherTriggerType}
                onChange={(e) => setGatherTriggerType(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-400 font-semibold focus:outline-none focus:border-zinc-800 transition"
              >
                <option value="At Need">At Need</option>
                <option value="Arrangement Conference">Arrangement Conference</option>
                <option value="Case Updated">Case Updated</option>
                <option value="Weekly Batch">Weekly Batch</option>
                <option value="Custom">Custom (All events accepted)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Duplicate Strategy</label>
              <input
                type="text"
                placeholder="email, phone (override)"
                value={gatherDuplicateStrategy}
                onChange={(e) => setGatherDuplicateStrategy(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Pipeline ID Override</label>
              <input
                type="text"
                placeholder="e.g. 2 (inherited if blank)"
                value={gatherPipelineId}
                onChange={(e) => setGatherPipelineId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Stage ID Override</label>
              <input
                type="text"
                placeholder="e.g. 5 (inherited if blank)"
                value={gatherStageId}
                onChange={(e) => setGatherStageId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>

            <div className="col-span-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Owner ID Override</label>
              <input
                type="text"
                placeholder="e.g. 12903 (inherited if blank)"
                value={gatherOwnerId}
                onChange={(e) => setGatherOwnerId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
              />
            </div>
          </div>
        </div>

        {/* Planned Connectors Card */}
        <div className="p-6 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Future Connectors (Planned)</h3>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-2.5 bg-zinc-950 border border-zinc-900 rounded-lg">
              <div>
                <span className="text-xs font-bold text-zinc-400 block">Kindred CRM Connector</span>
                <span className="text-[9px] text-zinc-600 font-semibold uppercase">Future planned integration</span>
              </div>
              <button
                type="button"
                onClick={() => setKindredEnabled(!kindredEnabled)}
                className="text-zinc-500"
              >
                {kindredEnabled ? (
                  <ToggleRight className="h-8 w-8 text-zinc-600 cursor-pointer" />
                ) : (
                  <ToggleLeft className="h-8 w-8 text-zinc-800 cursor-pointer" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-zinc-950 border border-zinc-900 rounded-lg">
              <div>
                <span className="text-xs font-bold text-zinc-400 block">Passare CRM Connector</span>
                <span className="text-[9px] text-zinc-600 font-semibold uppercase">Future planned integration</span>
              </div>
              <button
                type="button"
                onClick={() => setPassareEnabled(!passareEnabled)}
                className="text-zinc-500"
              >
                {passareEnabled ? (
                  <ToggleRight className="h-8 w-8 text-zinc-600 cursor-pointer" />
                ) : (
                  <ToggleLeft className="h-8 w-8 text-zinc-800 cursor-pointer" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-zinc-950 border border-zinc-900 rounded-lg">
              <div>
                <span className="text-xs font-bold text-zinc-400 block">SRS Computing Connector</span>
                <span className="text-[9px] text-zinc-600 font-semibold uppercase">Future planned integration</span>
              </div>
              <button
                type="button"
                onClick={() => setSrsEnabled(!srsEnabled)}
                className="text-zinc-500"
              >
                {srsEnabled ? (
                  <ToggleRight className="h-8 w-8 text-zinc-600 cursor-pointer" />
                ) : (
                  <ToggleLeft className="h-8 w-8 text-zinc-800 cursor-pointer" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-4 py-2 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 text-xs font-bold rounded-lg transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Values
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-lg shadow glow-blue transition"
          >
            {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
