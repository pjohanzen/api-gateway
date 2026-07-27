'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, CheckCircle, ArrowRight, Server, Cloud, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function ConnectorHub() {
  const [connectors, setConnectors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/connectors')
      .then(res => res.json())
      .then(data => {
        setConnectors(data.connectors);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-zinc-800 bg-zinc-950 flex items-center px-8">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-md bg-blue-600 flex items-center justify-center font-bold text-xs text-white shadow-sm glow-blue">
            FCA
          </div>
          <div>
            <h1 className="text-sm font-bold text-zinc-100 tracking-tight">FCA Integration Gateway</h1>
            <p className="text-[10px] text-zinc-500 font-medium">Connector Hub & Workspace Manager</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-8 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-4xl w-full space-y-12 z-10">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-extrabold tracking-tight">Select Workspace</h2>
            <p className="text-sm text-zinc-400 font-medium max-w-xl mx-auto">
              Choose a CRM connector to enter its dedicated workspace. 
              The Gateway dynamically loads mappings, configurations, and webhook settings for the selected context.
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20 text-zinc-500 font-bold uppercase tracking-widest text-xs gap-3">
              <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
              Loading Connectors...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              {connectors.map((c: any) => (
                <div 
                  key={c.id}
                  className={`relative p-6 rounded-2xl border transition-all duration-300 ${
                    c.isReady 
                      ? 'bg-zinc-900/40 border-zinc-800 hover:border-blue-500/50 hover:bg-zinc-900 shadow-xl hover:shadow-blue-900/20 cursor-pointer group' 
                      : 'bg-zinc-950 border-zinc-900 opacity-60 grayscale cursor-not-allowed'
                  }`}
                  onClick={() => c.isReady && router.push(`/${c.id}`)}
                  title={!c.isReady ? "Connector not yet available." : undefined}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="h-12 w-12 rounded-xl bg-zinc-800 flex items-center justify-center text-xl font-black text-zinc-300 border border-zinc-700 shadow-inner">
                      {c.name.charAt(0)}
                    </div>
                    
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                      c.status === 'Production' || c.status === 'Production Ready'
                        ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
                        : c.status === 'Planned'
                          ? 'bg-zinc-900 text-zinc-500 border-zinc-800'
                          : 'bg-rose-950/40 text-rose-400 border-rose-900/60'
                    }`}>
                      {c.status === 'Production' ? 'Production Ready' : c.status}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-zinc-100 mb-2">{c.name} Connector</h3>
                  <p className="text-xs text-zinc-400 font-medium leading-relaxed min-h-[40px]">
                    {c.description}
                  </p>

                  <div className="mt-6 pt-5 border-t border-zinc-800/50 flex flex-col gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(c.capabilities || []).map((cap: string) => (
                        <span key={cap} className="text-[9px] font-bold bg-zinc-900 border border-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded-md">
                          {cap}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-semibold text-zinc-500 font-mono">
                        v{c.version}
                      </div>

                      {c.isReady ? (
                        <div className="flex items-center gap-2 text-blue-400 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                          Enter Workspace <ArrowRight className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="text-zinc-600 text-xs font-bold">Coming Soon</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
