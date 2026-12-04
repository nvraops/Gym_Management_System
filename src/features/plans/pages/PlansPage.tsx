import { useState } from 'react';
import { Edit, Plus, Power, Tag } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Membership Plans
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monthly, quarterly, and yearly membership tiers.
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditingPlan(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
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
          icon={<Tag className="h-6 w-6" />}
          action={
            isAdmin && (
              <Button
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
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(plansQuery.data ?? []).map((plan) => (
            <Card
              key={plan.id}
              className={`flex flex-col justify-between ${!plan.is_active ? 'opacity-70' : ''}`}
            >
              <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {plan.name}
                    </h2>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {plan.duration_months === 1
                        ? '1 Month'
                        : `${plan.duration_months} Months`}
                    </p>
                  </div>
                  <Badge tone={plan.is_active ? 'emerald' : 'slate'}>
                    {plan.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                <div>
                  <p className="text-3xl font-extrabold tracking-tight text-orange-600 dark:text-orange-400">
                    {formatINR(plan.price)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    ~{formatINR(plan.price / plan.duration_months)} / month
                  </p>
                </div>

                <p className="min-h-10 text-sm text-slate-600 dark:text-slate-300">
                  {plan.description || 'Standard gym floor and equipment access.'}
                </p>

                {isAdmin && (
                  <div className="flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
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
              </CardContent>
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
