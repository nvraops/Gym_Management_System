import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, ChevronLeft, ChevronRight, Edit, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { formatDate, formatINR } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { MemberAvatar } from '../components/MemberAvatar';
import { MemberFormModal } from '../components/MemberFormModal';
import {
  useArchiveMember,
  useMembersList,
  type MemberSortField,
  type MemberStatusFilter,
  type MemberViewRow,
} from '../hooks/useMembers';

const PAGE_SIZE = 10;

export default function MembersPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQ = searchParams.get('q') ?? '';
  const [searchInput, setSearchInput] = useState(initialQ);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQ);
  const [status, setStatus] = useState<MemberStatusFilter>('all');
  const [sortBy, setSortBy] = useState<MemberSortField>('joined_on');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberViewRow | null>(null);
  const [deletingMember, setDeletingMember] = useState<MemberViewRow | null>(null);

  const archiveMember = useArchiveMember();

  useEffect(() => {
    const q = searchParams.get('q') ?? '';
    setSearchInput(q);
    setDebouncedSearch(q);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const membersQuery = useMembersList({
    search: debouncedSearch,
    status,
    sortBy,
    sortAsc,
    page,
    pageSize: PAGE_SIZE,
  });

  const rows = membersQuery.data?.rows ?? [];
  const total = membersQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const toggleSort = (field: MemberSortField) => {
    if (sortBy === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(field);
      setSortAsc(field === 'full_name');
    }
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deletingMember) return;
    try {
      await archiveMember.mutateAsync(deletingMember.id);
      toast({
        variant: 'success',
        title: 'Member archived',
        description: `${deletingMember.full_name} has been archived and can no longer check in.`,
      });
      setDeletingMember(null);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not archive member',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">Directory</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Members
          </h1>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingMember(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Member
        </Button>
      </div>

      {/* Unified Directory Sheet */}
      <Card className="overflow-hidden">
        {/* Integrated Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value && searchParams.has('q')) {
                  setSearchParams({});
                }
              }}
              placeholder="Search name, 10-digit phone, or GYM-code..."
              aria-label="Search members"
              className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-3 pl-8 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="member-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="member-status-filter"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as MemberStatusFilter);
                setPage(1);
              }}
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]/20"
            >
              <option value="all">All Active Profiles</option>
              <option value="active">Active Membership</option>
              <option value="expiring">Expiring (7 days)</option>
              <option value="upcoming">Upcoming</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
              <option value="none">No Plan</option>
              <option value="archived">Archived</option>
            </select>

            <label htmlFor="member-sort-select" className="sr-only">
              Sort members
            </label>
            <select
              id="member-sort-select"
              value={`${sortBy}:${sortAsc ? 'asc' : 'desc'}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(':') as [MemberSortField, 'asc' | 'desc'];
                setSortBy(field);
                setSortAsc(dir === 'asc');
                setPage(1);
              }}
              className="h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]/20"
            >
              <option value="joined_on:desc">Newest joined</option>
              <option value="joined_on:asc">Oldest joined</option>
              <option value="full_name:asc">Name (A–Z)</option>
              <option value="full_name:desc">Name (Z–A)</option>
              <option value="end_date:asc">Expiry (soonest)</option>
              <option value="balance_due:desc">Highest balance due</option>
            </select>
          </div>
        </div>

        {membersQuery.isLoading ? (
          <div className="p-4">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : membersQuery.isError ? (
          <div className="p-4">
            <ErrorState
              message={getErrorMessage(membersQuery.error)}
              onRetry={() => void membersQuery.refetch()}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No members found"
              description="Try clearing your search or changing the membership status filter."
              icon={<UserPlus className="h-5 w-5" />}
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingMember(null);
                    setFormOpen(true);
                  }}
                >
                  Add Member
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSort('full_name')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        Member
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">Phone</th>
                    <th className="px-4 py-2.5">Current Plan</th>
                    <th className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSort('end_date')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        End Date
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('balance_due')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        Balance Due
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {rows.map((m) => (
                    <tr key={m.id} className="transition-colors hover:bg-[var(--bg-subtle)]">
                      <td className="px-4 py-3">
                        <Link to={`/members/${m.id}`} className="group flex items-center gap-3">
                          <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} />
                          <div>
                            <p className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                              {m.full_name}
                            </p>
                            <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                              {m.member_code}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono-code text-xs text-[var(--text-secondary)]">
                        {m.phone}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {m.current_plan_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)] tabular-nums">
                        {formatDate(m.end_date)}
                      </td>
                      <td className="px-4 py-3">
                        {m.archived_at ? (
                          <StatusBadge status="cancelled" />
                        ) : (
                          <StatusBadge status={m.membership_status} />
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        <span
                          className={
                            m.balance_due > 0
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)]'
                          }
                        >
                          {formatINR(m.balance_due)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {!m.archived_at && (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Edit ${m.full_name}`}
                              onClick={() => {
                                setEditingMember(m);
                                setFormOpen(true);
                              }}
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {isAdmin && !m.archived_at && (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${m.full_name}`}
                              className="text-[#B42318] hover:bg-[#FEF3F2] hover:text-[#912018] dark:text-[#FDA29B] dark:hover:bg-[#450A0A]/50"
                              onClick={() => setDeletingMember(m)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="sr-only sm:not-sr-only">Delete</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <div className="divide-y divide-[var(--border-hairline)] md:hidden">
              {rows.map((m) => (
                <div key={m.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/members/${m.id}`} className="flex min-w-0 items-center gap-3">
                      <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--text-primary)]">
                          {m.full_name}
                        </p>
                        <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                          {m.member_code} · {m.phone}
                        </p>
                      </div>
                    </Link>
                    <StatusBadge status={m.archived_at ? 'cancelled' : m.membership_status} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
                    <div>
                      <span className="text-[var(--text-muted)]">Plan</span>
                      <p className="font-medium text-[var(--text-primary)]">
                        {m.current_plan_name ?? '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Ends</span>
                      <p className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatDate(m.end_date)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Balance due</span>
                      <p className="font-semibold text-[var(--accent)] tabular-nums">
                        {formatINR(m.balance_due)}
                      </p>
                    </div>
                    <div className="flex items-end justify-end gap-1.5">
                      {!m.archived_at && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingMember(m);
                            setFormOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                      )}
                      {isAdmin && !m.archived_at && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeletingMember(m)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Integrated Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3 sm:flex-row">
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}{' '}
                members
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <MemberFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        member={editingMember}
      />

      <ConfirmDialog
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete (Archive) Member"
        description={`Are you sure you want to archive ${deletingMember?.full_name ?? 'this member'}? Their membership and payment history will be preserved, and they will no longer be able to check in.`}
        confirmLabel="Delete member"
        loading={archiveMember.isPending}
      />
    </div>
  );
}
