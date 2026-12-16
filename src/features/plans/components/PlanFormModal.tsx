import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import { planFormSchema, type PlanFormValues } from '../schemas';
import { useSavePlan, type PlanRow } from '../hooks/usePlans';

interface PlanFormModalProps {
  open: boolean;
  onClose: () => void;
  plan?: PlanRow | null;
}

export function PlanFormModal({ open, onClose, plan }: PlanFormModalProps) {
  const { toast } = useToast();
  const savePlan = useSavePlan();

  const form = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: {
      name: '',
      duration_months: 1,
      price: 1500,
      description: '',
      is_active: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (plan) {
      form.reset({
        name: plan.name,
        duration_months: plan.duration_months,
        price: plan.price,
        description: plan.description ?? '',
        is_active: plan.is_active,
      });
    } else {
      form.reset({
        name: '',
        duration_months: 1,
        price: 1500,
        description: '',
        is_active: true,
      });
    }
  }, [open, plan, form]);

  const onSubmit = async (values: PlanFormValues) => {
    try {
      await savePlan.mutateAsync({ planId: plan?.id, values });
      toast({
        variant: 'success',
        title: plan ? 'Plan updated' : 'Plan created',
        description: `${values.name} has been saved.`,
      });
      onClose();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not save plan',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? `Edit Plan: ${plan.name}` : 'Create Membership Plan'}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Plan name *"
          placeholder="e.g. Monthly"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Duration *"
            error={form.formState.errors.duration_months?.message}
            {...form.register('duration_months', { valueAsNumber: true })}
          >
            <option value={1}>1 Month (Monthly)</option>
            <option value={3}>3 Months (Quarterly)</option>
            <option value={12}>12 Months (Yearly)</option>
          </Select>

          <Input
            label="Price (INR) *"
            type="number"
            step="0.01"
            min="0"
            error={form.formState.errors.price?.message}
            {...form.register('price', { valueAsNumber: true })}
          />
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="What is included in this plan..."
          error={form.formState.errors.description?.message}
          {...form.register('description')}
        />

        <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--text-secondary)]">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
            {...form.register('is_active')}
          />
          <span>Plan is active and available for sale</span>
        </label>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={savePlan.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={savePlan.isPending}>
            {plan ? 'Save plan' : 'Create plan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
