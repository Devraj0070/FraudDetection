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
      <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col justify-between">
        <CustomerNavbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
          <div className="p-8 rounded-2xl bg-[#172F22]/90 border border-[#3D5240] text-center space-y-3">
            <div className="w-8 h-8 rounded-lg bg-[#1F3D2B] border border-[#5B715B] flex items-center justify-center mx-auto animate-pulse">
              <Landmark className="w-4 h-4 text-[#E8DCC4]" />
            </div>
            <p className="text-xs font-mono text-[#D8C8A8]">Loading your account…</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <CustomerNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#3D5240]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" />
              <span className="text-xs font-mono uppercase tracking-wider text-[#D8C8A8]">
                Private Banking Portfolio
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F0E6] font-display">
              Account Overview
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="p-2.5 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-[#D8C8A8] hover:text-[#F5F0E6] transition-colors"
              title="Security & Profile Settings"
            >
              <UserCheck className="w-4 h-4" />
            </button>
            <button
              onClick={fetchDashboardData}
              className="p-2.5 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-[#D8C8A8] hover:text-[#F5F0E6] transition-colors"
              title="Refresh Balance"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <Link
              href="/transfer"
              className="px-4 py-2.5 rounded-lg bg-[#E8DCC4] hover:bg-white text-[#12291D] text-xs font-semibold flex items-center gap-2 transition-all shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Make Transfer</span>
            </Link>
          </div>
        </div>

        {/* Balance & Asset Overview Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Primary Available Balance Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#172F22] to-[#1F3D2B] border border-[#3D5240] p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8DCC4] to-transparent" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[#D8C8A8]">
                Available balance
              </span>
            </div>
            <div className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F0E6] tracking-tight">
              {dashboard ? formatCurrency(dashboard.balance) : '—'}
            </div>
            <p className="text-xs text-[#A9AA9D] mt-3 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
              Current balance on your SafePay account
            </p>
          </div>

          {/* Account details from the dashboard response */}
          <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-6 shadow-lg flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#D8C8A8]">
                Account details
              </span>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A9AA9D]">Account type</span>
                <span className="text-xs text-[#F5F0E6]">{dashboard?.accountType || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A9AA9D]">Account number</span>
                <button
                  onClick={handleCopyAccount}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F5F0E6] hover:text-[#E8DCC4] transition-colors"
                  disabled={!dashboard?.accountNumber}
                  aria-label="Copy account number"
                >
                  <span>{dashboard?.accountNumber || '—'}</span>
                  {copied ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3 text-[#D8C8A8]" />}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A9AA9D]">Status</span>
                <span className="text-xs text-[#F5F0E6]">{dashboard?.accountStatus || '—'}</span>
              </div>
            </div>
            <p className="pt-3 text-[11px] text-[#A9AA9D]">Details provided by your account.</p>
          </div>
        </div>

        {/* Activity Trend & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cash Flow Activity Area Chart */}
          <div className="lg:col-span-8 rounded-2xl bg-[#172F22]/80 border border-[#3D5240] p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#A78BFA]" />
                <h3 className="font-display font-bold text-sm text-[#F5F0E6]">
                  Recent transaction amounts
                </h3>
              </div>
              <span className="text-[11px] text-[#D8C8A8]">Up to 7 recent transactions</span>
            </div>
            {chartData.length > 0 ? <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E8DCC4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#E8DCC4" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#A9AA9D" fontSize={10} tickLine={false} />
                  <YAxis stroke="#A9AA9D" fontSize={10} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#12291D', borderColor: '#3D5240', borderRadius: '8px', color: '#F5F0E6' }}
                    formatter={(value: any) => [formatCurrency(Number(value)), 'Amount']}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#E8DCC4" strokeWidth={2} fillOpacity={1} fill="url(#sandGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div> : <div className="flex h-44 items-center justify-center text-sm text-[#A9AA9D]">Your activity will appear here.</div>}
          </div>

          {/* Quick Banking Navigation */}
          <div className="lg:col-span-4 rounded-2xl bg-[#172F22]/80 border border-[#3D5240] p-6 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-display font-bold text-sm text-[#F5F0E6] mb-1">
                Quick links
              </h3>
              <p className="text-xs text-[#A9AA9D]">Continue where you need to.</p>
            </div>
            <div className="space-y-2">
              <Link
                href="/transfer"
                className="p-3 rounded-xl bg-[#12291D] hover:bg-[#1F3D2B] border border-[#3D5240] flex items-center justify-between text-xs transition-colors group"
              >
                <div className="flex items-center gap-2.5 text-[#F5F0E6]">
                  <Send className="w-3.5 h-3.5 text-[#E8DCC4]" />
                  <span>Send a transfer</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#A9AA9D] group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/transactions"
                className="p-3 rounded-xl bg-[#12291D] hover:bg-[#1F3D2B] border border-[#3D5240] flex items-center justify-between text-xs transition-colors group"
              >
                <div className="flex items-center gap-2.5 text-[#F5F0E6]">
                  <History className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>View activity</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#A9AA9D] group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
            <p className="text-xs leading-5 text-[#A9AA9D]">Review transfer details before submitting.</p>
          </div>
        </div>

        {/* Recent Transactions Table */}
        <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-[#3D5240] pb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#E8DCC4]" />
              <h3 className="font-display font-bold text-base text-[#F5F0E6]">
                Recent Ledger Activity
              </h3>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-mono text-[#A78BFA] hover:text-white flex items-center gap-1 transition-colors"
            >
              <span>View Full Ledger</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs font-mono text-[#D8C8A8]">
              Loading recent activity…
            </div>
          ) : !dashboard?.recentTransactions || dashboard.recentTransactions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs font-mono text-[#D8C8A8]">No transaction ledger entries recorded yet.</p>
              <Link
                href="/transfer"
                className="inline-block px-4 py-2 rounded-lg bg-[#E8DCC4] text-[#12291D] text-xs font-semibold hover:bg-white transition-all"
              >
                Initiate First Transfer
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#3D5240] text-[#D8C8A8] font-mono uppercase text-[10px]">
                    <th className="pb-3 pl-2">Ref</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Recipient</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3 text-right">Amount</th>
                    <th className="pb-3 text-center">Status</th>
                    <th className="pb-3 text-right pr-2">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D5240]/60">
                  {dashboard.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#1F3D2B]/30 transition-colors">
                      <td className="py-3 pl-2 font-bold text-[#F5F0E6]">#{tx.id}</td>
                      <td className="py-3 text-[#D8C8A8]">{tx.transactionType}</td>
                      <td className="py-3 text-[#F5F0E6]">{tx.receiverAccount || tx.receiverAccountNumber || '—'}</td>
                      <td className="py-3 text-[#A9AA9D]">{formatDate(tx.transactionTime)}</td>
                      <td className="py-3 text-right font-bold text-[#F5F0E6]">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 text-center">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3 text-right pr-2">
                        <button
                          onClick={() => handleOpenDetail(tx.id)}
                          className="px-2.5 py-1 rounded bg-[#12291D] hover:bg-[#1F3D2B] border border-[#3D5240] text-[#F5F0E6] text-[11px] transition-colors"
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
          <div className="py-8 text-center text-xs font-mono text-[#D8C8A8]">
            Loading transaction details…
          </div>
        ) : selectedTx ? (
          <div className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#12291D] border border-[#3D5240] space-y-3">
              <div className="flex items-center justify-between border-b border-[#3D5240] pb-2.5">
                <span className="text-[#D8C8A8]">Reference Code</span>
                <span className="font-bold text-[#F5F0E6]">TXN-{selectedTx.transactionId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Settlement Amount</span>
                <span className="text-base font-bold text-[#F5F0E6]">{formatCurrency(selectedTx.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Transfer Rail</span>
                <span className="text-[#F5F0E6]">{selectedTx.transactionType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Clearance Status</span>
                <StatusBadge status={selectedTx.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Settlement Timestamp</span>
                <span className="text-[#A9AA9D]">{formatDate(selectedTx.transactionTime)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#E8DCC4] text-[#12291D] font-semibold text-xs hover:bg-white transition-all"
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
          <div className="p-4 rounded-xl bg-[#12291D] border border-[#3D5240] space-y-2.5">
            <div className="flex justify-between">
              <span className="text-[#D8C8A8]">Username</span>
              <span className="font-bold text-[#F5F0E6]">{user?.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#D8C8A8]">Email</span>
              <span className="text-[#F5F0E6]">{user?.email || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#D8C8A8]">Account number</span>
              <span className="text-[#F5F0E6]">{user?.accountNumber || '—'}</span>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={() => setIsProfileModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#E8DCC4] text-[#12291D] font-semibold text-xs hover:bg-white transition-all"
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
