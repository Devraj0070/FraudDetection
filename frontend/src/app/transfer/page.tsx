'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { DashboardResponse, TransactionResponse, TransactionType } from '@/lib/types';
import { CustomerNavbar } from '@/components/layout/CustomerNavbar';
import { Footer } from '@/components/layout/Footer';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  Send,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  Wallet,
  ArrowRight,
  Building2,
  Globe2,
  Lock,
} from 'lucide-react';

export default function TransferPage() {
  const { user, loading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [receiverAccount, setReceiverAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [transactionType, setTransactionType] = useState<TransactionType>('TRANSFER');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TransactionResponse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      api.dashboard.get().then((data) => setDashboard(data)).catch(() => {});
    }
  }, [user, authLoading, router]);

  const handlePresetAmount = (val: number) => {
    setAmount(val.toString());
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please specify a valid transfer amount.');
      return;
    }
    if (!receiverAccount.trim()) {
      setError('Please provide the recipient account number.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.transactions.create({
        receiverAccountNumber: receiverAccount.trim(),
        amount: numericAmount,
        transactionType,
      });
      setResult(res);
      setIsModalOpen(true);
      // Refresh available balance
      api.dashboard.get().then((data) => setDashboard(data)).catch(() => {});
    } catch (err: any) {
      setError(err.message || 'The transfer could not be submitted. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col justify-between">
        <CustomerNavbar />
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
          <div className="p-8 rounded-2xl bg-[#172F22]/90 border border-[#3D5240] text-center space-y-3">
            <div className="w-8 h-8 rounded-lg bg-[#1F3D2B] border border-[#5B715B] flex items-center justify-center mx-auto animate-pulse">
              <Lock className="w-4 h-4 text-[#E8DCC4]" />
            </div>
            <p className="text-xs font-mono text-[#D8C8A8]">Checking your account…</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <CustomerNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="pb-4 border-b border-[#3D5240] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" />
              <span className="text-xs font-mono uppercase tracking-wider text-[#D8C8A8]">
                Payments
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F0E6] font-display">
              Send a transfer
            </h1>
          </div>
          <Link
            href="/dashboard"
            className="px-3 py-1.5 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-xs font-mono text-[#D8C8A8] hover:text-[#F5F0E6] transition-colors"
          >
            &larr; Back to Overview
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Transfer Input Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-6 sm:p-8 backdrop-blur-xl shadow-xl space-y-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#8B5CF6] to-transparent" />

              {/* Available Balance Quick Display */}
              <div className="p-4 rounded-xl bg-[#12291D] border border-[#3D5240] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Wallet className="w-4 h-4 text-[#A78BFA]" />
                <span className="text-xs text-[#D8C8A8]">Available balance</span>
                </div>
                <span className="font-display font-bold text-sm text-[#F5F0E6]">
                  {dashboard ? formatCurrency(dashboard.balance) : '—'}
                </span>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="p-3.5 rounded-xl bg-[#451B1D]/80 border border-[#7F2B30] text-[#FCA5A5] text-xs flex items-start gap-2.5 font-mono">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Transfer Rail / Type Selector */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#D8C8A8] mb-2">
                    Transfer Channel / Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'TRANSFER', label: 'Transfer' },
                      { id: 'PAYMENT', label: 'Payment' },
                      { id: 'CASH_OUT', label: 'Cash out' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTransactionType(t.id as TransactionType)}
                        className={`py-2 px-3 rounded-lg text-xs font-mono transition-all border ${
                          transactionType === t.id
                            ? 'bg-[#1F3D2B] border-[#E8DCC4] text-[#F5F0E6]'
                            : 'bg-[#12291D] border-[#3D5240] text-[#D8C8A8] hover:border-[#5B715B]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recipient Account */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#D8C8A8] mb-1.5">
                    Recipient account
                  </label>
                  <input
                    type="text"
                    value={receiverAccount}
                    onChange={(e) => setReceiverAccount(e.target.value)}
                    placeholder="Enter recipient account number"
                    required
                    className="w-full px-4 py-2.5 rounded-lg bg-[#12291D] border border-[#3D5240] text-[#F5F0E6] font-mono text-sm placeholder-[#A9AA9D] focus:outline-none focus:border-[#E8DCC4] transition-colors"
                  />
                </div>

                {/* Amount Input with Fast Presets */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#D8C8A8] mb-1.5">
                    Amount (INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-base text-[#D8C8A8]">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                      className="w-full pl-8 pr-4 py-2.5 rounded-lg bg-[#12291D] border border-[#3D5240] text-[#F5F0E6] font-mono text-base font-bold placeholder-[#A9AA9D] focus:outline-none focus:border-[#E8DCC4] transition-colors"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {[250, 1000, 5000, 15000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handlePresetAmount(val)}
                        className="px-2.5 py-1 rounded bg-[#12291D] hover:bg-[#1F3D2B] border border-[#3D5240] text-[11px] font-mono text-[#D8C8A8] hover:text-[#F5F0E6] transition-colors"
                      >
                        +${val.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 rounded-lg bg-[#E8DCC4] hover:bg-white text-[#12291D] font-semibold text-sm transition-all shadow-lg shadow-black/30 flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2 font-mono text-xs">
                      <span className="w-3 h-3 rounded-full border-2 border-[#12291D] border-t-transparent animate-spin" />
                      Submitting transfer…
                    </span>
                  ) : (
                    <>
                      <span>Send transfer</span>
                      <ArrowRight className="w-4 h-4 text-[#12291D] group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Transfer review guidance */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#172F22]/80 border border-[#3D5240] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#34D399]" />
                <h3 className="font-display font-bold text-sm text-[#F5F0E6]">
                  Before you send
                </h3>
              </div>
              <p className="text-xs text-[#D8C8A8] leading-relaxed">
                Check the recipient and amount carefully. The transfer request is submitted to SafePay for processing, and its current status is shown in your activity.
              </p>

              <div className="space-y-3 border-t border-[#3D5240] pt-4 text-sm text-[#D8C8A8]">
                <p className="flex items-start gap-3"><span className="font-mono text-xs text-[#8B5CF6]">01</span><span>Confirm the recipient account.</span></p>
                <p className="flex items-start gap-3"><span className="font-mono text-xs text-[#8B5CF6]">02</span><span>Review the amount before submission.</span></p>
                <p className="flex items-start gap-3"><span className="font-mono text-xs text-[#8B5CF6]">03</span><span>Check the resulting status in activity.</span></p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Settlement Result Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          if (result?.success) {
            router.push('/dashboard');
          }
        }}
        title="Transfer details"
        description="The response received for your transfer."
      >
        {result && (
          <div className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#12291D] border border-[#3D5240] space-y-3">
              <div className="flex items-center justify-between border-b border-[#3D5240] pb-2.5">
                <span className="text-[#D8C8A8]">Reference Code</span>
                <span className="font-bold text-[#F5F0E6]">TXN-{result.transactionId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Dispatched Amount</span>
                <span className="text-base font-bold text-[#F5F0E6]">{formatCurrency(result.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Clearance Status</span>
                <StatusBadge status={result.status} />
              </div>
              {result.newBalance !== null && (
                <div className="flex items-center justify-between">
                  <span className="text-[#D8C8A8]">Updated Account Balance</span>
                  <span className="font-bold text-[#34D399]">{formatCurrency(result.newBalance)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Settlement Timestamp</span>
                <span className="text-[#A9AA9D]">{formatDate(result.transactionTime)}</span>
              </div>
            </div>

            <p className="text-xs text-[#D8C8A8] leading-relaxed">
              {result.message || 'Transaction executed and committed to SafePay private ledger.'}
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  router.push('/dashboard');
                }}
                className="px-4 py-2 rounded-lg bg-[#E8DCC4] text-[#12291D] font-semibold text-xs hover:bg-white transition-all"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Footer />
    </div>
  );
}
