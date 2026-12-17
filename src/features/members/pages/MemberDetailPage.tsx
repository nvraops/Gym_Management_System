import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Edit,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  PlusCircle,
  Printer,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { formatDate, formatDateTime, formatINR } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { useCheckIn, useCheckOut } from '@/features/attendance/hooks/useAttendance';
import { AssignMembershipModal } from '@/features/plans/components/AssignMembershipModal';
import { useCancelMembership } from '@/features/plans/hooks/usePlans';
import {
  RecordPaymentModal,
  type PayableMembershipOption,
} from '@/features/payments/components/RecordPaymentModal';
import { VoidPaymentModal } from '@/features/payments/components/VoidPaymentModal';
import { ReceiptModal, type ReceiptData } from '@/features/payments/components/ReceiptModal';
import { MemberAvatar } from '../components/MemberAvatar';
import { MemberFormModal } from '../components/MemberFormModal';
import {
  useArchiveMember,
  useMemberAttendance,
  useMemberDetail,
  useMemberMemberships,
  useMemberOpenCheckInToday,
  useMemberPayments,
} from '../hooks/useMembers';

type DetailTab = 'memberships' | 'payments' | 'attendance';

export default function MemberDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<DetailTab>('memberships');
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [cancelMsId, setCancelMsId] = useState<string | null>(null);
  const [payPreset, setPayPreset] = useState<PayableMembershipOption | null>(null);
  const [voidTarget, setVoidTarget] = useState<{
    id: string;
    amount: number;
    member_name: string;
    member_id: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const memberQuery = useMemberDetail(id);
  const membershipsQuery = useMemberMemberships(id);
  const paymentsQuery = useMemberPayments(id);
  const attendanceQuery = useMemberAttendance(id);
  const openCheckInQuery = useMemberOpenCheckInToday(id);

  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const archiveMember = useArchiveMember();
  const cancelMembership = useCancelMembership();

  if (memberQuery.isLoading) {
    return <TableSkeleton rows={6} columns={4} />;
  }

  if (memberQuery.isError || !memberQuery.data) {
    return (
      <div className="space-y-4">
        <Link
          to="/members"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to members
        </Link>
        <ErrorState
          message={getErrorMessage(memberQuery.error)}
          onRetry={() => void memberQuery.refetch()}
        />
      </div>
    );
  }

  const member = memberQuery.data;
  const isArchived = Boolean(member.archived_at);
  const isCheckedInToday = Boolean(openCheckInQuery.data);
  const payableMemberships = (membershipsQuery.data ?? []).filter(
    (ms) => ms.status !== 'cancelled' && ms.balance > 0,
  );
  const defaultPayable = payableMemberships.at(0);

  const handleCheckIn = async () => {
    try {
      await checkIn.mutateAsync(member.id);
      toast({ variant: 'success', title: 'Checked in', description: `${member.full_name} checked in.` });
    } catch (err) {
      toast({ variant: 'error', title: 'Check-in failed', description: getErrorMessage(err) });
    }
  };

  const handleCheckOut = async () => {
    try {
      await checkOut.mutateAsync(member.id);
      toast({ variant: 'success', title: 'Checked out', description: `${member.full_name} checked out.` });
    } catch (err) {
      toast({ variant: 'error', title: 'Check-out failed', description: getErrorMessage(err) });
    }
  };

  const handleArchive = async () => {
    try {
      await archiveMember.mutateAsync(member.id);
      toast({ variant: 'success', title: 'Member archived', description: `${member.full_name} archived.` });
      setArchiveOpen(false);
    } catch (err) {
      toast({ variant: 'error', title: 'Archive failed', description: getErrorMessage(err) });
    }
  };

  const handleCancelMembership = async () => {
    if (!cancelMsId) return;
    try {
      await cancelMembership.mutateAsync({ membershipId: cancelMsId, memberId: member.id });
      toast({
        variant: 'success',
        title: 'Membership cancelled',
        description: 'Membership marked cancelled and balance cleared.',
      });
      setCancelMsId(null);
    } catch (err) {
      toast({ variant: 'error', title: 'Cancel failed', description: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/members"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to members
        </Link>
      </div>

      {/* Member Profile Sheet */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <MemberAvatar fullName={member.full_name} photoPath={member.photo_path} size="lg" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {member.full_name}
                </h1>
                <StatusBadge status={isArchived ? 'cancelled' : member.membership_status} />
                {isArchived && (
                  <span className="text-xs font-medium text-[#B42318] dark:text-[#FDA29B]">
                    Archived on {formatDate(member.archived_at)}
                  </span>
                )}
              </div>
              <p className="font-mono-code text-xs text-[var(--text-muted)]">
                {member.member_code} · Joined {formatDate(member.joined_on)}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-mono-code">
                  <Phone className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {member.phone}
                </span>
                {member.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {member.email}
                  </span>
                )}
                {member.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {member.address}
                  </span>
                )}
                {member.emergency_contact && (
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Emergency: {member.emergency_contact}
                  </span>
                )}
              </div>
            </div>
          </div>

          {!isArchived && (
            <div className="flex flex-wrap gap-2">
              {isCheckedInToday ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleCheckOut()}
                  loading={checkOut.isPending}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Check Out
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCheckIn()}
                  loading={checkIn.isPending}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Check In
                </Button>
              )}

              <Button size="sm" onClick={() => setAssignOpen(true)}>
                <PlusCircle className="h-3.5 w-3.5" />
                {member.current_membership_id ? 'Renew / Assign Plan' : 'Assign Plan'}
              </Button>

              {defaultPayable !== undefined && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setPayPreset({
                      id: defaultPayable.id,
                      member_id: member.id,
                      member_name: member.full_name,
                      member_code: member.member_code,
                      plan_name: defaultPayable.plan_name,
                      balance: defaultPayable.balance,
                      membership_start: defaultPayable.start_date,
                      membership_end: defaultPayable.end_date,
                    })
                  }
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              )}

              <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}>
                <Edit className="h-3.5 w-3.5" />
                Edit
              </Button>

              {isAdmin && (
                <Button size="sm" variant="danger" onClick={() => setArchiveOpen(true)}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Hairline Summary Strip */}
        <div className="grid divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">Current Plan</p>
            <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              {member.current_plan_name ?? 'No active plan'}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">Valid Until</p>
            <p className="mt-1 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
              {formatDate(member.end_date)}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">Total Balance Due</p>
            <p
              className={`mt-1 text-sm font-semibold tabular-nums ${
                member.balance_due > 0
                  ? 'text-[var(--accent)]'
                  : 'text-[#027A48] dark:text-[#6CE9A6]'
              }`}
            >
              {formatINR(member.balance_due)}
            </p>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="border-b border-[var(--border-hairline)]">
        <nav className="-mb-px flex gap-4 overflow-x-auto sm:gap-6" aria-label="Member record tabs">
          {(
            [
              { id: 'memberships', label: 'Memberships', count: membershipsQuery.data?.length },
              { id: 'payments', label: 'Payments', count: paymentsQuery.data?.length },
              { id: 'attendance', label: 'Attendance', count: attendanceQuery.data?.length },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`border-b-2 pb-2.5 text-sm font-medium transition-colors ${
                tab === item.id
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && (
                <span className="ml-1.5 rounded bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)]">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {tab === 'memberships' && (
        <div className="animate-fade-up">
          {membershipsQuery.isLoading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : membershipsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(membershipsQuery.error)}
              onRetry={() => void membershipsQuery.refetch()}
            />
          ) : (membershipsQuery.data ?? []).length === 0 ? (
            <EmptyState
              title="No memberships yet"
              description="Assign a monthly, quarterly, or yearly plan to get started."
              action={
                !isArchived && (
                  <Button size="sm" onClick={() => setAssignOpen(true)}>
                    Assign Plan
                  </Button>
                )
              }
            />
          ) : (
            <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
              {(membershipsQuery.data ?? []).map((ms) => (
                <div
                  key={ms.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {ms.plan_name}
                      </h3>
                      <StatusBadge status={ms.status} />
                      <StatusBadge status={ms.payment_status} />
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(ms.start_date)} → {formatDate(ms.end_date)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 text-sm">
                    <div>
                      <p className="text-[11px] text-[var(--text-muted)]">Net</p>
                      <p className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatINR(ms.net_amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-muted)]">Paid</p>
                      <p className="font-medium text-[#027A48] tabular-nums dark:text-[#6CE9A6]">
                        {formatINR(ms.paid_amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-muted)]">Balance</p>
                      <p className="font-semibold text-[var(--accent)] tabular-nums">
                        {formatINR(ms.balance)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {ms.status !== 'cancelled' && ms.balance > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setPayPreset({
                              id: ms.id,
                              member_id: member.id,
                              member_name: member.full_name,
                              member_code: member.member_code,
                              plan_name: ms.plan_name,
                              balance: ms.balance,
                              membership_start: ms.start_date,
                              membership_end: ms.end_date,
                            })
                          }
                        >
                          Pay
                        </Button>
                      )}
                      {isAdmin && ms.status !== 'cancelled' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-[#B42318] hover:bg-[#FEF3F2] dark:text-[#FDA29B] dark:hover:bg-[#450A0A]/50"
                          onClick={() => setCancelMsId(ms.id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="animate-fade-up">
          {paymentsQuery.isLoading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : paymentsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(paymentsQuery.error)}
              onRetry={() => void paymentsQuery.refetch()}
            />
          ) : (paymentsQuery.data ?? []).length === 0 ? (
            <EmptyState
              title="No payments recorded"
              description="Payments for this member's plans will appear here."
            />
          ) : (
            <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
              {(paymentsQuery.data ?? []).map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatINR(p.amount)}
                      </span>
                      <StatusBadge status={p.status} />
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono-code text-[11px] uppercase text-[var(--text-secondary)]">
                        {p.method.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {p.plan_name} · {formatDateTime(p.paid_at)}
                      {p.reference_no ? ` · Ref: ${p.reference_no}` : ''}
                    </p>
                    {p.void_reason && (
                      <p className="mt-1 text-xs text-[#B42318] dark:text-[#FDA29B]">
                        Void reason: {p.void_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setReceipt({
                          id: p.id,
                          member_name: member.full_name,
                          member_code: member.member_code,
                          plan_name: p.plan_name,
                          membership_start: p.membership_start,
                          membership_end: p.membership_end,
                          amount: p.amount,
                          method: p.method,
                          reference_no: p.reference_no,
                          paid_at: p.paid_at,
                          status: p.status,
                          void_reason: p.void_reason,
                        })
                      }
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Receipt
                    </Button>
                    {isAdmin && p.status === 'completed' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-[#B42318] hover:bg-[#FEF3F2] dark:text-[#FDA29B] dark:hover:bg-[#450A0A]/50"
                        onClick={() =>
                          setVoidTarget({
                            id: p.id,
                            amount: p.amount,
                            member_name: member.full_name,
                            member_id: member.id,
                          })
                        }
                      >
                        Void
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {tab === 'attendance' && (
        <div className="animate-fade-up">
          {attendanceQuery.isLoading ? (
            <TableSkeleton rows={4} columns={3} />
          ) : attendanceQuery.isError ? (
            <ErrorState
              message={getErrorMessage(attendanceQuery.error)}
              onRetry={() => void attendanceQuery.refetch()}
            />
          ) : (attendanceQuery.data ?? []).length === 0 ? (
            <EmptyState
              title="No attendance records"
              description="Check-ins and check-outs for this member will appear here."
            />
          ) : (
            <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
              {(attendanceQuery.data ?? []).map((att) => (
                <div
                  key={att.id}
                  className="flex flex-col justify-between gap-2 px-5 py-3.5 text-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-[var(--text-primary)] tabular-nums">
                      In: {formatDateTime(att.check_in_at)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {att.check_out_at
                        ? `Out: ${formatDateTime(att.check_out_at)}`
                        : 'Currently checked in'}
                    </p>
                  </div>
                  <StatusBadge status={att.check_out_at ? 'completed' : 'active'} />
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      <MemberFormModal open={editOpen} onClose={() => setEditOpen(false)} member={member} />

      <AssignMembershipModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        memberId={member.id}
        memberName={member.full_name}
        memberCode={member.member_code}
        currentEndDate={
          member.membership_status === 'active' ||
          member.membership_status === 'expiring' ||
          member.membership_status === 'upcoming'
            ? member.end_date
            : null
        }
        onReceiptReady={(r) => setReceipt(r)}
      />

      <RecordPaymentModal
        open={Boolean(payPreset)}
        onClose={() => setPayPreset(null)}
        presetMembership={payPreset}
        onReceiptReady={(r) => setReceipt(r)}
      />

      <VoidPaymentModal
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        payment={voidTarget}
      />

      <ReceiptModal open={Boolean(receipt)} onClose={() => setReceipt(null)} receipt={receipt} />

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={() => void handleArchive()}
        title="Delete (Archive) Member"
        description={`Archive ${member.full_name}? Their records remain in history and reports, but they cannot check in or receive new plans.`}
        confirmLabel="Delete member"
        loading={archiveMember.isPending}
      />

      <ConfirmDialog
        open={Boolean(cancelMsId)}
        onClose={() => setCancelMsId(null)}
        onConfirm={() => void handleCancelMembership()}
        title="Cancel Membership"
        description="Cancelling this membership stops access and sets remaining balance to ₹0.00. Existing completed payments remain in payment history."
        confirmLabel="Cancel membership"
        loading={cancelMembership.isPending}
      />
    </div>
  );
}
