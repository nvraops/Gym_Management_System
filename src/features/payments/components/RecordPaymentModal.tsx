import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { formatINR } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { recordPaymentSchema, type RecordPaymentValues } from '../schemas';
import { useOutstandingDues, useRecordPayment } from '../hooks/usePayments';
import type { ReceiptData } from './ReceiptModal';

export interface PayableMembershipOption {
  id: string;
  member_id: string;
  member_name: string;
  member_code: string;
  plan_name: string;
  balance: number;
  membership_start?: string;
  membership_end?: string;
}

interface RecordPaymentModalProps {
  open: boolean;
  onClose: () => void;
  presetMembership?: PayableMembershipOption | null;
  onReceiptReady?: (receipt: ReceiptData) => void;
}

export function RecordPaymentModal({
  open,
  onClose,
  presetMembership,
  onReceiptReady,
}: RecordPaymentModalProps) {
  const { toast } = useToast();
  const duesQuery = useOutstandingDues();
  const recordPayment = useRecordPayment();

  const options: PayableMembershipOption[] = presetMembership
    ? [presetMembership]
    : (duesQuery.data ?? []).map((d) => ({
        id: d.id,
        member_id: d.member_id,
        member_name: d.member_name,
        member_code: d.member_code,
        plan_name: d.plan_name,
        balance: d.balance,
        membership_start: d.start_date,
        membership_end: d.end_date,
      }));

  const form = useForm<RecordPaymentValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      membership_id: presetMembership?.id ?? '',
      amount: presetMembership?.balance ?? 0,
      method: 'upi',
      reference_no: '',
    },
  });

  const firstId = presetMembership?.id ?? options.at(0)?.id ?? '';
  const firstBalance = presetMembership?.balance ?? options.at(0)?.balance ?? 0;

  useEffect(() => {
    if (!open) return;
    form.reset({
      membership_id: firstId,
      amount: firstBalance,
      method: 'upi',
      reference_no: '',
    });
  }, [open, firstId, firstBalance, form]);

  const selectedId = form.watch('membership_id');
  const selected = options.find((o) => o.id === selectedId);

  const onSubmit = async (values: RecordPaymentValues) => {
    if (selected && values.amount > selected.balance) {
      form.setError('amount', {
        message: `Amount exceeds remaining balance (${formatINR(selected.balance)}).`,
      });
      return;
    }

    try {
      const paymentId = await recordPayment.mutateAsync({
        membershipId: values.membership_id,
        memberId: selected?.member_id,
        amount: values.amount,
        method: values.method,
        referenceNo: values.reference_no.trim() || null,
      });
      toast({
        variant: 'success',
        title: 'Payment recorded',
        description: `${formatINR(values.amount)} recorded for ${selected?.member_name ?? 'member'}.`,
      });
      onClose();
      if (onReceiptReady && selected) {
        onReceiptReady({
          id: paymentId || `${Date.now()}`,
          member_name: selected.member_name,
          member_code: selected.member_code,
          plan_name: selected.plan_name,
          membership_start: selected.membership_start,
          membership_end: selected.membership_end,
          amount: values.amount,
          method: values.method,
          reference_no: values.reference_no.trim() || null,
          paid_at: new Date().toISOString(),
          status: 'completed',
          void_reason: null,
        });
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Payment rejected',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Payment"
      description="Partial or full manual payment against an active or due membership."
    >
      {!presetMembership && duesQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : !presetMembership && duesQuery.isError ? (
        <ErrorState
          message={getErrorMessage(duesQuery.error)}
          onRetry={() => void duesQuery.refetch()}
        />
      ) : options.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">
          All non-cancelled memberships are currently paid in full.
        </p>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Select
            label="Membership with balance due *"
            disabled={Boolean(presetMembership)}
            error={form.formState.errors.membership_id?.message}
            {...form.register('membership_id', {
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
                const chosen = options.find((o) => o.id === e.target.value);
                if (chosen) form.setValue('amount', chosen.balance);
              },
            })}
          >
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.member_name} ({opt.member_code}) — {opt.plan_name} · Due {formatINR(opt.balance)}
              </option>
            ))}
          </Select>

          {selected && (
            <div className="flex items-center justify-between rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm">
              <span className="text-xs text-[var(--text-secondary)]">Remaining balance</span>
              <span className="font-semibold text-[var(--accent)] tabular-nums">
                {formatINR(selected.balance)}
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Amount (INR) *"
              type="number"
              step="0.01"
              min="1"
              error={form.formState.errors.amount?.message}
              {...form.register('amount', { valueAsNumber: true })}
            />
            <Select
              label="Payment method *"
              error={form.formState.errors.method?.message}
              {...form.register('method')}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </Select>
          </div>

          <Input
            label="Reference number (optional)"
            placeholder="UPI transaction ID, receipt #, etc."
            error={form.formState.errors.reference_no?.message}
            {...form.register('reference_no')}
          />

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose} disabled={recordPayment.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={recordPayment.isPending}>
              Record payment
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
