import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { Database, PaymentMethod } from '@/types/database';
import type { PlanFormValues } from '../schemas';

export type PlanRow = Database['public']['Tables']['plans']['Row'];

export function usePlansList() {
  return useQuery({
    queryKey: queryKeys.plans,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .order('duration_months', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useSavePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { planId?: string; values: PlanFormValues }) => {
      const payload = {
        name: input.values.name.trim(),
        duration_months: input.values.duration_months,
        price: Number(input.values.price.toFixed(2)),
        description: input.values.description.trim() || null,
        is_active: input.values.is_active,
      };

      if (input.planId) {
        const { error } = await supabase.from('plans').update(payload).eq('id', input.planId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('plans').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.plans });
    },
  });
}

export function useTogglePlanActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ planId, isActive }: { planId: string; isActive: boolean }) => {
      const { error } = await supabase
        .from('plans')
        .update({ is_active: isActive })
        .eq('id', planId);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.plans });
    },
  });
}

export function useCreateMembership() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      memberId: string;
      planId: string;
      startDate: string;
      discount: number;
      amountPaid: number;
      method: PaymentMethod | null;
      referenceNo: string | null;
    }) => {
      const { data, error } = await supabase.rpc('create_membership', {
        p_member_id: input.memberId,
        p_plan_id: input.planId,
        p_start_date: input.startDate,
        p_discount: input.discount,
        p_amount_paid: input.amountPaid,
        p_method: input.amountPaid > 0 ? input.method : null,
        p_reference_no: input.amountPaid > 0 ? input.referenceNo : null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberDetail(variables.memberId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberMemberships(variables.memberId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberPayments(variables.memberId) });
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.outstandingDues });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useCancelMembership() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ membershipId }: { membershipId: string; memberId: string }) => {
      const { error } = await supabase.rpc('cancel_membership', {
        p_membership_id: membershipId,
      });
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberDetail(variables.memberId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberMemberships(variables.memberId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.outstandingDues });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
