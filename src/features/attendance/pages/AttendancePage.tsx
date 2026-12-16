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
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <p className="text-xs font-medium text-[var(--text-muted)]">IST Floor Log</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Attendance
        </h1>
      </div>

      {/* Quick Check-In / Check-Out Desk */}
      <Card className="overflow-hidden">
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type member name, 10-digit phone, or GYM-code to check in or out..."
              aria-label="Search member for attendance"
              className="h-11 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]/20"
            />
          </div>
        </div>

        <CardContent>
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
              icon={<Users className="h-5 w-5" />}
            />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {(searchQuery.data ?? []).map((m) => {
                const isInside = insideMemberIds.has(m.id);
                const isBusy = pendingMemberId === m.id;
                return (
                  <div
                    key={m.id}
                    className="card-interactive flex items-center justify-between gap-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5"
                  >
                    <Link to={`/members/${m.id}`} className="flex min-w-0 items-center gap-2.5">
                      <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {m.full_name}
                        </p>
                        <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                          {m.member_code} · {m.phone}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <StatusBadge status={m.membership_status} />
                          {m.end_date && (
                            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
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
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Currently on Floor</CardTitle>
              <p className="text-xs text-[var(--text-muted)]">
                Open check-ins for {formatDate(getISTTodayISO())}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-xs font-medium text-[#027A48] tabular-nums dark:border-[#14532D] dark:bg-[#052E16]/60 dark:text-[#6CE9A6]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#12B76A]" aria-hidden="true" />
              {insideQuery.data?.length ?? 0} inside · Live
            </span>
          </CardHeader>
          <CardContent className="p-0">
            {insideQuery.isLoading ? (
              <div className="p-5">
                <TableSkeleton rows={4} columns={3} />
              </div>
            ) : insideQuery.isError ? (
              <div className="p-5">
                <ErrorState
                  message={getErrorMessage(insideQuery.error)}
                  onRetry={() => void insideQuery.refetch()}
                />
              </div>
            ) : (insideQuery.data ?? []).length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Gym floor is empty"
                  description="No members are currently checked in."
                  icon={<CalendarCheck className="h-5 w-5" />}
                />
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {(insideQuery.data ?? []).map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--bg-subtle)]"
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
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {row.member.full_name}
                        </p>
                        <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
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
        <Card className="overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Daily Log</CardTitle>
              <p className="text-xs text-[var(--text-muted)]">All check-ins for selected IST date</p>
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
                className="h-8 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {historyQuery.isLoading ? (
              <div className="p-5">
                <TableSkeleton rows={4} columns={3} />
              </div>
            ) : historyQuery.isError ? (
              <div className="p-5">
                <ErrorState
                  message={getErrorMessage(historyQuery.error)}
                  onRetry={() => void historyQuery.refetch()}
                />
              </div>
            ) : (historyQuery.data ?? []).length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No visits recorded"
                  description={`No attendance logs found for ${formatDate(historyDate)}.`}
                />
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {(historyQuery.data ?? []).map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <Link
                      to={`/members/${row.member_id}`}
                      className="flex min-w-0 items-center gap-2.5"
                    >
                      <MemberAvatar
                        fullName={row.member.full_name}
                        photoPath={row.member.photo_path}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {row.member.full_name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] tabular-nums">
                          In: {formatTime(row.check_in_at)}
                          {row.check_out_at ? ` · Out: ${formatTime(row.check_out_at)}` : ' · Still inside'}
                        </p>
                      </div>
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
