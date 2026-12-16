import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { formatINR } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { voidPaymentSchema, type VoidPaymentValues } from '../schemas';
import { useVoidPayment } from '../hooks/usePayments';

interface VoidPaymentModalProps {
  open: boolean;
  onClose: () => void;
  payment: { id: string; amount: number; member_name: string; member_id?: string } | null;
}

export function VoidPaymentModal({ open, onClose, payment }: VoidPaymentModalProps) {
  const { toast } = useToast();
  const voidPayment = useVoidPayment();

  const form = useForm<VoidPaymentValues>({
    resolver: zodResolver(voidPaymentSchema),
    defaultValues: { reason: '' },
  });

  useEffect(() => {
    if (open) form.reset({ reason: '' });
  }, [open, form]);

  const onSubmit = async (values: VoidPaymentValues) => {
    if (!payment) return;
    try {
      await voidPayment.mutateAsync({
        paymentId: payment.id,
        reason: values.reason,
        memberId: payment.member_id,
      });
      toast({
        variant: 'success',
        title: 'Payment voided',
        description: `${formatINR(payment.amount)} payment marked as void.`,
      });
      onClose();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not void payment',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Void Payment"
      description={
        payment
          ? `Voiding ${formatINR(payment.amount)} for ${payment.member_name}. Payments are never deleted.`
          : undefined
      }
      maxWidthClass="max-w-md"
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Textarea
          label="Void reason *"
          rows={3}
          placeholder="e.g. Duplicate UPI entry, cheque bounced, wrong amount..."
          error={form.formState.errors.reason?.message}
          {...form.register('reason')}
        />
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={voidPayment.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={voidPayment.isPending}>
            Void payment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
