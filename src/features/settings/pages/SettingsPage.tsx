import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/errors';
import type { UserRole } from '@/types/database';

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const profilesQuery = useQuery({
    queryKey: queryKeys.staffProfiles,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const updateProfile = useMutation({
    mutationFn: async (input: { id: string; is_active?: boolean; role?: UserRole }) => {
      const updates: { is_active?: boolean; role?: UserRole } = {};
      if (input.is_active !== undefined) updates.is_active = input.is_active;
      if (input.role !== undefined) updates.role = input.role;
      const { error } = await supabase.from('profiles').update(updates).eq('id', input.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.staffProfiles });
    },
  });

  const handleToggleActive = async (id: string, fullName: string, currentActive: boolean) => {
    try {
      await updateProfile.mutateAsync({ id, is_active: !currentActive });
      toast({
        variant: 'success',
        title: currentActive ? 'Staff deactivated' : 'Staff activated',
        description: `${fullName} is now ${currentActive ? 'inactive' : 'active'}.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Update failed',
        description: getErrorMessage(err),
      });
    }
  };

  const handleRoleChange = async (id: string, fullName: string, role: UserRole) => {
    try {
      await updateProfile.mutateAsync({ id, role });
      toast({
        variant: 'success',
        title: 'Role updated',
        description: `${fullName} is now ${role}.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Role update failed',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings &amp; Staff Access
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Activate staff accounts and assign administrator or front-desk roles.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
        <div>
          <p className="font-semibold">Adding new staff accounts</p>
          <p className="mt-0.5 text-xs leading-relaxed">
            Public sign-up is disabled. Invite new staff members from the{' '}
            <strong>Supabase Dashboard → Authentication → Users → Invite user</strong>. Their
            profile appears here automatically as inactive until you activate it.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          <CardTitle>Staff &amp; Admin Profiles</CardTitle>
        </CardHeader>
        <CardContent>
          {profilesQuery.isLoading ? (
            <TableSkeleton rows={4} columns={4} />
          ) : profilesQuery.isError ? (
            <ErrorState
              message={getErrorMessage(profilesQuery.error)}
              onRetry={() => void profilesQuery.refetch()}
            />
          ) : (profilesQuery.data ?? []).length === 0 ? (
            <EmptyState title="No staff profiles found" />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(profilesQuery.data ?? []).map((p) => {
                const isSelf = p.id === user?.id;
                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {p.full_name || 'Unnamed Staff'}
                        </p>
                        <StatusBadge status={p.role} />
                        <Badge tone={p.is_active ? 'emerald' : 'slate'}>
                          {p.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        {isSelf && <Badge tone="sky">You</Badge>}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.email ?? p.id} · Added {formatDate(p.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`role-${p.id}`} className="sr-only">
                        Role for {p.full_name}
                      </label>
                      <select
                        id={`role-${p.id}`}
                        value={p.role}
                        disabled={isSelf || updateProfile.isPending}
                        onChange={(e) =>
                          void handleRoleChange(p.id, p.full_name, e.target.value as UserRole)
                        }
                        className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>

                      <Button
                        size="sm"
                        variant={p.is_active ? 'outline' : 'primary'}
                        disabled={isSelf || updateProfile.isPending}
                        onClick={() => void handleToggleActive(p.id, p.full_name, p.is_active)}
                      >
                        {p.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
