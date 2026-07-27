'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Save, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle,
  Search,
  HelpCircle,
  Play,
  ArrowRight
} from 'lucide-react';

interface MappingRow {
  key: string;
  label: string;
  fcaModel: string;
  pipedriveTarget: string;
  required: boolean;
  defaultPath: string;
}

export default function MappingStudioPage({ params }: { params: { connector: string } }) {
  const [stats, setStats] = useState<any | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'required' | 'optional'>('all');

  // Mapping edit states
  const [mappings, setMappings] = useState<Record<string, string>>({});

  const mappingSchema: MappingRow[] = [
    { key: 'caseId', label: 'Case ID', fcaModel: 'caseId', pipedriveTarget: 'Custom Field (Case ID)', required: true, defaultPath: 'id' },
    { key: 'firstName', label: 'First Name', fcaModel: 'firstName', pipedriveTarget: 'Contact: First Name', required: true, defaultPath: 'deceased.firstName' },
    { key: 'lastName', label: 'Last Name', fcaModel: 'lastName', pipedriveTarget: 'Contact: Last Name', required: true, defaultPath: 'deceased.lastName' },
    { key: 'email', label: 'Email Address', fcaModel: 'email', pipedriveTarget: 'Contact: Email', required: true, defaultPath: 'deceased.email' },
    { key: 'phone', label: 'Phone Number', fcaModel: 'phone', pipedriveTarget: 'Contact: Phone', required: true, defaultPath: 'deceased.phone' },
    { key: 'funeralHome', label: 'Funeral Home Facility', fcaModel: 'organization', pipedriveTarget: 'Organization: Name', required: false, defaultPath: 'location.name' },
    { key: 'address', label: 'Address', fcaModel: 'address', pipedriveTarget: 'Custom Field (Address)', required: false, defaultPath: 'location.address' },
    { key: 'city', label: 'City', fcaModel: 'city', pipedriveTarget: 'Custom Field (City)', required: false, defaultPath: 'location.city' },
    { key: 'state', label: 'State', fcaModel: 'state', pipedriveTarget: 'Custom Field (State)', required: false, defaultPath: 'location.state' },
    { key: 'zip', label: 'Zip Code', fcaModel: 'zip', pipedriveTarget: 'Custom Field (Zip)', required: false, defaultPath: 'location.zip' },
    { key: 'serviceDate', label: 'Service Date', fcaModel: 'serviceDate', pipedriveTarget: 'Custom Field (Service Date)', required: false, defaultPath: 'service.date' },
    { key: 'caseStatus', label: 'Case Status', fcaModel: 'status', pipedriveTarget: 'Deal: Status / Stage', required: false, defaultPath: 'status' },
    { key: 'director', label: 'Funeral Director', fcaModel: 'director', pipedriveTarget: 'Custom Field (Funeral Director)', required: false, defaultPath: 'service.director' }
  ];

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
        setMappings(data.gather?.fieldMapping || {});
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

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        gather: {
          ...config.gather,
          fieldMapping: mappings
        }
      };

      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerToast('Field mapping configurations saved successfully', 'success');
        fetchData();
      } else {
        triggerToast('Failed to save mapping changes', 'error');
      }
    } catch (e: any) {
      triggerToast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (key: string, val: string) => {
    setMappings(prev => ({
      ...prev,
      [key]: val
    }));
  };

  const mockPayload = {
    id: 'GATH-99218',
    deceased: {
      firstName: 'George',
      lastName: 'Davis',
      email: 'george.davis@example.com',
      phone: '512-555-0199'
    },
    location: {
      name: 'Grace Gardens Funeral Home',
      address: '456 Oak Ave',
      city: 'Austin',
      state: 'TX',
      zip: '78704'
    },
    service: {
      date: '2026-07-20',
      director: 'Sarah Connor'
    },
    status: 'Arranging'
  };

  const resolvePreview = (path: string) => {
    if (!path) return '—';
    try {
      return path.split('.').reduce((acc: any, key) => (acc != null ? acc[key] : undefined), mockPayload) || '—';
    } catch (e) {
      return '—';
    }
  };

  const filteredSchema = mappingSchema.filter(row => {
    const matchesSearch = row.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          row.fcaModel.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          row.pipedriveTarget.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterType === 'required') return matchesSearch && row.required;
    if (filterType === 'optional') return matchesSearch && !row.required;
    return matchesSearch;
  });

  return (
    <React.Fragment>
      <div className="flex-1 flex flex-col min-w-0">

        <main className="flex-1 p-8 overflow-y-auto max-h-[calc(100vh-64px)] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-extrabold tracking-wider bg-purple-950/40 text-purple-400 border border-purple-900/60 px-2 py-1 rounded-md uppercase">Integration Studio</span>
              <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight mt-3">Gather Mapping Studio</h2>
              <p className="text-xs text-zinc-500 font-semibold mt-1">Visually link nested Gather parameters to Pipedrive contact profiles and custom fields.</p>
            </div>
            
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-lg shadow glow-blue transition disabled:opacity-40"
            >
              {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Mapping Scheme
            </button>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 border border-zinc-900 bg-zinc-900/20 rounded-xl">
            <div className="flex items-center gap-2 bg-zinc-950 px-3 py-1.5 border border-zinc-900 rounded-lg w-full max-w-sm">
              <Search className="h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search variables or Pipedrive targets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-xs text-zinc-350 w-full"
              />
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${filterType === 'all' ? 'bg-zinc-900 border border-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                All Fields
              </button>
              <button 
                onClick={() => setFilterType('required')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${filterType === 'required' ? 'bg-zinc-900 border border-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Required
              </button>
              <button 
                onClick={() => setFilterType('optional')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${filterType === 'optional' ? 'bg-zinc-900 border border-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Optional
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-24 flex flex-col items-center gap-3 text-xs text-zinc-500 font-semibold uppercase tracking-wider">
              <RefreshCw className="h-6 w-6 text-blue-500 animate-spin" />
              Loading mappings studio...
            </div>
          ) : (
            <div className="space-y-4">
              {/* Studio Headers */}
              <div className="grid grid-cols-12 gap-6 px-6 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                <div className="col-span-4">Gather JSON Field Path</div>
                <div className="col-span-3">FCA Normalised Variable</div>
                <div className="col-span-3">Pipedrive Target Field</div>
                <div className="col-span-2 text-right">Live Preview</div>
              </div>

              {/* Mappings Grid */}
              <div className="space-y-3">
                {filteredSchema.map((row) => {
                  const currentValue = mappings[row.key] !== undefined ? mappings[row.key] : row.defaultPath;
                  const previewVal = resolvePreview(currentValue);

                  return (
                    <div 
                      key={row.key}
                      className="grid grid-cols-12 gap-6 items-center p-5 bg-zinc-900/30 border border-zinc-900 hover:border-zinc-850 rounded-xl transition duration-200"
                    >
                      {/* Left col - editable JSON path */}
                      <div className="col-span-4 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-200">{row.label}</span>
                          {row.required ? (
                            <span className="text-[8px] font-extrabold bg-rose-950/40 text-rose-400 border border-rose-900/60 px-1.5 py-0.5 rounded tracking-wider uppercase">
                              Required
                            </span>
                          ) : (
                            <span className="text-[8px] font-extrabold bg-zinc-900 border border-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded tracking-wider uppercase">
                              Optional
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={currentValue}
                          onChange={(e) => handleInputChange(row.key, e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 px-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-zinc-800 transition"
                        />
                      </div>

                      {/* Middle left col - FCA variable */}
                      <div className="col-span-3 flex items-center gap-2">
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-650" />
                        <div>
                          <span className="text-xs font-mono font-bold text-blue-400">{row.fcaModel}</span>
                          <span className="text-[9px] text-zinc-500 block font-medium mt-0.5">Gateway standard property</span>
                        </div>
                      </div>

                      {/* Middle right col - Pipedrive target */}
                      <div className="col-span-3 flex items-center gap-2">
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-650" />
                        <div>
                          <span className="text-xs text-zinc-300 font-semibold">{row.pipedriveTarget}</span>
                          <span className="text-[9px] text-zinc-500 block font-medium mt-0.5">CRM synchronized attribute</span>
                        </div>
                      </div>

                      {/* Right col - Live Preview */}
                      <div className="col-span-2 text-right">
                        <span className="text-xs font-mono font-bold text-zinc-400 block truncate" title={String(previewVal)}>
                          {String(previewVal)}
                        </span>
                        <span className="text-[8px] uppercase tracking-wider text-zinc-650 font-bold block mt-0.5">Parsed telemetry</span>
                      </div>
                    </div>
                  );
                })}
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
    
    </React.Fragment>
  );
}