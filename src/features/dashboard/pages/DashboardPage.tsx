import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CalendarCheck,
  CreditCard,
  IndianRupee,
  LogIn,
  UserPlus,
  Users,
} from 'lucide-react';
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
import { CardGridSkeleton, EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { MemberFormModal } from '@/features/members/components/MemberFormModal';
import { RecordPaymentModal } from '@/features/payments/components/RecordPaymentModal';
import { formatDate, formatDateTime, formatINR, formatMonthYear } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { QuickCheckInModal } from '../components/QuickCheckInModal';
import {
  useDashboardStats,
  useExpiringMembershipsList,
  useRecentPaymentsList,
  useSixMonthRevenue,
} from '../hooks/useDashboard';

export default function DashboardPage() {
  const { isAdmin } = useAuth();
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const statsQuery = useDashboardStats();
  const revenueQuery = useSixMonthRevenue(isAdmin);
  const expiringQuery = useExpiringMembershipsList();
  const recentPaymentsQuery = useRecentPaymentsList();

  const stats = statsQuery.data;

  const kpiCards = stats
    ? [
        {
          label: 'Total Members',
          value: String(stats.total_members),
          icon: Users,
          tone: 'text-slate-900 dark:text-slate-100',
          to: '/members',
        },
        {
          label: 'Active Memberships',
          value: String(stats.active_memberships),
          icon: Activity,
          tone: 'text-emerald-600 dark:text-emerald-400',
          to: '/members',
        },
        {
          label: 'Expiring in 7 Days',
          value: String(stats.expiring_in_7_days),
          icon: AlertCircle,
          tone: 'text-amber-600 dark:text-amber-400',
          to: '/members',
        },
        {
          label: "Today's Check-Ins",
          value: String(stats.todays_check_ins),
          icon: CalendarCheck,
          tone: 'text-sky-600 dark:text-sky-400',
          to: '/attendance',
        },
        ...(isAdmin && stats.monthly_revenue !== null
          ? [
              {
                label: 'This Month Revenue',
                value: formatINR(stats.monthly_revenue),
                icon: IndianRupee,
                tone: 'text-orange-600 dark:text-orange-400',
                to: '/reports',
              },
            ]
          : []),
        {
          label: 'Total Dues',
          value: formatINR(stats.total_dues),
          icon: CreditCard,
          tone: 'text-rose-600 dark:text-rose-400',
          to: '/payments',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Daily gym operations, renewals, and fee collections.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAddMemberOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add Member
          </Button>
          <Button variant="outline" onClick={() => setCheckInOpen(true)}>
            <LogIn className="h-4 w-4" />
            Check In
          </Button>
          <Button onClick={() => setPaymentOpen(true)}>
            <CreditCard className="h-4 w-4" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      {statsQuery.isLoading ? (
        <CardGridSkeleton count={isAdmin ? 6 : 5} />
      ) : statsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(statsQuery.error)}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.label} to={card.to} className="group block">
                <Card className="p-5 transition-colors group-hover:border-orange-300 dark:group-hover:border-orange-700">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  </div>
                  <p className={`mt-2 text-2xl font-bold tracking-tight ${card.tone}`}>
                    {card.value}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Admin 6-month revenue chart */}
      {isAdmin && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>6-Month Revenue (INR)</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed payments grouped by IST month
              </p>
            </div>
            <Link
              to="/reports"
              className="text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"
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
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={(revenueQuery.data ?? []).map((d) => ({
                      ...d,
                      label: formatMonthYear(d.month),
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip
                      formatter={(value: number) => [formatINR(value), 'Revenue']}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        borderColor: '#e2e8f0',
                      }}
                    />
                    <Bar dataKey="total" fill="#ea580c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Lists: Expiring Memberships & Recent Payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Expiring Soon (Next 7 Days)</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reach out to renew before access expires
              </p>
            </div>
            <Link
              to="/members"
              className="text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {expiringQuery.isLoading ? (
              <TableSkeleton rows={4} columns={3} />
            ) : expiringQuery.isError ? (
              <ErrorState
                message={getErrorMessage(expiringQuery.error)}
                onRetry={() => void expiringQuery.refetch()}
              />
            ) : (expiringQuery.data ?? []).length === 0 ? (
              <EmptyState
                title="No memberships expiring soon"
                description="All active memberships have more than 7 days remaining."
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(expiringQuery.data ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/members/${item.member_id}`}
                        className="truncate text-sm font-medium text-slate-900 hover:text-orange-600 dark:text-slate-100 dark:hover:text-orange-400"
                      >
                        {item.member_name}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.plan_name} · Ends {formatDate(item.end_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      <Link
                        to={`/members/${item.member_id}`}
                        className="text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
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

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Payments</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest completed collections
              </p>
            </div>
            <Link
              to="/payments"
              className="text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentPaymentsQuery.isLoading ? (
              <TableSkeleton rows={4} columns={3} />
            ) : recentPaymentsQuery.isError ? (
              <ErrorState
                message={getErrorMessage(recentPaymentsQuery.error)}
                onRetry={() => void recentPaymentsQuery.refetch()}
              />
            ) : (recentPaymentsQuery.data ?? []).length === 0 ? (
              <EmptyState
                title="No payments recorded yet"
                description="Completed payments will show up here."
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(recentPaymentsQuery.data ?? []).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/members/${p.member_id}`}
                        className="truncate text-sm font-medium text-slate-900 hover:text-orange-600 dark:text-slate-100 dark:hover:text-orange-400"
                      >
                        {p.member_name}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.plan_name} · {p.method.toUpperCase()} · {formatDateTime(p.paid_at)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatINR(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <MemberFormModal open={addMemberOpen} onClose={() => setAddMemberOpen(false)} />
      <QuickCheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} />
      <RecordPaymentModal open={paymentOpen} onClose={() => setPaymentOpen(false)} />
    </div>
  );
}
