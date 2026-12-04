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
import { Card, CardContent } from '@/components/ui/Card';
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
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
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/members"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to members
        </Link>
      </div>

      {/* Member Header Card */}
      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <MemberAvatar fullName={member.full_name} photoPath={member.photo_path} size="lg" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {member.full_name}
                  </h1>
                  <StatusBadge status={isArchived ? 'cancelled' : member.membership_status} />
                  {isArchived && (
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      Archived on {formatDate(member.archived_at)}
                    </span>
                  )}
                </div>
                <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
                  {member.member_code} · Joined {formatDate(member.joined_on)}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {member.phone}
                  </span>
                  {member.email && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {member.email}
                    </span>
                  )}
                  {member.address && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {member.address}
                    </span>
                  )}
                  {member.emergency_contact && (
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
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
                    variant="secondary"
                    onClick={() => void handleCheckOut()}
                    loading={checkOut.isPending}
                  >
                    <LogOut className="h-4 w-4" />
                    Check Out
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => void handleCheckIn()}
                    loading={checkIn.isPending}
                  >
                    <LogIn className="h-4 w-4" />
                    Check In
                  </Button>
                )}

                <Button onClick={() => setAssignOpen(true)}>
                  <PlusCircle className="h-4 w-4" />
                  {member.current_membership_id ? 'Renew / Assign Plan' : 'Assign Plan'}
                </Button>

                {defaultPayable !== undefined && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setPayPreset({
                        id: defaultPayable.id,
                        member_id: member.id,
                        member_name: member.full_name,
                        member_code: member.member_code,
                        plan_name: defaultPayable.plan_name,
                        balance: defaultPayable.balance,
                      })
                    }
                  >
                    <CreditCard className="h-4 w-4" />
                    Record Payment
                  </Button>
                )}

                <Button variant="ghost" onClick={() => setEditOpen(true)}>
                  <Edit className="h-4 w-4" />
                  Edit
                </Button>

                {isAdmin && (
                  <Button variant="danger" onClick={() => setArchiveOpen(true)}>
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
              <p className="text-xs text-slate-500 dark:text-slate-400">Current Plan</p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                {member.current_plan_name ?? 'No active plan'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
              <p className="text-xs text-slate-500 dark:text-slate-400">Valid Until</p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                {formatDate(member.end_date)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Balance Due</p>
              <p
                className={`mt-1 text-base font-bold ${
                  member.balance_due > 0
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {formatINR(member.balance_due)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="-mb-px flex gap-6" aria-label="Member record tabs">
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
              className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
                tab === item.id
                  ? 'border-orange-600 text-orange-600 dark:border-orange-400 dark:text-orange-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && (
                <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {tab === 'memberships' && (
        <div>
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
                !isArchived && <Button onClick={() => setAssignOpen(true)}>Assign Plan</Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {(membershipsQuery.data ?? []).map((ms) => (
                <Card key={ms.id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                          {ms.plan_name}
                        </h3>
                        <StatusBadge status={ms.status} />
                        <StatusBadge status={ms.payment_status} />
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(ms.start_date)} → {formatDate(ms.end_date)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Net</p>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {formatINR(ms.net_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Paid</p>
                        <p className="font-medium text-emerald-600 dark:text-emerald-400">
                          {formatINR(ms.paid_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Balance</p>
                        <p className="font-semibold text-orange-600 dark:text-orange-400">
                          {formatINR(ms.balance)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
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
                            className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            onClick={() => setCancelMsId(ms.id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div>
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
            <div className="space-y-3">
              {(paymentsQuery.data ?? []).map((p) => (
                <Card key={p.id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatINR(p.amount)}
                        </span>
                        <StatusBadge status={p.status} />
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {p.method.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {p.plan_name} · {formatDateTime(p.paid_at)}
                        {p.reference_no ? ` · Ref: ${p.reference_no}` : ''}
                      </p>
                      {p.void_reason && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          Void reason: {p.void_reason}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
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
                          className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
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
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'attendance' && (
        <div>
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
            <Card className="overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(attendanceQuery.data ?? []).map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-col justify-between gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        In: {formatDateTime(att.check_in_at)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {att.check_out_at
                          ? `Out: ${formatDateTime(att.check_out_at)}`
                          : 'Currently checked in'}
                      </p>
                    </div>
                    <StatusBadge status={att.check_out_at ? 'completed' : 'active'} />
                  </div>
                ))}
              </div>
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
        currentEndDate={
          member.membership_status === 'active' ||
          member.membership_status === 'expiring' ||
          member.membership_status === 'upcoming'
            ? member.end_date
            : null
        }
      />

      <RecordPaymentModal
        open={Boolean(payPreset)}
        onClose={() => setPayPreset(null)}
        presetMembership={payPreset}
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
