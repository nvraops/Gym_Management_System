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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Membership, attendance, and revenue analytics with safe CSV export.
          </p>
        </div>

        <Button variant="outline" onClick={handleExportCsv} disabled={invalidRange}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Tabs + Date Range */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'memberships', label: 'Memberships' },
                { id: 'attendance', label: 'Attendance' },
                ...(isAdmin ? [{ id: 'revenue' as const, label: 'Revenue' }] : []),
              ] as const
            ).map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={tab === item.id ? 'primary' : 'outline'}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="report-from" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                From (IST)
              </label>
              <input
                id="report-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="report-to" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                To (IST)
              </label>
              <input
                id="report-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>
        {invalidRange && (
          <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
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
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={membershipStatusSummary}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                        <XAxis dataKey="status" tick={{ fontSize: 12 }} stroke="#64748b" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                        <Tooltip />
                        <Bar dataKey="count" name="Memberships" fill="#ea580c" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Member</th>
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Dates</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Net</th>
                        <th className="px-4 py-3 text-right">Paid</th>
                        <th className="px-4 py-3 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(membershipsQuery.data ?? []).map((r) => (
                        <tr key={r.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {r.member_name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {r.member_code}
                            </p>
                          </td>
                          <td className="px-4 py-3">{r.plan_name}</td>
                          <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                            {formatDate(r.start_date)} – {formatDate(r.end_date)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={r.status} />
                          </td>
                          <td className="px-4 py-3 text-right">{formatINR(r.net_amount)}</td>
                          <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                            {formatINR(r.paid_amount)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-orange-600 dark:text-orange-400">
                            {formatINR(r.balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="grid gap-3 md:hidden">
                {(membershipsQuery.data ?? []).map((r) => (
                  <Card key={r.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {r.member_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {r.plan_name} · {formatDate(r.start_date)} – {formatDate(r.end_date)}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="mt-3 flex justify-between border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
                      <span>Net: {formatINR(r.net_amount)}</span>
                      <span className="font-semibold text-orange-600 dark:text-orange-400">
                        Due: {formatINR(r.balance)}
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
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
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(attendanceQuery.data ?? []).slice(-31).map((d) => ({
                          ...d,
                          label: formatDate(d.day),
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748b" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="visits" name="Total Visits" fill="#ea580c" radius={[4, 4, 0, 0]} />
                        <Bar
                          dataKey="unique_members"
                          name="Unique Members"
                          fill="#0f172a"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Date (IST)</th>
                        <th className="px-4 py-3 text-right">Total Visits</th>
                        <th className="px-4 py-3 text-right">Unique Members</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {[...(attendanceQuery.data ?? [])].reverse().map((r) => (
                        <tr key={r.day}>
                          <td className="px-4 py-3 font-medium">{formatDate(r.day)}</td>
                          <td className="px-4 py-3 text-right">{r.visits}</td>
                          <td className="px-4 py-3 text-right">{r.unique_members}</td>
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
                  <span className="text-sm font-bold text-orange-600 dark:text-orange-400">
                    Total:{' '}
                    {formatINR(
                      (revenueQuery.data ?? []).reduce((acc, row) => acc + row.total, 0),
                    )}
                  </span>
                </CardHeader>
                <CardContent>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(revenueQuery.data ?? []).map((r) => ({
                          ...r,
                          label: formatMonthYear(r.month),
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                        <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#64748b" />
                        <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                        <Tooltip formatter={(val: number) => [formatINR(val), 'Revenue']} />
                        <Bar dataKey="total" name="Revenue" fill="#ea580c" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Month</th>
                        <th className="px-4 py-3 text-right">Completed Payments</th>
                        <th className="px-4 py-3 text-right">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(revenueQuery.data ?? []).map((r) => (
                        <tr key={r.month}>
                          <td className="px-4 py-3 font-medium">{formatMonthYear(r.month)}</td>
                          <td className="px-4 py-3 text-right">{r.payment_count}</td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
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
