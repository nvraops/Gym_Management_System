import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { UserAvatar } from '@/components/ui/UserAvatar';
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
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <p className="text-xs font-medium text-[var(--text-muted)]">Administration</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Staff &amp; Access
        </h1>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <div>
          <p className="font-semibold text-[var(--text-primary)]">Adding new staff accounts</p>
          <p className="mt-0.5 leading-relaxed">
            Public sign-up is disabled. Invite new staff members from the{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              Supabase Dashboard → Authentication → Users → Invite user
            </strong>
            . Their profile appears below as inactive until you enable it.
          </p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="flex-row items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
          <CardTitle>Staff &amp; Admin Profiles</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {profilesQuery.isLoading ? (
            <div className="p-5">
              <TableSkeleton rows={4} columns={4} />
            </div>
          ) : profilesQuery.isError ? (
            <div className="p-5">
              <ErrorState
                message={getErrorMessage(profilesQuery.error)}
                onRetry={() => void profilesQuery.refetch()}
              />
            </div>
          ) : (profilesQuery.data ?? []).length === 0 ? (
            <div className="p-5">
              <EmptyState title="No staff profiles found" />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {(profilesQuery.data ?? []).map((p) => {
                const isSelf = p.id === user?.id;
                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar fullName={p.full_name || 'Staff'} role={p.role} size="md" />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {p.full_name || 'Unnamed Staff'}
                          </p>
                          <StatusBadge status={p.role} />
                          <Badge tone={p.is_active ? 'emerald' : 'slate'} showDot={p.is_active}>
                            {p.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                          {isSelf && <Badge tone="sky">You</Badge>}
                        </div>
                        <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                          {p.email ?? p.id} · Added {formatDate(p.created_at)}
                        </p>
                      </div>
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
                        className="h-8 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-50"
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
