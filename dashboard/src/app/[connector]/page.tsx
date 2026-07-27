'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, CheckCircle, AlertTriangle, X } from 'lucide-react';
import DashboardPage from '@/components/DashboardPage';
import RequestDrawer from '@/components/RequestDrawer';
import { RequestHistoryEntry } from '@/utils/shared-loader';

export default function ConnectorDashboard({ params }: { params: { connector: string } }) {
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RequestHistoryEntry | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showIntegrityModal, setShowIntegrityModal] = useState(false);
  const [integrityLoading, setIntegrityLoading] = useState(false);
  const [integrityResult, setIntegrityResult] = useState<any | null>(null);

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchStats = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await fetch('/api/stats');
      if (res.ok) setStats(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(true);
    const interval = setInterval(() => fetchStats(false), 5000);
    return () => clearInterval(interval);
  }, []);

  const handleTriggerTestWebhook = async (type: 'valid' | 'missing' | 'invalid_auth') => {
    triggerToast(`Simulating ${type} webhook payload dispatch...`, 'success');
    try {
      const res = await fetch('/api/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, crm: params.connector })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast('Test webhook processed successfully by Gateway Engine', 'success');
      } else {
        triggerToast(`Gateway rejected test: ${data.response?.message || 'Sync Fail'}`, 'error');
      }
      fetchStats(false);
    } catch (err: any) {
      triggerToast(err.message, 'error');
    }
  };

  const handleRunIntegrityCheck = async () => {
    setShowIntegrityModal(true);
    setIntegrityLoading(true);
    setIntegrityResult(null);
    try {
      const res = await fetch('/api/run-integration-test', { method: 'POST' });
      if (res.ok) {
        setIntegrityResult(await res.json());
      } else {
        setIntegrityResult({ success: false, error: 'Internal test execution failure.' });
      }
    } catch (err: any) {
      setIntegrityResult({ success: false, error: err.message });
    } finally {
      setIntegrityLoading(false);
    }
  };

  const handleInspectRequestById = (requestId: string) => {
    fetch(`/api/history?search=${requestId}`)
      .then(res => res.json())
      .then(data => {
        if (data.history && data.history.length > 0) {
          setSelectedRequest(data.history[0]);
        }
      });
  };

  return (
    <main className="flex-grow relative flex flex-col p-0">
      <AnimatePresence mode="wait">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="flex-grow flex flex-col"
        >
          <DashboardPage 
            stats={stats} 
            loading={loading} 
            onRefresh={() => fetchStats(true)} 
            onTriggerTestWebhook={handleTriggerTestWebhook}
            onRunIntegrityCheck={handleRunIntegrityCheck}
            onInspectRequest={handleInspectRequestById}
          />
        </motion.div>
      </AnimatePresence>

      <RequestDrawer entry={selectedRequest} onClose={() => setSelectedRequest(null)} />

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-3 shadow-2xl ${
              toast.type === 'success' ? 'bg-emerald-950/90 text-emerald-400 border-emerald-900 glow-emerald' : 'bg-rose-950/90 text-rose-400 border-rose-900 glow-rose'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
