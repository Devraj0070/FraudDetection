'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { TransactionSummaryDto, TransactionResponse } from '@/lib/types';
import { CustomerNavbar } from '@/components/layout/CustomerNavbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  History,
  Search,
  Filter,
  RefreshCw,
  ChevronRight,
  ArrowUpRight,
  ShieldCheck,
  Download,
  AlertCircle,
  FileText,
} from 'lucide-react';

export default function TransactionsPage() {
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<TransactionSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Detail Modal
  const [selectedTx, setSelectedTx] = useState<TransactionResponse | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.transactions.getHistory();
      setTransactions(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve transaction ledger.');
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
      fetchHistory();
    }
  }, [user, authLoading, router]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesSearch =
        searchTerm.trim() === '' ||
        tx.id.toString().includes(searchTerm.trim()) ||
        (tx.receiverAccount && tx.receiverAccount.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (tx.transactionType && tx.transactionType.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'APPROVED' && (tx.status === 'APPROVED' || tx.status === 'COMPLETED')) ||
        (statusFilter === 'PENDING' && ['PENDING_REVIEW', 'PENDING', 'HOLD', 'ESCROW'].includes(tx.status.toUpperCase())) ||
        (statusFilter === 'DECLINED' && ['DECLINED', 'REJECTED'].includes(tx.status.toUpperCase())) ||
        (statusFilter === 'BLOCKED' && ['BLOCKED', 'RESTRICTED'].includes(tx.status.toUpperCase()));

      const matchesType =
        typeFilter === 'ALL' || tx.transactionType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [transactions, searchTerm, statusFilter, typeFilter]);

  const handleOpenDetail = async (id: number) => {
    setIsModalOpen(true);
    setModalLoading(true);
    try {
      const res = await api.transactions.getById(id);
      setSelectedTx(res);
    } catch {
      const fallback = transactions.find((t) => t.id === id);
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

  const handleExportCSV = () => {
    if (!transactions.length) return;
    const header = 'ID,Type,Counterparty,Amount,Status,Timestamp\n';
    const rows = transactions
      .map(
        (t) =>
          `${t.id},${t.transactionType},${t.receiverAccount || 'N/A'},${t.amount},${t.status},${t.transactionTime}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SafePay-Statement-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-page text-ink flex flex-col justify-between">
        <CustomerNavbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
          <div className="p-8 rounded-2xl bg-surface/90 border border-line text-center space-y-3">
            <div className="w-8 h-8 rounded-lg bg-raised border border-line flex items-center justify-center mx-auto animate-pulse">
              <History className="w-4 h-4 text-accent" />
            </div>
            <p className="text-xs font-mono text-soft">Retrieving Verified Audit Ledger...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page text-ink flex flex-col justify-between selection:bg-accent selection:text-page">
      <CustomerNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-line">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-ok" />
              <span className="text-xs font-mono uppercase tracking-wider text-soft">
                Account activity
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-display">
              Transaction history
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchHistory}
              className="p-2.5 rounded-lg bg-surface hover:bg-raised border border-line text-soft hover:text-ink transition-colors"
              title="Refresh Ledger"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-lg bg-surface hover:bg-raised border border-line text-xs font-mono text-ink flex items-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-accent" />
              <span>Export CSV</span>
            </button>
            <Link
              href="/transfer"
              className="px-4 py-2 rounded-lg bg-accent hover:bg-white text-page text-xs font-semibold transition-all shadow-md"
            >
              New Transfer
            </Link>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-surface/90 border border-line flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference or account..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-page border border-line text-xs text-ink placeholder-muted focus:outline-none focus:border-accent transition-colors font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2 text-xs font-mono text-soft">
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-page border border-line text-xs text-ink focus:outline-none font-mono"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">Approved</option>
                <option value="PENDING">Pending</option>
                <option value="DECLINED">Declined</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-soft">
              <span>Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-page border border-line text-xs text-ink focus:outline-none font-mono"
              >
                <option value="ALL">All Types</option>
                <option value="TRANSFER">Transfer</option>
                <option value="PAYMENT">Payment</option>
                <option value="CASH_OUT">Payout</option>
              </select>
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="rounded-2xl bg-surface/90 border border-line p-6 shadow-xl space-y-4">
          {loading ? (
            <div className="py-14 text-center text-xs font-mono text-soft">
              Loading transactions…
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <FileText className="w-8 h-8 text-muted mx-auto" />
              <p className="text-xs font-mono text-soft">No transaction entries matched your criteria.</p>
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
                    <th className="pb-3 text-right pr-2">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-raised/30 transition-colors">
                      <td className="py-3.5 pl-2 font-bold text-ink">TXN-{tx.id}</td>
                      <td className="py-3.5 text-soft">{tx.transactionType}</td>
                      <td className="py-3.5 text-ink">{tx.receiverAccount || tx.receiverAccountNumber || '—'}</td>
                      <td className="py-3.5 text-muted">{formatDate(tx.transactionTime)}</td>
                      <td className="py-3.5 text-right font-bold text-ink">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3.5 text-center">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3.5 text-right pr-2">
                        <button
                          onClick={() => handleOpenDetail(tx.id)}
                          className="px-2.5 py-1 rounded bg-page hover:bg-raised border border-line text-ink text-[11px] transition-colors"
                        >
                          Details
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

      {/* Transaction Detail Receipt Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Transaction details"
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
                <span className="text-soft">Amount</span>
                <span className="text-base font-bold text-ink">{formatCurrency(selectedTx.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Type</span>
                <span className="text-ink">{selectedTx.transactionType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Status</span>
                <StatusBadge status={selectedTx.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-soft">Date</span>
                <span className="text-muted">{formatDate(selectedTx.transactionTime)}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface border border-line flex items-center gap-2.5 text-[11px] text-soft">
              <ShieldCheck className="w-4 h-4 text-ok shrink-0" />
              <span>Transaction details shown here were returned by SafePay.</span>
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

      <Footer />
    </div>
  );
}
