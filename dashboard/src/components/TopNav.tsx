'use client';

import React from 'react';
import { 
  Bell, 
  Search, 
  Terminal, 
  User, 
  ShieldCheck,
  Zap,
  Globe
} from 'lucide-react';

interface TopNavProps {
  activeConnector?: string;
  environment?: string;
  onSearchChange?: (val: string) => void;
}

export default function TopNav({ activeConnector, environment = 'production', onSearchChange }: TopNavProps) {
  const getTabTitle = () => {
    if (activeConnector) {
      return `Workspace: ${activeConnector.charAt(0).toUpperCase() + activeConnector.slice(1)}`;
    }
    return 'FCA Integration Gateway';
  };

  const isProd = environment.toLowerCase().includes('prod');
  const isMock = environment.toLowerCase().includes('mock');

  return (
    <header className="h-16 border-b border-zinc-800 bg-zinc-950 flex items-center justify-between px-8 sticky top-0 z-10">
      {/* Title & Switcher */}
      <div className="flex items-center gap-4">
        <h1 className="text-sm font-bold text-zinc-100 tracking-tight">{getTabTitle()}</h1>
        
        {activeConnector && (
          <select 
            value={activeConnector}
            onChange={(e) => {
              window.location.href = `/${e.target.value}`;
            }}
            className="bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 py-1 pl-3 pr-8 rounded-lg focus:outline-none"
          >
            <option value="gather">Gather</option>
            <option value="kindred" disabled>Kindred (Coming Soon)</option>
            <option value="passare" disabled>Passare (Coming Soon)</option>
            <option value="srs" disabled>SRS (Coming Soon)</option>
          </select>
        )}
      </div>

      {/* Utilities */}
      <div className="flex items-center gap-6">
        {/* Search */}
        <div className="relative w-64">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-zinc-500" />
          </span>
          <input
            type="text"
            placeholder="Quick search dashboard (⌘K)..."
            disabled
            title="Search coming soon"
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-1.5 pl-9 pr-4 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-zinc-700 transition cursor-not-allowed opacity-60"
          />
        </div>

        {/* Environment Badge */}
        <div className="flex items-center">
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            isProd 
              ? 'bg-rose-950/40 text-rose-400 border border-rose-900/60'
              : isMock
                ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/60 shadow glow-yellow'
                : 'bg-blue-950/40 text-blue-400 border border-blue-900/60'
          }`}>
            {isProd ? (
              <ShieldCheck className="h-3 w-3" />
            ) : isMock ? (
              <Zap className="h-3 w-3 animate-pulse" />
            ) : (
              <Globe className="h-3 w-3" />
            )}
            {environment.toUpperCase()}
          </span>
        </div>

        {/* Notification Bell */}
        <button className="relative p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-blue-500"></span>
        </button>

        {/* User initials */}
        <div className="flex items-center gap-2 border-l border-zinc-800 pl-6">
          <div className="h-7 w-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-semibold text-zinc-300">
            FC
          </div>
          <span className="text-xs font-medium text-zinc-400 hidden sm:inline-block">Administrator</span>
        </div>
      </div>
    </header>
  );
}
