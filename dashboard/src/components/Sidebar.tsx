'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Cable, 
  Activity, 
  FileCode, 
  Terminal, 
  Sliders, 
  HeartPulse,
  AlertTriangle,
  Play
} from 'lucide-react';

interface SidebarProps {
  activeConnector?: string;
  serverStatus?: 'ONLINE' | 'OFFLINE';
  version?: string;
}

export default function Sidebar({ activeConnector, serverStatus = 'ONLINE', version = '2.0.0' }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // If no connector context, return an empty/disabled sidebar or basic Hub view
  if (!activeConnector) {
    return (
      <aside className="w-64 border-r border-zinc-800 bg-zinc-950 flex flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-zinc-900 flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center font-bold text-xs text-white shadow-sm glow-blue">
              FCA
            </div>
            <span className="font-bold text-sm text-zinc-100 tracking-tight">FCA Gateway</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-medium">Integration Console v{version}</span>
        </div>
      </aside>
    );
  }

  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, href: `/${activeConnector}` },
    { id: 'wizard', name: 'Wizard', icon: Cable, href: `/${activeConnector}/wizard` },
    { id: 'webhooks', name: 'Webhook Management', icon: Cable, href: `/${activeConnector}/webhooks` },
    { id: 'simulator', name: 'Payload Simulator', icon: Play, href: `/${activeConnector}/simulator` },
    { id: 'mapping', name: 'Mapping Studio', icon: Sliders, href: `/${activeConnector}/mapping` },
    { id: 'docs', name: 'API Documentation', icon: FileCode, href: `/${activeConnector}/docs` },
    { id: 'replay', name: 'Replay Center', icon: AlertTriangle, href: `/${activeConnector}/replay` },
  ];

  const genericItems = [
    { id: 'requests', name: 'Request Monitor', icon: Activity, href: `/${activeConnector}?tab=requests` },
    { id: 'logs', name: 'Live Logs', icon: Terminal, href: `/${activeConnector}?tab=logs` },
    { id: 'configuration', name: 'Configuration', icon: Sliders, href: `/${activeConnector}?tab=configuration` },
    { id: 'system-health', name: 'System Health', icon: HeartPulse, href: `/${activeConnector}?tab=system-health` },
  ];

  const handleClick = (item: any) => {
    router.push(item.href);
  };

  const isItemActive = (href: string) => {
    // Exact match or query string match
    if (pathname === `/${activeConnector}` && href === `/${activeConnector}`) return true;
    if (pathname.includes(href.split('?')[0]) && href !== `/${activeConnector}`) {
      // It's a sub-route or tab match
      return true;
    }
    return false;
  };

  return (
    <aside className="w-64 border-r border-zinc-800 bg-zinc-950 flex flex-col h-screen sticky top-0">
      {/* Header / Logo */}
      <div className="p-6 border-b border-zinc-900 flex flex-col gap-1 cursor-pointer hover:bg-zinc-900/50 transition" onClick={() => router.push('/')}>
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center font-bold text-xs text-white shadow-sm glow-blue">
            FCA
          </div>
          <span className="font-bold text-sm text-zinc-100 tracking-tight">FCA Gateway</span>
        </div>
        <span className="text-[10px] text-zinc-500 font-medium">Connector Hub</span>
      </div>

      {/* Menu List */}
      <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
        
        <div className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-extrabold text-zinc-600 uppercase tracking-widest">Workspace</div>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = isItemActive(item.href);
            return (
              <button
                key={item.id}
                onClick={() => handleClick(item)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-zinc-900 text-zinc-100 border border-zinc-800'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-blue-500' : 'text-zinc-500'}`} />
                {item.name}
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-extrabold text-zinc-600 uppercase tracking-widest">System</div>
          {genericItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleClick(item)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50`}
              >
                <Icon className={`h-4 w-4 text-zinc-500`} />
                {item.name}
              </button>
            );
          })}
        </div>

      </nav>

      {/* Footer System Status Panel */}
      <div className="p-4 border-t border-zinc-900 bg-zinc-950/60 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              serverStatus === 'ONLINE' ? 'bg-emerald-400' : 'bg-rose-400'
            }`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${
              serverStatus === 'ONLINE' ? 'bg-emerald-500' : 'bg-rose-500'
            }`}></span>
          </span>
          <span className="text-zinc-400 font-semibold tracking-wide">
            Engine: {serverStatus}
          </span>
        </div>
        <span className="text-zinc-600 font-mono">3000</span>
      </div>
    </aside>
  );
}
