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
import { MemberFormModal } from '@/features/members/components/MemberFormModal';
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

export default function DashboardPage() {
  const { isAdmin, profile } = useAuth();
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const statsQuery = useDashboardStats();
  const revenueQuery = useSixMonthRevenue(isAdmin);
  const expiringQuery = useExpiringMembershipsList();
  const recentPaymentsQuery = useRecentPaymentsList();

  const stats = statsQuery.data;

  const metricStrip = stats
    ? [
        {
          label: 'Total Members',
          value: String(stats.total_members),
          sub: 'Registered profiles',
          tone: 'text-[var(--text-primary)]',
          to: '/members',
        },
        {
          label: 'Active Plans',
          value: String(stats.active_memberships),
          sub: 'Current access',
          tone: 'text-[#027A48] dark:text-[#6CE9A6]',
          to: '/members',
        },
        {
          label: 'Expiring (7d)',
          value: String(stats.expiring_in_7_days),
          sub: 'Needs renewal',
          tone: stats.expiring_in_7_days > 0 ? 'text-[#B54708] dark:text-[#FEC84B]' : 'text-[var(--text-primary)]',
          to: '/members',
        },
        {
          label: "Today's Check-Ins",
          value: String(stats.todays_check_ins),
          sub: 'IST floor visits',
          tone: 'text-[var(--text-primary)]',
          to: '/attendance',
        },
        ...(isAdmin && stats.monthly_revenue !== null
          ? [
              {
                label: 'Month Revenue',
                value: formatINR(stats.monthly_revenue),
                sub: 'Completed INR',
                tone: 'text-[var(--text-primary)]',
                to: '/reports',
              },
            ]
          : []),
        {
          label: 'Outstanding Dues',
          value: formatINR(stats.total_dues),
          sub: 'Pending balances',
          tone: stats.total_dues > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]',
          to: '/payments',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header & Front-Desk Actions */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {profile ? `Signed in as ${profile.full_name}` : 'Operations Desk'}
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${
                  statsQuery.isFetching ? 'animate-ping' : 'animate-pulse'
                }`}
                aria-hidden="true"
              />
              {statsQuery.dataUpdatedAt
                ? `Live · Synced ${formatTime(new Date(statsQuery.dataUpdatedAt))}`
                : 'Live'}
            </span>
          </div>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setAddMemberOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" />
            Add Member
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

      {/* Unified Metric Ledger Strip */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: isAdmin ? 6 : 5 }).map((_, i) => (
            <div key={i} className="bg-[#02272D] p-3.5 sm:p-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-2.5 h-6 w-16" />
              <Skeleton className="mt-2 h-3 w-24" />
            </div>
          ))}
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(statsQuery.error)}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div
          className={`grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-3 ${
            metricStrip.length === 6 ? 'xl:grid-cols-6' : 'xl:grid-cols-5'
          }`}
        >
          {metricStrip.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="group flex flex-col justify-between bg-[#02272D] p-3.5 transition-colors hover:bg-[#043138] sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--text-muted)] sm:text-xs">
                  {item.label}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              </div>
              <p className={`mt-1.5 text-lg font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-xl ${item.tone}`}>
                {item.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{item.sub}</p>
            </Link>
          ))}
        </div>
      )}

      {/* Main Asymmetric Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {isAdmin && (
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>6-Month Revenue</CardTitle>
                  <p className="text-xs text-[var(--text-muted)]">
                    Completed INR collections grouped by IST month
                  </p>
                </div>
                <Link
                  to="/reports"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Open reports →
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
                          stroke="rgba(255,255,255,0.10)"
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#C5D6DB' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#C5D6DB' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                          formatter={(value: number) => [formatINR(value), 'Revenue']}
                          contentStyle={{
                            borderRadius: '0.5rem',
                            borderColor: 'rgba(255,255,255,0.2)',
                            backgroundColor: '#032429',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="total"
                          fill="#2DD4BF"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={42}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Expiring Memberships */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Expiring in Next 7 Days</CardTitle>
                <p className="text-xs text-[var(--text-muted)]">
                  Members due for renewal before access lapses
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
                  <TableSkeleton rows={4} columns={3} />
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
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--bg-subtle)]"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/members/${item.member_id}`}
                          className="truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          {item.member_name}
                        </Link>
                        <p className="text-xs text-[var(--text-muted)]">
                          {item.plan_name} · Ends {formatDate(item.end_date)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <StatusBadge status={item.status} />
                        <Link
                          to={`/members/${item.member_id}`}
                          className="rounded border border-[var(--border-hairline)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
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

        {/* Right Ledger: Recent Collections */}
        <div className="lg:col-span-5">
          <Card>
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
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--bg-subtle)]"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/members/${p.member_id}`}
                          className="truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          {p.member_name}
                        </Link>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {p.plan_name} ·{' '}
                          <span className="font-mono-code uppercase">{p.method.replace('_', ' ')}</span>{' '}
                          · {formatDateTime(p.paid_at)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-[#027A48] tabular-nums dark:text-[#6CE9A6]">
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
      <RecordPaymentModal open={paymentOpen} onClose={() => setPaymentOpen(false)} />
    </div>
  );
}
