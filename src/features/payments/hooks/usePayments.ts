import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { PaymentMethod, PaymentStatus } from '@/types/database';

export interface PaymentHistoryItem {
  id: string;
  membership_id: string;
  amount: number;
  method: PaymentMethod;
  reference_no: string | null;
  paid_at: string;
  status: PaymentStatus;
  void_reason: string | null;
  recorded_by: string | null;
  member_id: string;
  member_name: string;
  member_code: string;
  member_phone: string;
  plan_name: string;
  membership_start: string;
  membership_end: string;
}

export interface PaymentsFilterParams {
  fromDate: string;
  toDate: string;
  method: 'all' | PaymentMethod;
  status: 'all' | PaymentStatus;
}

export function usePaymentsHistory(filters: PaymentsFilterParams) {
  return useQuery({
    queryKey: queryKeys.payments({ ...filters }),
    refetchInterval: 20_000,
    queryFn: async (): Promise<PaymentHistoryItem[]> => {
      let query = supabase
        .from('payments')
        .select(
          `
          id,
          membership_id,
          amount,
          method,
          reference_no,
          paid_at,
          status,
          void_reason,
          recorded_by,
          membership:memberships!inner(
            id,
            start_date,
            end_date,
            member:members!inner(id, full_name, member_code, phone),
            plan:plans!inner(id, name)
          )
        `,
        )
        .order('paid_at', { ascending: false })
        .limit(200);

      if (filters.fromDate) {
        query = query.gte('paid_at', `${filters.fromDate}T00:00:00+05:30`);
      }
      if (filters.toDate) {
        query = query.lte('paid_at', `${filters.toDate}T23:59:59.999+05:30`);
      }
      if (filters.method !== 'all') {
        query = query.eq('method', filters.method);
      }
      if (filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;
      if (error) throw error;

      type RawRow = {
        id: string;
        membership_id: string;
        amount: number;
        method: PaymentMethod;
        reference_no: string | null;
        paid_at: string;
        status: PaymentStatus;
        void_reason: string | null;
        recorded_by: string | null;
        membership: {
          id: string;
          start_date: string;
          end_date: string;
          member: { id: string; full_name: string; member_code: string; phone: string };
          plan: { id: string; name: string };
        };
      };

      const rows = data as unknown as RawRow[];
      return rows.map((row) => ({
        id: row.id,
        membership_id: row.membership_id,
        amount: row.amount,
        method: row.method,
        reference_no: row.reference_no,
        paid_at: row.paid_at,
        status: row.status,
        void_reason: row.void_reason,
        recorded_by: row.recorded_by,
        member_id: row.membership.member.id,
        member_name: row.membership.member.full_name,
        member_code: row.membership.member.member_code,
        member_phone: row.membership.member.phone,
        plan_name: row.membership.plan.name,
        membership_start: row.membership.start_date,
        membership_end: row.membership.end_date,
      }));
    },
  });
}

export function useOutstandingDues() {
  return useQuery({
    queryKey: queryKeys.outstandingDues,
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_memberships')
        .select('*')
        .neq('status', 'cancelled')
        .gt('balance', 0)
        .order('end_date', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      membershipId: string;
      memberId?: string;
      amount: number;
      method: PaymentMethod;
      referenceNo: string | null;
    }) => {
      const { data, error } = await supabase.rpc('record_payment', {
        p_membership_id: input.membershipId,
        p_amount: input.amount,
        p_method: input.method,
        p_reference_no: input.referenceNo,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.outstandingDues });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
      if (variables.memberId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.memberDetail(variables.memberId) });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.memberMemberships(variables.memberId),
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.memberPayments(variables.memberId),
        });
      }
    },
  });
}

export function useVoidPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { paymentId: string; reason: string; memberId?: string }) => {
      const { error } = await supabase.rpc('void_payment', {
        p_payment_id: input.paymentId,
        p_reason: input.reason,
      });
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.outstandingDues });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
      if (variables.memberId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.memberDetail(variables.memberId) });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.memberMemberships(variables.memberId),
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.memberPayments(variables.memberId),
        });
      }
    },
  });
}
