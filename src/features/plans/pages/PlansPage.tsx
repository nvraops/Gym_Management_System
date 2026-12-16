import { useState } from 'react';
import { Edit, Plus, Power, Tag } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { formatINR } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import { PlanFormModal } from '../components/PlanFormModal';
import { usePlansList, useTogglePlanActive, type PlanRow } from '../hooks/usePlans';

export default function PlansPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const plansQuery = usePlansList();
  const toggleActive = useTogglePlanActive();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanRow | null>(null);

  const handleToggleActive = async (plan: PlanRow) => {
    try {
      await toggleActive.mutateAsync({ planId: plan.id, isActive: !plan.is_active });
      toast({
        variant: 'success',
        title: plan.is_active ? 'Plan deactivated' : 'Plan activated',
        description: `${plan.name} is now ${plan.is_active ? 'inactive' : 'active'}.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not update plan',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">Pricing Catalog</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Membership Plans
          </h1>
        </div>
        {isAdmin && (
          <Button
            size="sm"
            onClick={() => {
              setEditingPlan(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Plan
          </Button>
        )}
      </div>

      {plansQuery.isLoading ? (
        <CardGridSkeleton count={3} />
      ) : plansQuery.isError ? (
        <ErrorState
          message={getErrorMessage(plansQuery.error)}
          onRetry={() => void plansQuery.refetch()}
        />
      ) : (plansQuery.data ?? []).length === 0 ? (
        <EmptyState
          title="No membership plans configured"
          description="Create Monthly, Quarterly, and Yearly plans to start enrolling members."
          icon={<Tag className="h-5 w-5" />}
          action={
            isAdmin && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingPlan(null);
                  setModalOpen(true);
                }}
              >
                Add Plan
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(plansQuery.data ?? []).map((plan) => (
            <Card
              key={plan.id}
              className={`card-interactive flex flex-col justify-between overflow-hidden ${
                !plan.is_active ? 'opacity-65' : ''
              }`}
            >
              <div className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {plan.name}
                    </h2>
                    <p className="mt-0.5 font-mono-code text-[11px] text-[var(--text-muted)]">
                      {plan.duration_months === 1
                        ? '1 Month billing'
                        : `${plan.duration_months} Months term`}
                    </p>
                  </div>
                  <Badge tone={plan.is_active ? 'emerald' : 'slate'} showDot={plan.is_active}>
                    {plan.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                <div className="border-y border-[var(--border-hairline)] py-3.5">
                  <p className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
                    {formatINR(plan.price)}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                    Approx. {formatINR(plan.price / plan.duration_months)} / month
                  </p>
                </div>

                <p className="min-h-10 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {plan.description || 'Standard gym floor and equipment access.'}
                </p>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setEditingPlan(plan);
                      setModalOpen(true);
                    }}
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant={plan.is_active ? 'ghost' : 'secondary'}
                    size="sm"
                    className="flex-1"
                    loading={toggleActive.isPending}
                    onClick={() => void handleToggleActive(plan)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {plan.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <PlanFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        plan={editingPlan}
      />
    </div>
  );
}
