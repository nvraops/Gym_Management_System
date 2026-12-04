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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Members
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search, manage profiles, check balances, and track membership status.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingMember(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Member
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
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
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-2 focus:outline-orange-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-orange-500 focus:outline-2 focus:outline-orange-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-orange-500 focus:outline-2 focus:outline-orange-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
      </Card>

      {membersQuery.isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : membersQuery.isError ? (
        <ErrorState
          message={getErrorMessage(membersQuery.error)}
          onRetry={() => void membersQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No members found"
          description="Try clearing your search or changing the membership status filter."
          icon={<UserPlus className="h-6 w-6" />}
          action={
            <Button
              onClick={() => {
                setEditingMember(null);
                setFormOpen(true);
              }}
            >
              Add Member
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('full_name')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        Member
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Current Plan</th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('end_date')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        End Date
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('balance_due')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        Balance Due
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <Link to={`/members/${m.id}`} className="flex items-center gap-3 group">
                          <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} />
                          <div>
                            <p className="font-medium text-slate-900 group-hover:text-orange-600 dark:text-slate-100 dark:group-hover:text-orange-400">
                              {m.full_name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {m.member_code}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {m.phone}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {m.current_plan_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {formatDate(m.end_date)}
                      </td>
                      <td className="px-4 py-3">
                        {m.archived_at ? (
                          <StatusBadge status="cancelled" />
                        ) : (
                          <StatusBadge status={m.membership_status} />
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        <span
                          className={
                            m.balance_due > 0
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-slate-600 dark:text-slate-400'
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
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {isAdmin && !m.archived_at && (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${m.full_name}`}
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                              onClick={() => setDeletingMember(m)}
                            >
                              <Trash2 className="h-4 w-4" />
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
          </Card>

          {/* Mobile cards */}
          <div className="grid gap-3 md:hidden">
            {rows.map((m) => (
              <Card key={m.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/members/${m.id}`} className="flex min-w-0 items-center gap-3">
                    <MemberAvatar fullName={m.full_name} photoPath={m.photo_path} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {m.full_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {m.member_code} · {m.phone}
                      </p>
                    </div>
                  </Link>
                  <StatusBadge status={m.archived_at ? 'cancelled' : m.membership_status} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Plan</span>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {m.current_plan_name ?? '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Ends</span>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {formatDate(m.end_date)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Balance due</span>
                    <p className="font-semibold text-orange-600 dark:text-orange-400">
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
              </Card>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-slate-500 dark:text-slate-400">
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
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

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
