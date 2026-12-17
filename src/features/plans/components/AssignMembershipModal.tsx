import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/app/providers/AuthProvider';
import {
  addMonthsMinusOneDayISO,
  formatDate,
  formatINR,
  getDefaultRenewalStartDate,
} from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type { ReceiptData } from '@/features/payments/components/ReceiptModal';
import { assignMembershipSchema, type AssignMembershipValues } from '../schemas';
import { useCreateMembership, usePlansList } from '../hooks/usePlans';

interface AssignMembershipModalProps {
  open: boolean;
  onClose: () => void;
  memberId: string;
  memberName: string;
  memberCode?: string;
  currentEndDate?: string | null;
  onReceiptReady?: (receipt: ReceiptData) => void;
}

export function AssignMembershipModal({
  open,
  onClose,
  memberId,
  memberName,
  memberCode,
  currentEndDate,
  onReceiptReady,
}: AssignMembershipModalProps) {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const plansQuery = usePlansList();
  const createMembership = useCreateMembership();

  const activePlans = useMemo(
    () => (plansQuery.data ?? []).filter((p) => p.is_active),
    [plansQuery.data],
  );

  const defaultStart = getDefaultRenewalStartDate(currentEndDate);

  const form = useForm<AssignMembershipValues>({
    resolver: zodResolver(assignMembershipSchema),
    defaultValues: {
      plan_id: '',
      start_date: defaultStart,
      discount: 0,
      amount_paid: 0,
      method: 'upi',
      reference_no: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    const firstPlan = activePlans.at(0);
    form.reset({
      plan_id: firstPlan?.id ?? '',
      start_date: getDefaultRenewalStartDate(currentEndDate),
      discount: 0,
      amount_paid: firstPlan ? firstPlan.price : 0,
      method: 'upi',
      reference_no: '',
    });
  }, [open, activePlans, currentEndDate, form]);

  const selectedPlanId = form.watch('plan_id');
  const startDate = form.watch('start_date');
  const discountRaw = form.watch('discount');
  const amountPaidRaw = form.watch('amount_paid');

  const selectedPlan = activePlans.find((p) => p.id === selectedPlanId);
  const price = selectedPlan ? selectedPlan.price : 0;
  const discount = isAdmin ? Math.max(0, discountRaw || 0) : 0;
  const netAmount = Math.max(0, price - discount);
  const amountPaid = Math.max(0, amountPaidRaw || 0);
  const balance = Math.max(0, netAmount - amountPaid);

  const previewEndDate =
    selectedPlan && /^\d{4}-\d{2}-\d{2}$/.test(startDate)
      ? addMonthsMinusOneDayISO(startDate, selectedPlan.duration_months)
      : null;

  const onSubmit = async (values: AssignMembershipValues) => {
    if (discount > price) {
      form.setError('discount', { message: 'Discount cannot exceed plan price.' });
      return;
    }
    if (values.amount_paid > netAmount) {
      form.setError('amount_paid', {
        message: `Initial payment cannot exceed net amount (${formatINR(netAmount)}).`,
      });
      return;
    }

    try {
      const membershipId = await createMembership.mutateAsync({
        memberId,
        planId: values.plan_id,
        startDate: values.start_date,
        discount: isAdmin ? values.discount : 0,
        amountPaid: values.amount_paid,
        method: values.method === '' ? null : values.method,
        referenceNo: values.reference_no.trim() || null,
      });
      toast({
        variant: 'success',
        title: 'Membership assigned',
        description: `${selectedPlan?.name ?? 'Plan'} assigned to ${memberName}.`,
      });
      onClose();
      if (onReceiptReady && values.amount_paid > 0 && selectedPlan) {
        let paymentId = `${Date.now()}`;
        let paidAt = new Date().toISOString();
        if (membershipId) {
          const { data: latestPayment } = await supabase
            .from('payments')
            .select('id, paid_at')
            .eq('membership_id', membershipId)
            .order('paid_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          if (latestPayment) {
            paymentId = latestPayment.id;
            paidAt = latestPayment.paid_at;
          }
        }
        onReceiptReady({
          id: paymentId,
          member_name: memberName,
          member_code: memberCode,
          plan_name: selectedPlan.name,
          membership_start: values.start_date,
          membership_end: previewEndDate ?? undefined,
          amount: values.amount_paid,
          method: values.method || 'cash',
          reference_no: values.reference_no.trim() || null,
          paid_at: paidAt,
          status: 'completed',
          void_reason: null,
        });
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not assign membership',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={currentEndDate ? `Renew / Assign Plan — ${memberName}` : `Assign Plan — ${memberName}`}
      description="Creates membership and optional first payment in one transaction."
      maxWidthClass="max-w-lg"
    >
      {plansQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : plansQuery.isError ? (
        <ErrorState
          message={getErrorMessage(plansQuery.error)}
          onRetry={() => void plansQuery.refetch()}
        />
      ) : activePlans.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">
          No active membership plans available. Ask an admin to activate a plan first.
        </p>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Select
            label="Plan *"
            error={form.formState.errors.plan_id?.message}
            {...form.register('plan_id', {
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
                const chosen = activePlans.find((p) => p.id === e.target.value);
                if (chosen) {
                  form.setValue('amount_paid', chosen.price);
                  form.setValue('discount', 0);
                }
              },
            })}
          >
            {activePlans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} ({plan.duration_months} mo) — {formatINR(plan.price)}
              </option>
            ))}
          </Select>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start date *"
              type="date"
              hint={currentEndDate ? `Current ends ${formatDate(currentEndDate)}` : undefined}
              error={form.formState.errors.start_date?.message}
              {...form.register('start_date')}
            />
            <Input
              label="Discount (INR)"
              type="number"
              step="0.01"
              min="0"
              disabled={!isAdmin}
              hint={!isAdmin ? 'Admin only (staff discount is ₹0)' : undefined}
              error={form.formState.errors.discount?.message}
              {...form.register('discount', { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 text-xs">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Coverage</span>
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                {formatDate(startDate)} → {previewEndDate ? formatDate(previewEndDate) : '—'}
              </span>
            </div>
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Net payable</span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {formatINR(netAmount)}
              </span>
            </div>
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Balance after initial payment</span>
              <span className="font-semibold text-[var(--accent)] tabular-nums">
                {formatINR(balance)}
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Initial payment (INR)"
              type="number"
              step="0.01"
              min="0"
              error={form.formState.errors.amount_paid?.message}
              {...form.register('amount_paid', { valueAsNumber: true })}
            />
            <Select
              label="Payment method"
              disabled={amountPaid <= 0}
              error={form.formState.errors.method?.message}
              {...form.register('method')}
            >
              <option value="">Select method</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </Select>
          </div>

          {amountPaid > 0 && (
            <Input
              label="Reference number (optional)"
              placeholder="UPI ref / transaction ID"
              error={form.formState.errors.reference_no?.message}
              {...form.register('reference_no')}
            />
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose} disabled={createMembership.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createMembership.isPending}>
              Confirm membership
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
