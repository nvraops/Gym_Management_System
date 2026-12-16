import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { MemberAvatar } from '@/features/members/components/MemberAvatar';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { downloadCsv } from '@/lib/csv';
import {
  formatDate,
  formatINR,
  formatMonthYear,
  getISTMonthsAgoStartISO,
  getISTTodayISO,
} from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';

type ReportTab = 'memberships' | 'attendance' | 'revenue';

function formatCompactINR(value: number): string {
  if (value === 0) return '₹0';
  if (value >= 100000) return `₹${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

export default function ReportsPage() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState<ReportTab>('memberships');
  const [fromDate, setFromDate] = useState(() => getISTMonthsAgoStartISO(5));
  const [toDate, setToDate] = useState(() => getISTTodayISO());

  const membershipsQuery = useQuery({
    queryKey: [...queryKeys.reportsMemberships, fromDate, toDate],
    enabled: tab === 'memberships',
    queryFn: async () => {
      let query = supabase
        .from('v_memberships')
        .select('*')
        .order('start_date', { ascending: false });
      if (fromDate) query = query.gte('start_date', fromDate);
      if (toDate) query = query.lte('start_date', toDate);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const attendanceQuery = useQuery({
    queryKey: queryKeys.reportsAttendance(fromDate, toDate),
    enabled: tab === 'attendance' && Boolean(fromDate && toDate && fromDate <= toDate),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_attendance_report', {
        p_from: fromDate,
        p_to: toDate,
      });
      if (error) throw error;
      return data.map((row) => ({
        day: row.day,
        visits: row.visits,
        unique_members: row.unique_members,
      }));
    },
  });

  const revenueQuery = useQuery({
    queryKey: queryKeys.reportsRevenue(fromDate, toDate),
    enabled: isAdmin && tab === 'revenue' && Boolean(fromDate && toDate && fromDate <= toDate),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_revenue_report', {
        p_from: fromDate,
        p_to: toDate,
      });
      if (error) throw error;
      return data.map((row) => ({
        month: row.month,
        total: row.total,
        payment_count: row.payment_count,
      }));
    },
  });

  const membershipStatusSummary = useMemo(() => {
    const rows = membershipsQuery.data ?? [];
    const counts = new Map<string, number>();
    for (const r of rows) {
      counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
    }
    return ['active', 'expiring', 'upcoming', 'expired', 'cancelled'].map((status) => ({
      status,
      count: counts.get(status) ?? 0,
    }));
  }, [membershipsQuery.data]);

  const handleExportCsv = () => {
    if (tab === 'memberships') {
      const rows = membershipsQuery.data ?? [];
      downloadCsv(
        `memberships-report-${fromDate}-to-${toDate}.csv`,
        [
          'Member Code',
          'Member Name',
          'Plan',
          'Start Date',
          'End Date',
          'Net Amount (INR)',
          'Paid (INR)',
          'Balance (INR)',
          'Payment Status',
          'Status',
        ],
        rows.map((r) => [
          r.member_code,
          r.member_name,
          r.plan_name,
          r.start_date,
          r.end_date,
          r.net_amount,
          r.paid_amount,
          r.balance,
          r.payment_status,
          r.status,
        ]),
      );
      return;
    }

    if (tab === 'attendance') {
      const rows = attendanceQuery.data ?? [];
      downloadCsv(
        `attendance-report-${fromDate}-to-${toDate}.csv`,
        ['Date (IST)', 'Total Visits', 'Unique Members'],
        rows.map((r) => [r.day, r.visits, r.unique_members]),
      );
      return;
    }

    if (!isAdmin) return;
    const rows = revenueQuery.data ?? [];
    downloadCsv(
      `revenue-report-${fromDate}-to-${toDate}.csv`,
      ['Month', 'Total Revenue (INR)', 'Completed Payments'],
      rows.map((r) => [r.month, r.total, r.payment_count]),
    );
  };

  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  const gridColor = 'rgba(255,255,255,0.10)';
  const tickColor = '#C5D6DB';
  const barAccent = '#2DD4BF';
  const barSecondary = '#E2E8F0';
  const tooltipStyle = {
    borderRadius: '0.5rem',
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#032429',
    color: '#F8FAFC',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">Analytics &amp; Exports</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Reports
          </h1>
        </div>

        <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={invalidRange}>
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      </div>

      {/* Unified Segmented Controls + Date Filter */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="inline-flex flex-wrap rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
            {(
              [
                { id: 'memberships', label: 'Memberships' },
                { id: 'attendance', label: 'Attendance' },
                ...(isAdmin ? [{ id: 'revenue' as const, label: 'Revenue' }] : []),
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="report-from"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                From (IST)
              </label>
              <input
                id="report-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="report-to"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                To (IST)
              </label>
              <input
                id="report-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>
        {invalidRange && (
          <p
            role="alert"
            className="mt-3 text-xs font-medium text-[#B42318] dark:text-[#FDA29B]"
          >
            Start date must be on or before end date.
          </p>
        )}
      </Card>

      {/* Memberships Report */}
      {tab === 'memberships' && (
        <div className="space-y-6">
          {membershipsQuery.isLoading ? (
            <TableSkeleton rows={5} columns={5} />
          ) : membershipsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(membershipsQuery.error)}
              onRetry={() => void membershipsQuery.refetch()}
            />
          ) : (membershipsQuery.data ?? []).length === 0 ? (
            <EmptyState
              title="No memberships in this date range"
              description="Adjust the start date range to inspect earlier or later enrollments."
            />
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Memberships by Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-52 w-full sm:h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={membershipStatusSummary}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis
                          dataKey="status"
                          tick={{ fontSize: 11, fill: tickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: tickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar
                          dataKey="count"
                          name="Memberships"
                          fill={barAccent}
                          radius={[4, 4, 0, 0]}
                          maxBarSize={44}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)]">
                      <tr>
                        <th className="px-4 py-2.5">Member</th>
                        <th className="px-4 py-2.5">Plan</th>
                        <th className="px-4 py-2.5">Dates</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Net</th>
                        <th className="px-4 py-2.5 text-right">Paid</th>
                        <th className="px-4 py-2.5 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {(membershipsQuery.data ?? []).map((r) => (
                        <tr key={r.id} className="hover:bg-[var(--bg-subtle)]">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <MemberAvatar fullName={r.member_name} photoPath={null} size="sm" />
                              <div>
                                <p className="font-medium text-[var(--text-primary)]">
                                  {r.member_name}
                                </p>
                                <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                                  {r.member_code}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)]">{r.plan_name}</td>
                          <td className="px-4 py-3 text-xs text-[var(--text-secondary)] tabular-nums">
                            {formatDate(r.start_date)} – {formatDate(r.end_date)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={r.status} />
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {formatINR(r.net_amount)}
                          </td>
                          <td className="px-4 py-3 text-right text-[#027A48] tabular-nums dark:text-[#6CE9A6]">
                            {formatINR(r.paid_amount)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[var(--accent)] tabular-nums">
                            {formatINR(r.balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden md:hidden">
                {(membershipsQuery.data ?? []).map((r) => (
                  <div key={r.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">{r.member_name}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {r.plan_name} · {formatDate(r.start_date)} – {formatDate(r.end_date)}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="mt-2.5 flex justify-between border-t border-[var(--border-hairline)] pt-2 text-xs tabular-nums">
                      <span>Net: {formatINR(r.net_amount)}</span>
                      <span className="font-semibold text-[var(--accent)]">
                        Due: {formatINR(r.balance)}
                      </span>
                    </div>
                  </div>
                ))}
              </Card>
            </>
          )}
        </div>
      )}

      {/* Attendance Report */}
      {tab === 'attendance' && !invalidRange && (
        <div className="space-y-6">
          {attendanceQuery.isLoading ? (
            <TableSkeleton rows={5} columns={3} />
          ) : attendanceQuery.isError ? (
            <ErrorState
              message={getErrorMessage(attendanceQuery.error)}
              onRetry={() => void attendanceQuery.refetch()}
            />
          ) : (attendanceQuery.data ?? []).length === 0 ? (
            <EmptyState title="No attendance data" description="No attendance rows in range." />
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Daily Visits &amp; Unique Members</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-56 w-full sm:h-68">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(attendanceQuery.data ?? []).slice(-31).map((d) => ({
                          ...d,
                          label: formatDate(d.day),
                        }))}
                      >
                        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: tickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: tickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar
                          dataKey="visits"
                          name="Total Visits"
                          fill={barAccent}
                          radius={[3, 3, 0, 0]}
                        />
                        <Bar
                          dataKey="unique_members"
                          name="Unique Members"
                          fill={barSecondary}
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)]">
                      <tr>
                        <th className="px-4 py-2.5">Date (IST)</th>
                        <th className="px-4 py-2.5 text-right">Total Visits</th>
                        <th className="px-4 py-2.5 text-right">Unique Members</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {[...(attendanceQuery.data ?? [])].reverse().map((r) => (
                        <tr key={r.day} className="hover:bg-[var(--bg-subtle)]">
                          <td className="px-4 py-3 font-medium tabular-nums">
                            {formatDate(r.day)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{r.visits}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{r.unique_members}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Revenue Report (Admin only) */}
      {tab === 'revenue' && isAdmin && !invalidRange && (
        <div className="space-y-6">
          {revenueQuery.isLoading ? (
            <TableSkeleton rows={5} columns={3} />
          ) : revenueQuery.isError ? (
            <ErrorState
              message={getErrorMessage(revenueQuery.error)}
              onRetry={() => void revenueQuery.refetch()}
            />
          ) : (revenueQuery.data ?? []).length === 0 ? (
            <EmptyState title="No revenue data" description="No completed payments in range." />
          ) : (
            <>
              <Card>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle>Monthly Revenue (INR)</CardTitle>
                  <span className="text-sm font-semibold text-[var(--accent)] tabular-nums">
                    Total:{' '}
                    {formatINR(
                      (revenueQuery.data ?? []).reduce((acc, row) => acc + row.total, 0),
                    )}
                  </span>
                </CardHeader>
                <CardContent>
                  <div className="h-56 w-full sm:h-68">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(revenueQuery.data ?? []).map((r) => ({
                          ...r,
                          label: formatMonthYear(r.month),
                        }))}
                      >
                        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: tickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={formatCompactINR}
                          tick={{ fontSize: 11, fill: tickColor }}
                          axisLine={false}
                          tickLine={false}
                          width={48}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(val: number) => [formatINR(val), 'Revenue']}
                        />
                        <Bar
                          dataKey="total"
                          name="Revenue"
                          fill={barAccent}
                          radius={[4, 4, 0, 0]}
                          maxBarSize={44}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)]">
                      <tr>
                        <th className="px-4 py-2.5">Month</th>
                        <th className="px-4 py-2.5 text-right">Completed Payments</th>
                        <th className="px-4 py-2.5 text-right">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {(revenueQuery.data ?? []).map((r) => (
                        <tr key={r.month} className="hover:bg-[var(--bg-subtle)]">
                          <td className="px-4 py-3 font-medium">{formatMonthYear(r.month)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{r.payment_count}</td>
                          <td className="px-4 py-3 text-right font-semibold text-[#027A48] tabular-nums dark:text-[#6CE9A6]">
                            {formatINR(r.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
