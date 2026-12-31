'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { DashboardResponse, TransactionResponse } from '@/lib/types';
import { CustomerNavbar } from '@/components/layout/CustomerNavbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  Landmark,
  Send,
  RefreshCw,
  CreditCard,
  History,
  Copy,
  Check,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
  ShieldCheck,
  UserCheck,
  KeyRound,
  Wallet,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

export default function CustomerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [selectedTx, setSelectedTx] = useState<TransactionResponse | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const router = useRouter();

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.dashboard.get();
      setDashboard(data);
    } catch (err: any) {
      setError(err.message || 'Unable to retrieve account details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      fetchDashboardData();
    }
  }, [user, authLoading, router]);

  const handleCopyAccount = () => {
    if (dashboard?.accountNumber) {
      navigator.clipboard.writeText(dashboard.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenDetail = async (id: number) => {
    setIsModalOpen(true);
    setModalLoading(true);
    try {
      const res = await api.transactions.getById(id);
      setSelectedTx(res);
    } catch {
      const fallback = dashboard?.recentTransactions.find((t) => t.id === id);
      if (fallback) {
        setSelectedTx({
          success: true,
          message: 'Historical transaction receipt',
          transactionId: fallback.id,
          amount: fallback.amount,
          transactionType: fallback.transactionType,
          status: fallback.status,
          transactionTime: fallback.transactionTime,
          detectionReason: null,
          riskAssessment: 'LOW',
          fraudProbability: null,
          newBalance: null,
        });
      } else {
        setSelectedTx(null);
      }
    } finally {
      setModalLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (!dashboard?.recentTransactions?.length) return [];
    return dashboard.recentTransactions
      .slice(-7)
      .map((tx) => ({
        name: `#${tx.id}`,
        amount: Number(tx.amount) || 0,
      }));
  }, [dashboard]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-page text-ink flex flex-col justify-between">
        <CustomerNavbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
          <div className="p-8 rounded-2xl bg-surface/90 border border-line text-center space-y-3">
            <div className="w-8 h-8 rounded-lg bg-raised border border-line flex items-center justify-center mx-auto animate-pulse">
              <Landmark className="w-4 h-4 text-accent" />
            </div>
            <p className="text-xs font-mono text-soft">Loading your account…</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page text-ink flex flex-col justify-between selection:bg-accent selection:text-page">
      <CustomerNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-line">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-ok" />
              <span className="text-xs font-mono uppercase tracking-wider text-soft">
                Private Banking Portfolio
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-display">
              Account Overview
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="p-2.5 rounded-lg bg-surface hover:bg-raised border border-line text-soft hover:text-ink transition-colors"
              title="Security & Profile Settings"
            >
              <UserCheck className="w-4 h-4" />
            </button>
            <button
              onClick={fetchDashboardData}
              className="p-2.5 rounded-lg bg-surface hover:bg-raised border border-line text-soft hover:text-ink transition-colors"
              title="Refresh Balance"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <Link
              href="/transfer"
              className="px-4 py-2.5 rounded-lg bg-accent hover:bg-white text-page text-xs font-semibold flex items-center gap-2 transition-all shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Make Transfer</span>
            </Link>
          </div>
        </div>

        {/* Balance & Asset Overview Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Primary Available Balance Card */}
          <div className="rounded-2xl bg-gradient-to-br from-surface to-raised border border-line p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-soft">
                Available balance
              </span>
            </div>
            <div className="font-display font-extrabold text-3xl sm:text-4xl text-ink tracking-tight">
              {dashboard ? formatCurrency(dashboard.balance) : '—'}
            </div>
            <p className="text-xs text-muted mt-3 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-ok" />
              Current balance on your SafePay account
            </p>
          </div>

          {/* Account details from the dashboard response */}
          <div className="rounded-2xl bg-surface/90 border border-line p-6 shadow-lg flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-soft">
                Account details
              </span>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Account type</span>
                <span className="text-xs text-ink">{dashboard?.accountType || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Account number</span>
                <button
                  onClick={handleCopyAccount}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-ink hover:text-accent transition-colors"
                  disabled={!dashboard?.accountNumber}
                  aria-label="Copy account number"
                >
                  <span>{dashboard?.accountNumber || '—'}</span>
                  {copied ? <Check className="w-3 h-3 text-ok" /> : <Copy className="w-3 h-3 text-soft" />}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Status</span>
                <span className="text-xs text-ink">{dashboard?.accountStatus || '—'}</span>
              </div>
            </div>
            <p className="pt-3 text-[11px] text-muted">Details provided by your account.</p>
          </div>
        </div>

        {/* Activity Trend & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cash Flow Activity Area Chart */}
          <div className="lg:col-span-8 rounded-2xl bg-surface/80 border border-line p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <h3 className="font-display font-bold text-sm text-ink">
                  Recent transaction amounts
                </h3>
              </div>
              <span className="text-[11px] text-soft">Up to 7 recent transactions</span>
            </div>
            {chartData.length > 0 ? <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgb(var(--accent))" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="rgb(var(--accent))" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="rgb(var(--muted))" fontSize={10} tickLine={false} />
                  <YAxis stroke="rgb(var(--muted))" fontSize={10} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'rgb(var(--surface))', borderColor: 'rgb(var(--line))', borderRadius: '8px', color: 'rgb(var(--ink))' }}
                    formatter={(value: any) => [formatCurrency(Number(value)), 'Amount']}
                  />
                  <Area type="monotone" dataKey="amount" stroke="rgb(var(--accent))" strokeWidth={2} fillOpacity={1} fill="url(#sandGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div> : <div className="flex h-44 items-center justify-center text-sm text-muted">Your activity will appear here.</div>}
          </div>

          {/* Quick Banking Navigation */}
          <div className="lg:col-span-4 rounded-2xl bg-surface/80 border border-line p-6 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-display font-bold text-sm text-ink mb-1">
                Quick links
              </h3>
              <p className="text-xs text-muted">Continue where you need to.</p>
            </div>
            <div className="space-y-2">
              <Link
                href="/transfer"
                className="p-3 rounded-xl bg-page hover:bg-raised border border-line flex items-center justify-between text-xs transition-colors group"
              >
                <div className="flex items-center gap-2.5 text-ink">
                  <Send className="w-3.5 h-3.5 text-accent" />
                  <span>Send a transfer</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-muted group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/transactions"
                className="p-3 rounded-xl bg-page hover:bg-raised border border-line flex items-center justify-between text-xs transition-colors group"
              >
                <div className="flex items-center gap-2.5 text-ink">
                  <History className="w-3.5 h-3.5 text-accent" />
                  <span>View activity</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-muted group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
            <p className="text-xs leading-5 text-muted">Review transfer details before submitting.</p>
          </div>
        </div>

        {/* Recent Transactions Table */}
        <div className="rounded-2xl bg-surface/90 border border-line p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-accent" />
              <h3 className="font-display font-bold text-base text-ink">
                Recent Ledger Activity
              </h3>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-mono text-accent hover:text-page flex items-center gap-1 transition-colors"
            >
              <span>View Full Ledger</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs font-mono text-soft">
              Loading recent activity…
            </div>
          ) : !dashboard?.recentTransactions || dashboard.recentTransactions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs font-mono text-soft">No transaction ledger entries recorded yet.</p>
              <Link
                href="/transfer"
                className="inline-block px-4 py-2 rounded-lg bg-accent text-page text-xs font-semibold hover:bg-white transition-all"
              >
                Initiate First Transfer
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-soft font-mono uppercase text-[10px]">
                    <th className="pb-3 pl-2">Ref</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Recipient</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3 text-right">Amount</th>
                    <th className="pb-3 text-center">Status</th>
                    <th className="pb-3 text-right pr-2">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {dashboard.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-raised/30 transition-colors">
                      <td className="py-3 pl-2 font-bold text-ink">#{tx.id}</td>
                      <td className="py-3 text-soft">{tx.transactionType}</td>
                      <td className="py-3 text-ink">{tx.receiverAccount || tx.receiverAccountNumber || '—'}</td>
                      <td className="py-3 text-muted">{formatDate(tx.transactionTime)}</td>
                      <td className="py-3 text-right font-bold text-ink">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 text-center">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3 text-right pr-2">
                        <button
                          onClick={() => handleOpenDetail(tx.id)}
                          className="px-2.5 py-1 rounded bg-page hover:bg-raised border border-line text-ink text-[11px] transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Clean Banking Transaction Receipt Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Transaction Record"
        description="Details returned for this transaction."
      >
        {modalLoading ? (
          <div className="py-8 text-center text-xs font-mono text-soft">
            Loading transaction details…
          </div>
        ) : selectedTx ? (
          <div className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-page border border-line space-y-3">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <span className="text-soft">Reference Code</span>
                <span className="font-bold text-ink">TXN-{selectedTx.transactionId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Settlement Amount</span>
                <span className="text-base font-bold text-ink">{formatCurrency(selectedTx.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Transfer Rail</span>
                <span className="text-ink">{selectedTx.transactionType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Clearance Status</span>
                <StatusBadge status={selectedTx.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Settlement Timestamp</span>
                <span className="text-muted">{formatDate(selectedTx.transactionTime)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-accent text-page font-semibold text-xs hover:bg-white transition-all"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Profile & Security Modal */}
      <Modal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        title="Account details"
        description="Information associated with your account."
      >
        <div className="space-y-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-page border border-line space-y-2.5">
            <div className="flex justify-between">
              <span className="text-soft">Username</span>
              <span className="font-bold text-ink">{user?.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-soft">Email</span>
              <span className="text-ink">{user?.email || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-soft">Account number</span>
              <span className="text-ink">{user?.accountNumber || '—'}</span>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={() => setIsProfileModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-accent text-page font-semibold text-xs hover:bg-white transition-all"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      <Footer />
    </div>
  );
}
