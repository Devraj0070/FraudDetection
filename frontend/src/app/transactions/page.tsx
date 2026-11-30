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
      <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col justify-between">
        <CustomerNavbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
          <div className="p-8 rounded-2xl bg-[#172F22]/90 border border-[#3D5240] text-center space-y-3">
            <div className="w-8 h-8 rounded-lg bg-[#1F3D2B] border border-[#5B715B] flex items-center justify-center mx-auto animate-pulse">
              <History className="w-4 h-4 text-[#E8DCC4]" />
            </div>
            <p className="text-xs font-mono text-[#D8C8A8]">Retrieving Verified Audit Ledger...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <CustomerNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#3D5240]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" />
              <span className="text-xs font-mono uppercase tracking-wider text-[#D8C8A8]">
                Account activity
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F0E6] font-display">
              Transaction history
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchHistory}
              className="p-2.5 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-[#D8C8A8] hover:text-[#F5F0E6] transition-colors"
              title="Refresh Ledger"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-lg bg-[#172F22] hover:bg-[#1F3D2B] border border-[#3D5240] text-xs font-mono text-[#F5F0E6] flex items-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#E8DCC4]" />
              <span>Export CSV</span>
            </button>
            <Link
              href="/transfer"
              className="px-4 py-2 rounded-lg bg-[#E8DCC4] hover:bg-white text-[#12291D] text-xs font-semibold transition-all shadow-md"
            >
              New Transfer
            </Link>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-[#172F22]/90 border border-[#3D5240] flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A9AA9D]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference or account..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#12291D] border border-[#3D5240] text-xs text-[#F5F0E6] placeholder-[#A9AA9D] focus:outline-none focus:border-[#E8DCC4] transition-colors font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2 text-xs font-mono text-[#D8C8A8]">
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#12291D] border border-[#3D5240] text-xs text-[#F5F0E6] focus:outline-none font-mono"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">Approved</option>
                <option value="PENDING">Pending</option>
                <option value="DECLINED">Declined</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-[#D8C8A8]">
              <span>Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#12291D] border border-[#3D5240] text-xs text-[#F5F0E6] focus:outline-none font-mono"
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
        <div className="rounded-2xl bg-[#172F22]/90 border border-[#3D5240] p-6 shadow-xl space-y-4">
          {loading ? (
            <div className="py-14 text-center text-xs font-mono text-[#D8C8A8]">
              Loading transactions…
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <FileText className="w-8 h-8 text-[#A9AA9D] mx-auto" />
              <p className="text-xs font-mono text-[#D8C8A8]">No transaction entries matched your criteria.</p>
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
                    <th className="pb-3 text-right pr-2">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D5240]/60">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#1F3D2B]/30 transition-colors">
                      <td className="py-3.5 pl-2 font-bold text-[#F5F0E6]">TXN-{tx.id}</td>
                      <td className="py-3.5 text-[#D8C8A8]">{tx.transactionType}</td>
                      <td className="py-3.5 text-[#F5F0E6]">{tx.receiverAccount || tx.receiverAccountNumber || '—'}</td>
                      <td className="py-3.5 text-[#A9AA9D]">{formatDate(tx.transactionTime)}</td>
                      <td className="py-3.5 text-right font-bold text-[#F5F0E6]">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3.5 text-center">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3.5 text-right pr-2">
                        <button
                          onClick={() => handleOpenDetail(tx.id)}
                          className="px-2.5 py-1 rounded bg-[#12291D] hover:bg-[#1F3D2B] border border-[#3D5240] text-[#F5F0E6] text-[11px] transition-colors"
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
                <span className="text-[#D8C8A8]">Amount</span>
                <span className="text-base font-bold text-[#F5F0E6]">{formatCurrency(selectedTx.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Type</span>
                <span className="text-[#F5F0E6]">{selectedTx.transactionType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Status</span>
                <StatusBadge status={selectedTx.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#D8C8A8]">Date</span>
                <span className="text-[#A9AA9D]">{formatDate(selectedTx.transactionTime)}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#172F22] border border-[#3D5240] flex items-center gap-2.5 text-[11px] text-[#D8C8A8]">
              <ShieldCheck className="w-4 h-4 text-[#34D399] shrink-0" />
              <span>Transaction details shown here were returned by SafePay.</span>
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

      <Footer />
    </div>
  );
}
