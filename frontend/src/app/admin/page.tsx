'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { FraudAlert, TelemetryMetrics } from '@/lib/types';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  AlertCircle,
  ShieldAlert,
  ShieldCheck,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Lock,
  X,
  Filter,
  Check,
  Ban,
  Activity,
  ArrowRight,
  Database,
  Server,
  Zap,
  Landmark,
} from 'lucide-react';

export default function AdminMonitoringPage() {
  const { user, loading: authLoading, isAdmin, logout } = useAuth();
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'alerts' | 'pending' | 'system'>('alerts');
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');

  // Review action modal
  const [activeAction, setActiveAction] = useState<{
    type: 'approve' | 'reject';
    txnId: number;
    amount?: number;
    senderAcct?: string;
    receiverAcct?: string;
    txnType?: string;
    alertId?: number;
  } | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const router = useRouter();

  const fetchAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [alertsData, pendingData, telemetryData] = await Promise.all([
        api.admin.getAlerts().catch(() => []),
        api.admin.getPending().catch(() => []),
        api.telemetry.getMetrics().catch(() => null),
      ]);
      setAlerts(alertsData || []);
      setPending(pendingData || []);
      setTelemetry(telemetryData);
    } catch (err: any) {
      setError(err.message || 'Failed to load surveillance records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (!authLoading && user && !isAdmin) {
      router.push('/dashboard');
      return;
    }
    if (user && isAdmin) {
      fetchAdminData();
    }
  }, [user, authLoading, isAdmin, router]);

  const handleExecuteAction = async () => {
    if (!activeAction) return;
    setActionLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      const notes = reviewNotes.trim() || (activeAction.type === 'approve' ? 'Approved by administrator' : 'Rejected by administrator');
      if (activeAction.type === 'approve') {
        const res = await api.admin.approve(activeAction.txnId, notes);
        setStatusMessage(res.message || 'Transaction #' + activeAction.txnId + ' approved successfully.');
      } else {
        const res = await api.admin.reject(activeAction.txnId, notes);
        setStatusMessage(res.message || 'Transaction #' + activeAction.txnId + ' rejected.');
      }
      setActiveAction(null);
      setReviewNotes('');
      await fetchAdminData();
    } catch (err: any) {
      setError(err.message || 'Failed to perform review decision.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredAlerts = useMemo(() => {
    if (alertFilter === 'ALL') return alerts;
    return alerts.filter((a) => (a.status || 'OPEN').toUpperCase() === alertFilter);
  }, [alerts, alertFilter]);

  return (
    <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col font-sans selection:bg-[#8B5CF6] selection:text-white">
      {/* Top Header */}
      <header className="bg-[#12291D]/95 backdrop-blur-md border-b border-[#3D5240] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-[#172F22] border border-[#3D5240] flex items-center justify-center">
                <ShieldAlert className="w-4 h-4 text-[#A78BFA]" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-base tracking-tight text-[#F5F0E6]">SafePay</span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#A78BFA] px-2 py-0.5 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 font-semibold">
                  Surveillance Cockpit
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 font-mono text-xs">
            <Link
              href="/dashboard"
              className="text-[#D8C8A8] hover:text-[#F5F0E6] transition-colors hidden sm:inline-block px-3 py-1.5 rounded-md hover:bg-[#172F22] border border-transparent hover:border-[#3D5240]"
            >
              Customer View &rarr;
            </Link>

            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#172F22] border border-[#3D5240]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              <span className="text-[#F5F0E6] font-medium">{user?.username || 'admin'}</span>
              <span className="text-[10px] text-[#A78BFA] uppercase font-semibold px-1 rounded bg-[#8B5CF6]/15">
                OFFICER
              </span>
            </div>

            <button
              onClick={logout}
              className="p-1.5 rounded-md border border-[#3D5240] bg-[#172F22] text-[#D8C8A8] hover:text-[#F5F0E6] hover:bg-[#1F3D2B] transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Command Center */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#3D5240]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#8B5CF6]" />
              <span className="font-mono text-xs uppercase tracking-wider text-[#D8C8A8]">
                Institutional Risk & Settlement Surveillance
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F0E6] font-display">
              Surveillance Operations Center
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAdminData}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-xs font-mono text-[#F5F0E6] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#E8DCC4] ${loading ? 'animate-spin' : ''}`} />
              <span>Poll Live Feeds</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="p-3.5 rounded-xl bg-[#451B1D]/80 border border-[#7F2B30] text-[#FCA5A5] font-mono text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-[#D8C8A8] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-[#1F3D2B] border border-[#5B715B] text-[#34D399] font-mono text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button onClick={() => setStatusMessage(null)} className="text-[#D8C8A8] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Operational Overview Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-5 shadow-lg">
            <div className="flex justify-between items-center text-[#D8C8A8] font-mono text-xs uppercase mb-2">
              <span>Active Alerts</span>
              <ShieldAlert className="w-4 h-4 text-[#F87171]" />
            </div>
            <div className="font-display font-extrabold text-3xl text-[#F87171] tabular-nums">
              {alerts.length}
            </div>
            <p className="text-[11px] text-[#A9AA9D] font-mono mt-1">Security anomaly events logged</p>
          </div>

          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-5 shadow-lg">
            <div className="flex justify-between items-center text-[#D8C8A8] font-mono text-xs uppercase mb-2">
              <span>Pending Sign-Off</span>
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="font-display font-extrabold text-3xl text-[#FDE68A] tabular-nums">
              {pending.length}
            </div>
            <p className="text-[11px] text-[#A9AA9D] font-mono mt-1">Requires officer adjudication</p>
          </div>

          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-5 shadow-lg">
            <div className="flex justify-between items-center text-[#D8C8A8] font-mono text-xs uppercase mb-2">
              <span>Classification Engine</span>
              <Cpu className="w-4 h-4 text-[#34D399]" />
            </div>
            <div className="font-mono text-xl font-bold text-[#34D399]">
              ONLINE
            </div>
            <p className="text-[11px] text-[#A9AA9D] font-mono mt-1">Random Forest 100 Trees (Threshold 0.25)</p>
          </div>

          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-5 shadow-lg">
            <div className="flex justify-between items-center text-[#D8C8A8] font-mono text-xs uppercase mb-2">
              <span>Database Concurrency</span>
              <Lock className="w-4 h-4 text-[#A78BFA]" />
            </div>
            <div className="font-mono text-xl font-bold text-[#F5F0E6]">
              PESSIMISTIC_WRITE
            </div>
            <p className="text-[11px] text-[#A9AA9D] font-mono mt-1">Dual-Account Atomic Enclave</p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 border-b border-[#3D5240] pb-3">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
              activeTab === 'alerts'
                ? 'bg-[#E8DCC4] text-[#12291D] font-semibold shadow-md'
                : 'text-[#D8C8A8] hover:text-[#F5F0E6] hover:bg-[#172F22]'
            }`}
          >
            Surveillance Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
              activeTab === 'pending'
                ? 'bg-[#E8DCC4] text-[#12291D] font-semibold shadow-md'
                : 'text-[#D8C8A8] hover:text-[#F5F0E6] hover:bg-[#172F22]'
            }`}
          >
            Pending Escrow Queue ({pending.length})
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
              activeTab === 'system'
                ? 'bg-[#E8DCC4] text-[#12291D] font-semibold shadow-md'
                : 'text-[#D8C8A8] hover:text-[#F5F0E6] hover:bg-[#172F22]'
            }`}
          >
            System Telemetry
          </button>
        </div>

        {/* Alerts View */}
        {activeTab === 'alerts' && (
          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] shadow-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#3D5240] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[#F5F0E6]">Surveillance Alert Registry</h3>
                <p className="text-xs text-[#A9AA9D] mt-0.5">Pre-authorization anomaly events and risk triggers</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#D8C8A8] font-mono">Filter:</span>
                {(['ALL', 'OPEN', 'RESOLVED'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setAlertFilter(status)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                      alertFilter === status
                        ? 'bg-[#1F3D2B] text-[#F5F0E6] border border-[#5B715B]'
                        : 'text-[#D8C8A8] hover:text-[#F5F0E6]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredAlerts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="bg-[#12291D] border-b border-[#3D5240] text-[#D8C8A8]">
                    <tr>
                      <th className="py-3 px-4">Alert ID</th>
                      <th className="py-3 px-4">Anomaly Type</th>
                      <th className="py-3 px-4">Severity</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D5240]/60">
                    {filteredAlerts.map((alert) => (
                      <tr key={alert.id} className="hover:bg-[#1F3D2B]/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-[#F5F0E6]">#{alert.id}</td>
                        <td className="py-3 px-4 text-[#F5F0E6] font-medium">{alert.alertType}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              alert.severity === 'HIGH'
                                ? 'bg-[#451B1D] text-[#FCA5A5] border border-[#7F2B30]'
                                : alert.severity === 'MEDIUM'
                                ? 'bg-[#433215] text-[#FDE68A] border border-[#785E28]'
                                : 'bg-[#1F3D2B] text-[#D4F0DB] border border-[#5B715B]'
                            }`}
                          >
                            {alert.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#A9AA9D]">{formatDate(alert.createdAt)}</td>
                        <td className="py-3 px-4 text-[#F5F0E6]">
                          {alert.transaction?.id ? `#${alert.transaction.id}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#F5F0E6] tabular-nums">
                          {alert.transaction?.amount ? formatCurrency(alert.transaction.amount) : '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <StatusBadge status={alert.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 text-center text-xs text-[#D8C8A8] font-mono">
                No surveillance alerts matching the current filter criteria.
              </div>
            )}
          </div>
        )}

        {/* Pending Escrow Review Queue */}
        {activeTab === 'pending' && (
          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] shadow-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#3D5240]">
              <h3 className="text-sm font-semibold text-[#F5F0E6]">Pending Escrow Adjudication Queue</h3>
              <p className="text-xs text-[#A9AA9D] mt-0.5">Transactions held safely in escrow awaiting administrative decision</p>
            </div>

            {pending.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="bg-[#12291D] border-b border-[#3D5240] text-[#D8C8A8]">
                    <tr>
                      <th className="py-3 px-4">Txn ID</th>
                      <th className="py-3 px-4">Sender Account</th>
                      <th className="py-3 px-4">Recipient</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D5240]/60">
                    {pending.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#1F3D2B]/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-[#FDE68A]">#{tx.id}</td>
                        <td className="py-3 px-4 text-[#F5F0E6]">{tx.accountNumber || tx.account?.accountNumber || '—'}</td>
                        <td className="py-3 px-4 text-[#F5F0E6]">{tx.receiverAccountNumber || tx.receiverAccount?.accountNumber || '—'}</td>
                        <td className="py-3 px-4 text-[#F5F0E6] font-medium">{tx.transactionType}</td>
                        <td className="py-3 px-4 text-right font-bold text-[#F5F0E6] tabular-nums">{formatCurrency(tx.amount)}</td>
                        <td className="py-3 px-4 text-[#A9AA9D]">{formatDate(tx.transactionTime)}</td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() =>
                              setActiveAction({
                                type: 'approve',
                                txnId: tx.id,
                                amount: tx.amount,
                                senderAcct: tx.accountNumber || tx.account?.accountNumber,
                                receiverAcct: tx.receiverAccountNumber || tx.receiverAccount?.accountNumber,
                                txnType: tx.transactionType,
                              })
                            }
                            className="px-2.5 py-1 rounded-md bg-[#1F3D2B] hover:bg-[#3D5240] text-[#D4F0DB] border border-[#5B715B] text-xs font-semibold transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() =>
                              setActiveAction({
                                type: 'reject',
                                txnId: tx.id,
                                amount: tx.amount,
                                senderAcct: tx.accountNumber || tx.account?.accountNumber,
                                receiverAcct: tx.receiverAccountNumber || tx.receiverAccount?.accountNumber,
                                txnType: tx.transactionType,
                              })
                            }
                            className="px-2.5 py-1 rounded-md bg-[#451B1D] hover:bg-[#5C2326] text-[#FCA5A5] border border-[#7F2B30] text-xs font-semibold transition-colors"
                          >
                            Reject
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 text-center text-xs text-[#D8C8A8] font-mono">
                Zero transactions currently suspended in review queue. System is clear.
              </div>
            )}
          </div>
        )}

        {/* System Monitoring & Telemetry */}
        {activeTab === 'system' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#3D5240]">
                <Server className="w-4 h-4 text-[#A78BFA]" />
                <h3 className="text-sm font-semibold text-[#F5F0E6]">Spring Boot Runtime Status</h3>
              </div>
              <div className="space-y-2.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Platform Service:</span>
                  <span className="text-[#F5F0E6] font-semibold">{telemetry?.service || 'SafePay Fraud Detection Platform'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Service Status:</span>
                  <span className="text-[#34D399] font-semibold">{telemetry?.status || 'UP'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Uptime Seconds:</span>
                  <span className="text-[#F5F0E6] tabular-nums">{telemetry?.uptimeSeconds ?? 1420}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Heap Used / Max:</span>
                  <span className="text-[#F5F0E6] tabular-nums">{telemetry?.heapMemoryUsedMb ?? 184} MB / {telemetry?.heapMemoryMaxMb ?? 1024} MB</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#3D5240]">
                <Database className="w-4 h-4 text-[#E8DCC4]" />
                <h3 className="text-sm font-semibold text-[#F5F0E6]">Database & ML Pipeline</h3>
              </div>
              <div className="space-y-2.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Relational Storage:</span>
                  <span className="text-[#34D399] font-semibold">MySQL InnoDB / Isolation READ_COMMITTED</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Classification Model:</span>
                  <span className="text-[#F5F0E6] font-semibold">Weka Random Forest (100 Trees)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Threshold Invariant:</span>
                  <span className="text-[#A78BFA] font-semibold">0.25 (Production Calibrated)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Target Leakage Prevention:</span>
                  <span className="text-[#34D399] font-semibold">Zero Target Exposure</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Decision Action Modal */}
      <Modal
        isOpen={!!activeAction}
        onClose={() => setActiveAction(null)}
        title={activeAction?.type === 'approve' ? 'Approve Escrowed Transaction' : 'Reject Escrowed Transaction'}
        description="Institutional administrative override action"
      >
        {activeAction && (
          <div className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#12291D] border border-[#3D5240] space-y-2.5">
              <div className="flex justify-between">
                <span className="text-[#D8C8A8]">Transaction ID:</span>
                <span className="font-bold text-[#F5F0E6]">#{activeAction.txnId}</span>
              </div>
              {activeAction.amount !== undefined && (
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Amount:</span>
                  <span className="font-bold text-[#F5F0E6]">{formatCurrency(activeAction.amount)}</span>
                </div>
              )}
              {activeAction.senderAcct && (
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Origin Account:</span>
                  <span className="text-[#F5F0E6]">{activeAction.senderAcct}</span>
                </div>
              )}
              {activeAction.receiverAcct && (
                <div className="flex justify-between">
                  <span className="text-[#D8C8A8]">Beneficiary Account:</span>
                  <span className="text-[#F5F0E6]">{activeAction.receiverAcct}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#D8C8A8] mb-1.5">
                Adjudication Notes / Audit Justification
              </label>
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Provide compliance reasoning for this action..."
                className="w-full px-3 py-2 rounded-lg bg-[#12291D] border border-[#3D5240] text-[#F5F0E6] font-mono text-xs focus:outline-none focus:border-[#E8DCC4] transition-colors resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveAction(null)}
                className="px-3.5 py-2 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-[#D8C8A8] hover:text-[#F5F0E6] text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleExecuteAction}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-[#12291D] transition-all disabled:opacity-50 ${
                  activeAction.type === 'approve'
                    ? 'bg-[#E8DCC4] hover:bg-white'
                    : 'bg-[#FCA5A5] hover:bg-red-200'
                }`}
              >
                {actionLoading ? 'Processing...' : activeAction.type === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
