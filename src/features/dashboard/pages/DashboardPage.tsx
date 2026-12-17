import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CreditCard, LogIn, UserPlus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, Skeleton, TableSkeleton } from '@/components/ui/States';
import { MemberAvatar } from '@/features/members/components/MemberAvatar';
import { MemberFormModal } from '@/features/members/components/MemberFormModal';
import { ReceiptModal, type ReceiptData } from '@/features/payments/components/ReceiptModal';
import { RecordPaymentModal } from '@/features/payments/components/RecordPaymentModal';
import { formatDate, formatDateTime, formatINR, formatMonthYear, formatTime } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { QuickCheckInModal } from '../components/QuickCheckInModal';
import {
  useDashboardStats,
  useExpiringMembershipsList,
  useRecentPaymentsList,
  useSixMonthRevenue,
} from '../hooks/useDashboard';

function formatCompactINR(value: number): string {
  if (value === 0) return '₹0';
  if (value >= 100000) return `₹${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

export default function DashboardPage() {
  const { isAdmin, profile } = useAuth();
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const statsQuery = useDashboardStats();
  const revenueQuery = useSixMonthRevenue(isAdmin);
  const expiringQuery = useExpiringMembershipsList();
  const recentPaymentsQuery = useRecentPaymentsList();

  const stats = statsQuery.data;
  const sixMonthTotal = (revenueQuery.data ?? []).reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="space-y-6">
      {/* Desk Command Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Front Desk Overview
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${
                  statsQuery.isFetching ? 'animate-ping' : 'animate-pulse'
                }`}
                aria-hidden="true"
              />
              {statsQuery.dataUpdatedAt
                ? `Synced ${formatTime(new Date(statsQuery.dataUpdatedAt))}`
                : 'Live'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {profile ? `${profile.full_name} · ` : ''}Ultron Gym daily membership, attendance &amp; fee summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setAddMemberOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" />
            New Member
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCheckInOpen(true)}>
            <LogIn className="h-3.5 w-3.5" />
            Check In
          </Button>
          <Button size="sm" onClick={() => setPaymentOpen(true)}>
            <CreditCard className="h-3.5 w-3.5" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* Main 8 / 4 Operational Layout */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Primary Column */}
        <div className="space-y-6 xl:col-span-8">
          {/* Key Operational Summary Bar */}
          {statsQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="mt-2.5 h-7 w-16" />
                </Card>
              ))}
            </div>
          ) : statsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(statsQuery.error)}
              onRetry={() => void statsQuery.refetch()}
            />
          ) : stats ? (
            <Card className="overflow-hidden">
              <div
                className={`grid grid-cols-2 gap-px bg-[var(--border-hairline)] ${
                  isAdmin && stats.monthly_revenue !== null ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                }`}
              >
                <Link
                  to="/members"
                  className="group flex flex-col justify-between bg-[var(--bg-surface)] p-4 transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Active Members
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-2xl font-semibold text-emerald-300">
                      {stats.active_memberships}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      / {stats.total_members} total
                    </span>
                  </div>
                </Link>

                <Link
                  to="/attendance"
                  className="group flex flex-col justify-between bg-[var(--bg-surface)] p-4 transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Today&apos;s Check-Ins
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                    <span className="text-2xl font-semibold text-[var(--text-primary)]">
                      {stats.todays_check_ins}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">visits</span>
                  </div>
                </Link>

                {isAdmin && stats.monthly_revenue !== null && (
                  <Link
                    to="/reports"
                    className="group flex flex-col justify-between bg-[var(--bg-surface)] p-4 transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        This Month
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatINR(stats.monthly_revenue)}
                    </p>
                  </Link>
                )}

                <Link
                  to="/payments"
                  className="group flex flex-col justify-between bg-[var(--bg-surface)] p-4 transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Pending Dues
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                    <span
                      className={`text-2xl font-semibold ${
                        stats.total_dues > 0 ? 'text-amber-300' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {formatINR(stats.total_dues)}
                    </span>
                    {stats.expiring_in_7_days > 0 && (
                      <span className="text-[11px] font-medium text-amber-300">
                        · {stats.expiring_in_7_days} expiring
                      </span>
                    )}
                  </div>
                </Link>
              </div>
            </Card>
          ) : null}

          {/* Admin 6-Month Revenue Chart */}
          {isAdmin && (
            <Card className="animate-fade-up delay-1">
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>6-Month Revenue</CardTitle>
                  <p className="text-xs text-[var(--text-muted)]">
                    Total {formatINR(sixMonthTotal)} across last 6 IST months
                  </p>
                </div>
                <Link
                  to="/reports"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Full reports →
                </Link>
              </CardHeader>
              <CardContent>
                {revenueQuery.isLoading ? (
                  <TableSkeleton rows={4} columns={3} />
                ) : revenueQuery.isError ? (
                  <ErrorState
                    message={getErrorMessage(revenueQuery.error)}
                    onRetry={() => void revenueQuery.refetch()}
                  />
                ) : (
                  <div className="h-52 w-full sm:h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(revenueQuery.data ?? []).map((d) => ({
                          ...d,
                          label: formatMonthYear(d.month),
                        }))}
                      >
                        <CartesianGrid
                          vertical={false}
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.08)"
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#C5D6DB' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={formatCompactINR}
                          tick={{ fontSize: 11, fill: '#C5D6DB' }}
                          axisLine={false}
                          tickLine={false}
                          width={48}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                          formatter={(value: number) => [formatINR(value), 'Revenue']}
                          contentStyle={{
                            borderRadius: '0.5rem',
                            borderColor: 'rgba(255,255,255,0.2)',
                            backgroundColor: '#032429',
                            color: '#FFFFFF',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="total"
                          fill="#2DD4BF"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={44}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Expiring Renewals */}
          <Card className="animate-fade-up delay-2 overflow-hidden">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Renewals Due (Next 7 Days)</CardTitle>
                <p className="text-xs text-[var(--text-muted)]">
                  Follow up before membership access expires
                </p>
              </div>
              <Link
                to="/members"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                All members
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {expiringQuery.isLoading ? (
                <div className="p-5">
                  <TableSkeleton rows={3} columns={3} />
                </div>
              ) : expiringQuery.isError ? (
                <div className="p-5">
                  <ErrorState
                    message={getErrorMessage(expiringQuery.error)}
                    onRetry={() => void expiringQuery.refetch()}
                  />
                </div>
              ) : (expiringQuery.data ?? []).length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No renewals due this week"
                    description="All active memberships have more than 7 days remaining."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {(expiringQuery.data ?? []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <MemberAvatar fullName={item.member_name} photoPath={null} size="sm" />
                        <div className="min-w-0">
                          <Link
                            to={`/members/${item.member_id}`}
                            className="truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {item.member_name}
                          </Link>
                          <p className="text-xs text-[var(--text-muted)] tabular-nums">
                            {item.plan_name} · Ends {formatDate(item.end_date)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <StatusBadge status={item.status} />
                        <Link
                          to={`/members/${item.member_id}`}
                          className="rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-white hover:text-[#032030]"
                        >
                          Renew
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Activity Column: Recent Collections */}
        <div className="xl:col-span-4">
          <Card className="animate-fade-up delay-2 overflow-hidden">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Collections</CardTitle>
                <p className="text-xs text-[var(--text-muted)]">Latest completed fee entries</p>
              </div>
              <Link
                to="/payments"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Full ledger
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentPaymentsQuery.isLoading ? (
                <div className="p-5">
                  <TableSkeleton rows={5} columns={3} />
                </div>
              ) : recentPaymentsQuery.isError ? (
                <div className="p-5">
                  <ErrorState
                    message={getErrorMessage(recentPaymentsQuery.error)}
                    onRetry={() => void recentPaymentsQuery.refetch()}
                  />
                </div>
              ) : (recentPaymentsQuery.data ?? []).length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No payments recorded yet"
                    description="Completed payments will show up here."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {(recentPaymentsQuery.data ?? []).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <MemberAvatar fullName={p.member_name} photoPath={null} size="sm" />
                        <div className="min-w-0">
                          <Link
                            to={`/members/${p.member_id}`}
                            className="truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {p.member_name}
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                            <span className="rounded bg-white/10 px-1.5 py-0.2 font-mono-code uppercase text-[var(--text-secondary)]">
                              {p.method.replace('_', ' ')}
                            </span>
                            <span>{p.plan_name}</span>
                            <span>· {formatDateTime(p.paid_at)}</span>
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-emerald-300 tabular-nums">
                        {formatINR(p.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <MemberFormModal open={addMemberOpen} onClose={() => setAddMemberOpen(false)} />
      <QuickCheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} />
      <RecordPaymentModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        onReceiptReady={(r) => setReceipt(r)}
      />
      <ReceiptModal open={Boolean(receipt)} onClose={() => setReceipt(null)} receipt={receipt} />
    </div>
  );
}
