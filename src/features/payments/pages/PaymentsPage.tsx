import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Plus, Printer, RotateCcw } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { formatDate, formatDateTime, formatINR, getISTMonthsAgoStartISO, getISTTodayISO } from '@/lib/formatters';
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Payments &amp; Dues
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Collect outstanding balances, print receipts, and audit transaction history.
          </p>
        </div>
        <Button
          onClick={() => {
            setPresetPayable(null);
            setRecordOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Record Payment
        </Button>
      </div>

      {/* Outstanding Dues */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Outstanding Dues</CardTitle>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Non-cancelled memberships with remaining balance
            </p>
          </div>
          {duesQuery.data && duesQuery.data.length > 0 && (
            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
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
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No outstanding balances. All active and expired memberships are settled.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(duesQuery.data ?? []).map((due) => (
                <div
                  key={due.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/members/${due.member_id}`}
                        className="font-semibold text-slate-900 hover:text-orange-600 dark:text-slate-100 dark:hover:text-orange-400"
                      >
                        {due.member_name}
                      </Link>
                      <StatusBadge status={due.payment_status} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {due.member_code} · {due.plan_name} (ends {formatDate(due.end_date)})
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Balance due</p>
                      <p className="text-base font-bold text-orange-600 dark:text-orange-400">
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

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="pay-from" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              From date (IST)
            </label>
            <input
              id="pay-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pay-to" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              To date (IST)
            </label>
            <input
              id="pay-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pay-method" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Method
            </label>
            <select
              id="pay-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as 'all' | PaymentMethod)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="pay-status" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Status
            </label>
            <select
              id="pay-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'all' | PaymentStatus)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="void">Void</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Payment History */}
      {historyQuery.isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : historyQuery.isError ? (
        <ErrorState
          message={getErrorMessage(historyQuery.error)}
          onRetry={() => void historyQuery.refetch()}
        />
      ) : (historyQuery.data ?? []).length === 0 ? (
        <EmptyState
          title="No payments match your filters"
          description="Try widening the date range or resetting method/status filters."
          icon={<CreditCard className="h-6 w-6" />}
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Paid At (IST)</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(historyQuery.data ?? []).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {formatDateTime(p.paid_at)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/members/${p.member_id}`}
                          className="font-medium text-slate-900 hover:text-orange-600 dark:text-slate-100 dark:hover:text-orange-400"
                        >
                          {p.member_name}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {p.member_code}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {p.plan_name}
                      </td>
                      <td className="px-4 py-3">
                        <span className="uppercase text-xs font-medium text-slate-700 dark:text-slate-300">
                          {p.method.replace('_', ' ')}
                        </span>
                        {p.reference_no && (
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {p.reference_no}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                        {p.void_reason && (
                          <p className="mt-0.5 max-w-44 truncate text-[11px] text-rose-600 dark:text-rose-400">
                            {p.void_reason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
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
                              className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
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
          </Card>

          <div className="grid gap-3 md:hidden">
            {(historyQuery.data ?? []).map((p) => (
              <Card key={p.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/members/${p.member_id}`}
                      className="font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {p.member_name}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.plan_name} · {formatDateTime(p.paid_at)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div>
                    <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {formatINR(p.amount)}
                    </p>
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">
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
              </Card>
            ))}
          </div>
        </>
      )}

      <RecordPaymentModal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        presetMembership={presetPayable}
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
