import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, Play, FileCode, CheckCircle, Database, Server } from 'lucide-react';
import { RequestHistoryEntry } from '@/utils/shared-loader';

interface RequestDrawerProps {
  entry: RequestHistoryEntry | null;
  onClose: () => void;
}

export default function RequestDrawer({ entry, onClose }: RequestDrawerProps) {
  if (!entry) return null;

  const isSuccess = entry.status >= 200 && entry.status < 300;
  const statusColor = isSuccess ? 'text-emerald-400 border-emerald-900/60 bg-emerald-950/20' : 'text-rose-400 border-rose-900/60 bg-rose-950/20';

  const timeline = [
    { name: 'Webhook Received', icon: Play, color: 'text-blue-500', status: 'HTTP payload received', time: '0 ms' },
    { 
      name: 'Data Mapping & Normalization', 
      icon: FileCode, 
      color: entry.mappedPayload ? 'text-purple-400' : 'text-zinc-600', 
      status: entry.mappedPayload ? 'Transformed to standard FCA schema' : 'Mapping Failed',
      time: '1 ms' 
    },
    { 
      name: 'Payload Validation', 
      icon: CheckCircle, 
      color: entry.validationResult?.valid ? 'text-emerald-400' : entry.errorMessage?.includes('Missing') ? 'text-rose-400' : 'text-zinc-600', 
      status: entry.validationResult?.valid ? 'All required fields present' : entry.errorMessage?.includes('Missing') ? 'Validation Failed' : 'Pending',
      time: '2 ms' 
    },
    { 
      name: 'Organization Resolution', 
      icon: Database, 
      color: entry.mappedPayload?.organization ? 'text-blue-400' : 'text-zinc-600', 
      status: entry.organizationId ? `Matched/Created (ID: ${entry.organizationId})` : entry.mappedPayload?.organization ? 'Pipedrive lookup' : 'No Org in Payload',
      time: '5 ms' 
    },
    { 
      name: 'Duplicate Detection', 
      icon: Sliders, 
      color: entry.personId ? 'text-amber-400' : 'text-zinc-600', 
      status: entry.message?.includes('existing Person') ? `Match found (ID: ${entry.personId})` : entry.personId ? 'No match found' : 'Pending',
      time: '8 ms' 
    },
    { 
      name: 'Person Resolution', 
      icon: Database, 
      color: entry.personId ? 'text-purple-500' : 'text-zinc-600', 
      status: entry.personId ? `Resolved (ID: ${entry.personId})` : 'Pending',
      time: '12 ms' 
    },
    { 
      name: 'Deal Creation', 
      icon: CheckCircle, 
      color: entry.dealId ? 'text-emerald-500' : 'text-zinc-600', 
      status: entry.dealId ? `Deal Created (ID: ${entry.dealId})` : 'Pending',
      time: `${entry.processingTimeMs || 30} ms` 
    }
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        />

        {/* Slide-out Panel */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 220 }}
          className="relative w-full max-w-2xl bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col h-full z-10 overflow-hidden"
        >
          {/* Header */}
          <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-zinc-100 tracking-tight">Request Details</span>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${statusColor}`}>
                  {entry.status} {isSuccess ? 'SUCCESS' : 'FAILED'}
                </span>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">{entry.requestId}</span>
            </div>
            <button 
              onClick={onClose}
              className="p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Summary Metadata */}
            <div className="grid grid-cols-2 gap-4 bg-zinc-900/40 border border-zinc-900 rounded-xl p-4 text-xs">
              <div>
                <span className="text-zinc-500 block font-medium mb-1">CRM Connector</span>
                <span className="text-zinc-200 font-semibold uppercase">{entry.crm}</span>
              </div>
              <div>
                <span className="text-zinc-500 block font-medium mb-1">Timestamp</span>
                <span className="text-zinc-200 font-semibold">{new Date(entry.timestamp).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-zinc-500 block font-medium mb-1">Processing Time</span>
                <span className="text-zinc-200 font-semibold flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-zinc-500" />
                  {entry.processingTimeMs} ms
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block font-medium mb-1">Target Endpoint</span>
                <span className="text-zinc-200 font-mono text-[10px]">{entry.endpoint}</span>
              </div>
            </div>

            {/* Execution Timeline */}
            <div>
              <h3 className="text-xs font-bold text-zinc-400 tracking-widest uppercase mb-4">Execution Timeline</h3>
              <div className="relative border-l border-zinc-805 pl-4 ml-2 space-y-4.5">
                {timeline.map((step, idx) => {
                  const StepIcon = step.icon;
                  return (
                    <div key={idx} className="relative flex items-center justify-between py-1">
                      {/* Step Indicator Dot */}
                      <span className="absolute -left-[25px] h-4 w-4 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center">
                        <span className={`h-1.5 w-1.5 rounded-full ${step.color.replace('text-', 'bg-')}`}></span>
                      </span>
                      <div className="flex items-center gap-3">
                        <StepIcon className={`h-4.5 w-4.5 ${step.color}`} />
                        <div>
                          <span className="text-xs text-zinc-300 font-semibold block">{step.name}</span>
                          <span className="text-[10px] text-zinc-500 font-medium">{step.status}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500">{step.time}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mapped IDs (Pipedrive response) */}
            {(entry.organizationId || entry.personId || entry.dealId) && (
              <div>
                <h3 className="text-xs font-bold text-zinc-400 tracking-widest uppercase mb-3">Sync References</h3>
                <div className="grid grid-cols-3 gap-3">
                  {entry.organizationId && (
                    <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-center">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider block mb-1">Org ID</span>
                      <span className="text-xs font-mono font-bold text-blue-400">{entry.organizationId}</span>
                    </div>
                  )}
                  {entry.personId && (
                    <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-center">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider block mb-1">Person ID</span>
                      <span className="text-xs font-mono font-bold text-purple-400">{entry.personId}</span>
                    </div>
                  )}
                  {entry.dealId && (
                    <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-center">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider block mb-1">Deal ID</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">{entry.dealId}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Payloads Inspector Tabs */}
            <div className="space-y-4">
              {entry.errorMessage && (
                <div className="p-4 bg-rose-950/20 border border-rose-900/60 rounded-xl text-xs text-rose-400 font-medium leading-relaxed">
                  <span className="font-extrabold uppercase text-[10px] tracking-wider block mb-1">Trace Error Message</span>
                  {entry.errorMessage}
                </div>
              )}

              {/* Raw payload */}
              <div>
                <span className="text-[10px] font-bold text-zinc-500 tracking-widest uppercase block mb-2">Incoming Raw Payload</span>
                <pre className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] font-mono text-zinc-300 overflow-x-auto max-h-48">
                  {JSON.stringify(entry.rawPayload, null, 2)}
                </pre>
              </div>

              {/* Mapped payload */}
              {entry.mappedPayload && (
                <div>
                  <span className="text-[10px] font-bold text-zinc-500 tracking-widest uppercase block mb-2">Mapped Normalized Object</span>
                  <pre className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] font-mono text-zinc-300 overflow-x-auto max-h-48">
                    {JSON.stringify(entry.mappedPayload, null, 2)}
                  </pre>
                </div>
              )}

              {/* Pipedrive API Response */}
              {entry.pipedriveResponse && (
                <div>
                  <span className="text-[10px] font-bold text-zinc-500 tracking-widest uppercase block mb-2">Pipedrive API Response</span>
                  <pre className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] font-mono text-zinc-300 overflow-x-auto max-h-48">
                    {JSON.stringify(entry.pipedriveResponse, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
