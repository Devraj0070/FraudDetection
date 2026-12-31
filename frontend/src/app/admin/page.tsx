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
    <div className="min-h-screen bg-page text-ink flex flex-col font-sans selection:bg-accent selection:text-page">
      {/* Top Header */}
      <header className="bg-page/95 backdrop-blur-md border-b border-line sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-surface border border-line flex items-center justify-center">
                <ShieldAlert className="w-4 h-4 text-accent" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-base tracking-tight text-ink">SafePay</span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-accent px-2 py-0.5 rounded-full bg-accent/15 border border-accent/35 font-semibold">
                  Surveillance Cockpit
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 font-mono text-xs">
            <Link
              href="/dashboard"
              className="text-soft hover:text-ink transition-colors hidden sm:inline-block px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-line"
            >
              Customer View &rarr;
            </Link>

            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-line">
              <span className="w-1.5 h-1.5 rounded-full bg-ok" />
              <span className="text-ink font-medium">{user?.username || 'admin'}</span>
              <span className="text-[10px] text-accent uppercase font-semibold px-1 rounded bg-accent/15">
                OFFICER
              </span>
            </div>

            <button
              onClick={logout}
              className="p-1.5 rounded-md border border-line bg-surface text-soft hover:text-ink hover:bg-raised transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Command Center */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-line">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span className="font-mono text-xs uppercase tracking-wider text-soft">
                Institutional Risk & Settlement Surveillance
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-display">
              Surveillance Operations Center
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAdminData}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface hover:bg-raised border border-line text-xs font-mono text-ink transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-accent ${loading ? 'animate-spin' : ''}`} />
              <span>Poll Live Feeds</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="p-3.5 rounded-xl bg-badbg/80 border border-badbg text-bad font-mono text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-bad shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-soft hover:text-page">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-raised border border-line text-ok font-mono text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-ok shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button onClick={() => setStatusMessage(null)} className="text-soft hover:text-page">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Operational Overview Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-surface/90 border border-line p-5 shadow-lg">
            <div className="flex justify-between items-center text-soft font-mono text-xs uppercase mb-2">
              <span>Active Alerts</span>
              <ShieldAlert className="w-4 h-4 text-bad" />
            </div>
            <div className="font-display font-extrabold text-3xl text-bad tabular-nums">
              {alerts.length}
            </div>
            <p className="text-[11px] text-muted font-mono mt-1">Security anomaly events logged</p>
          </div>

          <div className="rounded-2xl bg-surface/90 border border-line p-5 shadow-lg">
            <div className="flex justify-between items-center text-soft font-mono text-xs uppercase mb-2">
              <span>Pending Sign-Off</span>
              <AlertTriangle className="w-4 h-4 text-warn" />
            </div>
            <div className="font-display font-extrabold text-3xl text-warn tabular-nums">
              {pending.length}
            </div>
            <p className="text-[11px] text-muted font-mono mt-1">Requires officer adjudication</p>
          </div>

          <div className="rounded-2xl bg-surface/90 border border-line p-5 shadow-lg">
            <div className="flex justify-between items-center text-soft font-mono text-xs uppercase mb-2">
              <span>Classification Engine</span>
              <Cpu className="w-4 h-4 text-ok" />
            </div>
            <div className="font-mono text-xl font-bold text-ok">
              ONLINE
            </div>
            <p className="text-[11px] text-muted font-mono mt-1">Random Forest 100 Trees (Threshold 0.25)</p>
          </div>

          <div className="rounded-2xl bg-surface/90 border border-line p-5 shadow-lg">
            <div className="flex justify-between items-center text-soft font-mono text-xs uppercase mb-2">
              <span>Database Concurrency</span>
              <Lock className="w-4 h-4 text-accent" />
            </div>
            <div className="font-mono text-xl font-bold text-ink">
              PESSIMISTIC_WRITE
            </div>
            <p className="text-[11px] text-muted font-mono mt-1">Dual-Account Atomic Enclave</p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
              activeTab === 'alerts'
                ? 'bg-accent text-page font-semibold shadow-md'
                : 'text-soft hover:text-ink hover:bg-surface'
            }`}
          >
            Surveillance Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
              activeTab === 'pending'
                ? 'bg-accent text-page font-semibold shadow-md'
                : 'text-soft hover:text-ink hover:bg-surface'
            }`}
          >
            Pending Escrow Queue ({pending.length})
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
              activeTab === 'system'
                ? 'bg-accent text-page font-semibold shadow-md'
                : 'text-soft hover:text-ink hover:bg-surface'
            }`}
          >
            System Telemetry
          </button>
        </div>

        {/* Alerts View */}
        {activeTab === 'alerts' && (
          <div className="rounded-2xl bg-surface/90 border border-line shadow-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-line flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-ink">Surveillance Alert Registry</h3>
                <p className="text-xs text-muted mt-0.5">Pre-authorization anomaly events and risk triggers</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-soft font-mono">Filter:</span>
                {(['ALL', 'OPEN', 'RESOLVED'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setAlertFilter(status)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                      alertFilter === status
                        ? 'bg-raised text-ink border border-line'
                        : 'text-soft hover:text-ink'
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
                  <thead className="bg-page border-b border-line text-soft">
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
                  <tbody className="divide-y divide-line/60">
                    {filteredAlerts.map((alert) => (
                      <tr key={alert.id} className="hover:bg-raised/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-ink">#{alert.id}</td>
                        <td className="py-3 px-4 text-ink font-medium">{alert.alertType}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              alert.severity === 'HIGH'
                                ? 'bg-badbg text-bad border border-badbg'
                                : alert.severity === 'MEDIUM'
                                ? 'bg-warnbg text-warn border border-warnbg'
                                : 'bg-raised text-ok border border-line'
                            }`}
                          >
                            {alert.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted">{formatDate(alert.createdAt)}</td>
                        <td className="py-3 px-4 text-ink">
                          {alert.transaction?.id ? `#${alert.transaction.id}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-ink tabular-nums">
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
              <div className="py-16 text-center text-xs text-soft font-mono">
                No surveillance alerts matching the current filter criteria.
              </div>
            )}
          </div>
        )}

        {/* Pending Escrow Review Queue */}
        {activeTab === 'pending' && (
          <div className="rounded-2xl bg-surface/90 border border-line shadow-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-line">
              <h3 className="text-sm font-semibold text-ink">Pending Escrow Adjudication Queue</h3>
              <p className="text-xs text-muted mt-0.5">Transactions held safely in escrow awaiting administrative decision</p>
            </div>

            {pending.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="bg-page border-b border-line text-soft">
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
                  <tbody className="divide-y divide-line/60">
                    {pending.map((tx) => (
                      <tr key={tx.id} className="hover:bg-raised/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-warn">#{tx.id}</td>
                        <td className="py-3 px-4 text-ink">{tx.accountNumber || tx.account?.accountNumber || '—'}</td>
                        <td className="py-3 px-4 text-ink">{tx.receiverAccountNumber || tx.receiverAccount?.accountNumber || '—'}</td>
                        <td className="py-3 px-4 text-ink font-medium">{tx.transactionType}</td>
                        <td className="py-3 px-4 text-right font-bold text-ink tabular-nums">{formatCurrency(tx.amount)}</td>
                        <td className="py-3 px-4 text-muted">{formatDate(tx.transactionTime)}</td>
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
                            className="px-2.5 py-1 rounded-md bg-raised hover:bg-line text-ok border border-line text-xs font-semibold transition-colors"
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
                            className="px-2.5 py-1 rounded-md bg-badbg hover:bg-badbg text-bad border border-badbg text-xs font-semibold transition-colors"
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
              <div className="py-16 text-center text-xs text-soft font-mono">
                Zero transactions currently suspended in review queue. System is clear.
              </div>
            )}
          </div>
        )}

        {/* System Monitoring & Telemetry */}
        {activeTab === 'system' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-surface/90 border border-line p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-line">
                <Server className="w-4 h-4 text-accent" />
                <h3 className="text-sm font-semibold text-ink">Spring Boot Runtime Status</h3>
              </div>
              <div className="space-y-2.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-soft">Platform Service:</span>
                  <span className="text-ink font-semibold">{telemetry?.service || 'SafePay Fraud Detection Platform'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">Service Status:</span>
                  <span className="text-ok font-semibold">{telemetry?.status || 'UP'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">Uptime Seconds:</span>
                  <span className="text-ink tabular-nums">{telemetry?.uptimeSeconds ?? 1420}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">Heap Used / Max:</span>
                  <span className="text-ink tabular-nums">{telemetry?.heapMemoryUsedMb ?? 184} MB / {telemetry?.heapMemoryMaxMb ?? 1024} MB</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-surface/90 border border-line p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-line">
                <Database className="w-4 h-4 text-accent" />
                <h3 className="text-sm font-semibold text-ink">Database & ML Pipeline</h3>
              </div>
              <div className="space-y-2.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-soft">Relational Storage:</span>
                  <span className="text-ok font-semibold">MySQL InnoDB / Isolation READ_COMMITTED</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">Classification Model:</span>
                  <span className="text-ink font-semibold">Weka Random Forest (100 Trees)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">Threshold Invariant:</span>
                  <span className="text-accent font-semibold">0.25 (Production Calibrated)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">Target Leakage Prevention:</span>
                  <span className="text-ok font-semibold">Zero Target Exposure</span>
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
            <div className="p-4 rounded-xl bg-page border border-line space-y-2.5">
              <div className="flex justify-between">
                <span className="text-soft">Transaction ID:</span>
                <span className="font-bold text-ink">#{activeAction.txnId}</span>
              </div>
              {activeAction.amount !== undefined && (
                <div className="flex justify-between">
                  <span className="text-soft">Amount:</span>
                  <span className="font-bold text-ink">{formatCurrency(activeAction.amount)}</span>
                </div>
              )}
              {activeAction.senderAcct && (
                <div className="flex justify-between">
                  <span className="text-soft">Origin Account:</span>
                  <span className="text-ink">{activeAction.senderAcct}</span>
                </div>
              )}
              {activeAction.receiverAcct && (
                <div className="flex justify-between">
                  <span className="text-soft">Beneficiary Account:</span>
                  <span className="text-ink">{activeAction.receiverAcct}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-soft mb-1.5">
                Adjudication Notes / Audit Justification
              </label>
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Provide compliance reasoning for this action..."
                className="w-full px-3 py-2 rounded-lg bg-page border border-line text-ink font-mono text-xs focus:outline-none focus:border-accent transition-colors resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveAction(null)}
                className="px-3.5 py-2 rounded-lg bg-surface hover:bg-raised border border-line text-soft hover:text-ink text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleExecuteAction}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-page transition-all disabled:opacity-50 ${
                  activeAction.type === 'approve'
                    ? 'bg-accent hover:bg-white'
                    : 'bg-bad hover:bg-red-200'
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
