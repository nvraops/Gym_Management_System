import { useState } from 'react';
import { LogIn, Search } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { MemberAvatar } from '@/features/members/components/MemberAvatar';
import { useAttendanceMemberSearch, useCheckIn } from '@/features/attendance/hooks/useAttendance';
import { getErrorMessage } from '@/lib/errors';

export function QuickCheckInModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const searchQuery = useAttendanceMemberSearch(search);
  const checkIn = useCheckIn();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleCheckIn = async (memberId: string, fullName: string) => {
    setBusyId(memberId);
    try {
      await checkIn.mutateAsync(memberId);
      toast({
        variant: 'success',
        title: 'Checked in',
        description: `${fullName} checked in successfully.`,
      });
      onClose();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Check-in rejected',
        description: getErrorMessage(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick Check-In" maxWidthClass="max-w-lg">
      <div className="space-y-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, or GYM-code..."
            aria-label="Search member to check in"
            className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]/20"
          />
        </div>

        {searchQuery.isLoading ? (
          <TableSkeleton rows={4} columns={2} />
        ) : searchQuery.isError ? (
          <ErrorState
            message={getErrorMessage(searchQuery.error)}
            onRetry={() => void searchQuery.refetch()}
          />
        ) : (searchQuery.data ?? []).length === 0 ? (
          <EmptyState title="No matching members" description="Try another search term." />
        ) : (
          <div className="max-h-72 divide-y divide-[var(--border-hairline)] overflow-y-auto rounded-md border border-[var(--border-hairline)]">
            {(searchQuery.data ?? []).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--bg-subtle)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {m.full_name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                        {m.member_code}
                      </span>
                      <StatusBadge status={m.membership_status} />
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  loading={busyId === m.id}
                  onClick={() => void handleCheckIn(m.id, m.full_name)}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Check In
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
