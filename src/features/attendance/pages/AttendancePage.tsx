import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, LogIn, LogOut, Search, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { MemberAvatar } from '@/features/members/components/MemberAvatar';
import { formatDate, formatTime, getISTTodayISO } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import {
  useAttendanceByDate,
  useAttendanceMemberSearch,
  useCheckIn,
  useCheckOut,
  useWhoIsInsideNow,
} from '../hooks/useAttendance';

export default function AttendancePage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [historyDate, setHistoryDate] = useState(() => getISTTodayISO());
  const [pendingMemberId, setPendingMemberId] = useState<string | null>(null);

  const insideQuery = useWhoIsInsideNow();
  const historyQuery = useAttendanceByDate(historyDate);
  const searchQuery = useAttendanceMemberSearch(search);

  const checkIn = useCheckIn();
  const checkOut = useCheckOut();

  const insideMemberIds = useMemo(
    () => new Set((insideQuery.data ?? []).map((row) => row.member_id)),
    [insideQuery.data],
  );

  const handleCheckIn = async (memberId: string, fullName: string) => {
    setPendingMemberId(memberId);
    try {
      await checkIn.mutateAsync(memberId);
      toast({
        variant: 'success',
        title: 'Checked in',
        description: `${fullName} is now checked in.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Check-in blocked',
        description: getErrorMessage(err),
      });
    } finally {
      setPendingMemberId(null);
    }
  };

  const handleCheckOut = async (memberId: string, fullName: string) => {
    setPendingMemberId(memberId);
    try {
      await checkOut.mutateAsync(memberId);
      toast({
        variant: 'success',
        title: 'Checked out',
        description: `${fullName} checked out.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Check-out failed',
        description: getErrorMessage(err),
      });
    } finally {
      setPendingMemberId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Attendance
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Fast front-desk check-in and check-out in Indian Standard Time (IST).
        </p>
      </div>

      {/* Large Search & One-Tap Action */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Check-In / Check-Out</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type member name, 10-digit phone, or GYM-code..."
              aria-label="Search member for attendance"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white pr-4 pl-11 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-2 focus:outline-orange-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {searchQuery.isLoading ? (
            <TableSkeleton rows={3} columns={4} />
          ) : searchQuery.isError ? (
            <ErrorState
              message={getErrorMessage(searchQuery.error)}
              onRetry={() => void searchQuery.refetch()}
            />
          ) : (searchQuery.data ?? []).length === 0 ? (
            <EmptyState
              title="No active members found"
              description="Try another name, phone number, or GYM-code."
              icon={<Users className="h-6 w-6" />}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(searchQuery.data ?? []).map((m) => {
                const isInside = insideMemberIds.has(m.id);
                const isBusy = pendingMemberId === m.id;
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                  >
                    <Link to={`/members/${m.id}`} className="flex min-w-0 items-center gap-3">
                      <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {m.full_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {m.member_code} · {m.phone}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <StatusBadge status={m.membership_status} />
                          {m.end_date && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              to {formatDate(m.end_date)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    {isInside ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={isBusy}
                        onClick={() => void handleCheckOut(m.id, m.full_name)}
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Out
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handleCheckIn(m.id, m.full_name)}
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        In
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Who is inside now */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Who Is Inside Now</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Open check-ins for today ({formatDate(getISTTodayISO())})
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {insideQuery.data?.length ?? 0} inside
            </span>
          </CardHeader>
          <CardContent>
            {insideQuery.isLoading ? (
              <TableSkeleton rows={4} columns={3} />
            ) : insideQuery.isError ? (
              <ErrorState
                message={getErrorMessage(insideQuery.error)}
                onRetry={() => void insideQuery.refetch()}
              />
            ) : (insideQuery.data ?? []).length === 0 ? (
              <EmptyState
                title="Gym floor is empty"
                description="No members are currently checked in."
                icon={<CalendarCheck className="h-6 w-6" />}
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(insideQuery.data ?? []).map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Link
                      to={`/members/${row.member_id}`}
                      className="flex min-w-0 items-center gap-3"
                    >
                      <MemberAvatar
                        fullName={row.member.full_name}
                        photoPath={row.member.photo_path}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {row.member.full_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {row.member.member_code} · In at {formatTime(row.check_in_at)}
                        </p>
                      </div>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={pendingMemberId === row.member_id}
                      onClick={() => void handleCheckOut(row.member_id, row.member.full_name)}
                    >
                      Check Out
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Attendance History by Date */}
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>History by Date</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All check-ins for selected IST date
              </p>
            </div>
            <div>
              <label htmlFor="attendance-history-date" className="sr-only">
                Attendance date
              </label>
              <input
                id="attendance-history-date"
                type="date"
                value={historyDate}
                onChange={(e) => setHistoryDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </CardHeader>
          <CardContent>
            {historyQuery.isLoading ? (
              <TableSkeleton rows={4} columns={3} />
            ) : historyQuery.isError ? (
              <ErrorState
                message={getErrorMessage(historyQuery.error)}
                onRetry={() => void historyQuery.refetch()}
              />
            ) : (historyQuery.data ?? []).length === 0 ? (
              <EmptyState
                title="No visits recorded"
                description={`No attendance logs found for ${formatDate(historyDate)}.`}
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(historyQuery.data ?? []).map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Link to={`/members/${row.member_id}`} className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {row.member.full_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        In: {formatTime(row.check_in_at)}
                        {row.check_out_at ? ` · Out: ${formatTime(row.check_out_at)}` : ' · Still inside'}
                      </p>
                    </Link>
                    <StatusBadge status={row.check_out_at ? 'completed' : 'active'} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
