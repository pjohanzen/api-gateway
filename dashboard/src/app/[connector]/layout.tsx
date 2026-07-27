import React from 'react';
import Sidebar from '@/components/Sidebar';
import TopNav from '@/components/TopNav';

export default function ConnectorLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { connector: string };
}) {
  return (
    <div className="flex bg-zinc-950 text-zinc-100 min-h-screen">
      <Sidebar activeConnector={params.connector} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopNav activeConnector={params.connector} />
        {children}
      </div>
    </div>
  );
}
