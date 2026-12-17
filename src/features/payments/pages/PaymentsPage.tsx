import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Plus, Printer, RotateCcw } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { MemberAvatar } from '@/features/members/components/MemberAvatar';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getISTMonthsAgoStartISO,
  getISTTodayISO,
} from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import type { PaymentMethod, PaymentStatus } from '@/types/database';
import {
  RecordPaymentModal,
  type PayableMembershipOption,
} from '../components/RecordPaymentModal';
import { VoidPaymentModal } from '../components/VoidPaymentModal';
import { ReceiptModal, type ReceiptData } from '../components/ReceiptModal';
import {
  useOutstandingDues,
  usePaymentsHistory,
  type PaymentHistoryItem,
} from '../hooks/usePayments';

export default function PaymentsPage() {
  const { isAdmin } = useAuth();

  const [fromDate, setFromDate] = useState(() => getISTMonthsAgoStartISO(1));
  const [toDate, setToDate] = useState(() => getISTTodayISO());
  const [method, setMethod] = useState<'all' | PaymentMethod>('all');
  const [status, setStatus] = useState<'all' | PaymentStatus>('all');

  const [recordOpen, setRecordOpen] = useState(false);
  const [presetPayable, setPresetPayable] = useState<PayableMembershipOption | null>(null);
  const [voidTarget, setVoidTarget] = useState<{
    id: string;
    amount: number;
    member_name: string;
    member_id: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const historyQuery = usePaymentsHistory({ fromDate, toDate, method, status });
  const duesQuery = useOutstandingDues();

  const openReceipt = (p: PaymentHistoryItem) => {
    setReceipt({
      id: p.id,
      member_name: p.member_name,
      member_code: p.member_code,
      plan_name: p.plan_name,
      membership_start: p.membership_start,
      membership_end: p.membership_end,
      amount: p.amount,
      method: p.method,
      reference_no: p.reference_no,
      paid_at: p.paid_at,
      status: p.status,
      void_reason: p.void_reason,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">Fee Ledger</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Payments &amp; Dues
          </h1>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setPresetPayable(null);
            setRecordOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Record Payment
        </Button>
      </div>

      {/* Outstanding Dues */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Outstanding Dues</CardTitle>
            <p className="text-xs text-[var(--text-muted)]">
              Non-cancelled memberships with remaining balance
            </p>
          </div>
          {duesQuery.data && duesQuery.data.length > 0 && (
            <span className="rounded-md border border-[#F2C3B5] bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)] tabular-nums dark:border-[#7C2D12]">
              {duesQuery.data.length} pending
            </span>
          )}
        </CardHeader>
        <CardContent>
          {duesQuery.isLoading ? (
            <TableSkeleton rows={3} columns={4} />
          ) : duesQuery.isError ? (
            <ErrorState
              message={getErrorMessage(duesQuery.error)}
              onRetry={() => void duesQuery.refetch()}
            />
          ) : (duesQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No outstanding balances. All active and expired memberships are settled.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(duesQuery.data ?? []).map((due) => (
                <div
                  key={due.id}
                  className="card-interactive flex flex-col justify-between gap-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/members/${due.member_id}`}
                        className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        <MemberAvatar fullName={due.member_name} photoPath={null} size="sm" />
                        <span className="truncate">{due.member_name}</span>
                      </Link>
                      <StatusBadge status={due.payment_status} />
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      <span className="font-mono-code">{due.member_code}</span> · {due.plan_name}{' '}
                      (ends {formatDate(due.end_date)})
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5">
                    <div>
                      <p className="text-[11px] text-[var(--text-muted)]">Balance due</p>
                      <p className="text-base font-semibold text-[var(--accent)] tabular-nums">
                        {formatINR(due.balance)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        setPresetPayable({
                          id: due.id,
                          member_id: due.member_id,
                          member_name: due.member_name,
                          member_code: due.member_code,
                          plan_name: due.plan_name,
                          balance: due.balance,
                          membership_start: due.start_date,
                          membership_end: due.end_date,
                        });
                        setRecordOpen(true);
                      }}
                    >
                      Collect
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Unified Transaction Ledger Sheet */}
      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="pay-from" className="text-xs font-medium text-[var(--text-secondary)]">
              From date (IST)
            </label>
            <input
              id="pay-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pay-to" className="text-xs font-medium text-[var(--text-secondary)]">
              To date (IST)
            </label>
            <input
              id="pay-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pay-method" className="text-xs font-medium text-[var(--text-secondary)]">
              Method
            </label>
            <select
              id="pay-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as 'all' | PaymentMethod)}
              className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="pay-status" className="text-xs font-medium text-[var(--text-secondary)]">
              Status
            </label>
            <select
              id="pay-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'all' | PaymentStatus)}
              className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="void">Void</option>
            </select>
          </div>
        </div>

        {historyQuery.isLoading ? (
          <div className="p-4">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : historyQuery.isError ? (
          <div className="p-4">
            <ErrorState
              message={getErrorMessage(historyQuery.error)}
              onRetry={() => void historyQuery.refetch()}
            />
          </div>
        ) : (historyQuery.data ?? []).length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No payments match your filters"
              description="Try widening the date range or resetting method/status filters."
              icon={<CreditCard className="h-5 w-5" />}
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5">Paid At (IST)</th>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Plan</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {(historyQuery.data ?? []).map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-[var(--bg-subtle)]">
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatDateTime(p.paid_at)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/members/${p.member_id}`}
                          className="group flex items-center gap-2.5"
                        >
                          <MemberAvatar fullName={p.member_name} photoPath={null} size="sm" />
                          <div>
                            <p className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                              {p.member_name}
                            </p>
                            <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                              {p.member_code}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{p.plan_name}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono-code text-xs font-medium uppercase text-[var(--text-secondary)]">
                          {p.method.replace('_', ' ')}
                        </span>
                        {p.reference_no && (
                          <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                            {p.reference_no}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                        {p.void_reason && (
                          <p className="mt-0.5 max-w-44 truncate text-[11px] text-[#B42318] dark:text-[#FDA29B]">
                            {p.void_reason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatINR(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openReceipt(p)}>
                            <Printer className="h-3.5 w-3.5" />
                            Receipt
                          </Button>
                          {isAdmin && p.status === 'completed' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[#B42318] hover:bg-[#FEF3F2] dark:text-[#FDA29B] dark:hover:bg-[#450A0A]/50"
                              onClick={() =>
                                setVoidTarget({
                                  id: p.id,
                                  amount: p.amount,
                                  member_name: p.member_name,
                                  member_id: p.member_id,
                                })
                              }
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Void
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[var(--border-hairline)] md:hidden">
              {(historyQuery.data ?? []).map((p) => (
                <div key={p.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/members/${p.member_id}`}
                        className="font-semibold text-[var(--text-primary)]"
                      >
                        {p.member_name}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)]">
                        {p.plan_name} · {formatDateTime(p.paid_at)}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                    <div>
                      <p className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatINR(p.amount)}
                      </p>
                      <p className="font-mono-code text-[11px] uppercase text-[var(--text-muted)]">
                        {p.method.replace('_', ' ')}
                        {p.reference_no ? ` · ${p.reference_no}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => openReceipt(p)}>
                        Receipt
                      </Button>
                      {isAdmin && p.status === 'completed' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            setVoidTarget({
                              id: p.id,
                              amount: p.amount,
                              member_name: p.member_name,
                              member_id: p.member_id,
                            })
                          }
                        >
                          Void
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      <RecordPaymentModal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        presetMembership={presetPayable}
        onReceiptReady={(r) => setReceipt(r)}
      />

      <VoidPaymentModal
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        payment={voidTarget}
      />

      <ReceiptModal open={Boolean(receipt)} onClose={() => setReceipt(null)} receipt={receipt} />
    </div>
  );
}
