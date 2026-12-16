import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { getISTMonthsAgoStartISO, getISTTodayISO } from '@/lib/formatters';
import type { PaymentHistoryItem } from '@/features/payments/hooks/usePayments';
import type { PaymentMethod, PaymentStatus } from '@/types/database';

export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_dashboard_stats');
      if (error) throw error;
      const row = data.at(0);
      if (!row) {
        return {
          total_members: 0,
          active_memberships: 0,
          expiring_in_7_days: 0,
          todays_check_ins: 0,
          monthly_revenue: null as number | null,
          total_dues: 0,
        };
      }
      return {
        total_members: row.total_members,
        active_memberships: row.active_memberships,
        expiring_in_7_days: row.expiring_in_7_days,
        todays_check_ins: row.todays_check_ins,
        monthly_revenue: row.monthly_revenue,
        total_dues: row.total_dues,
      };
    },
  });
}

export function useSixMonthRevenue(enabled: boolean) {
  const from = getISTMonthsAgoStartISO(5);
  const to = getISTTodayISO();

  return useQuery({
    queryKey: ['dashboard', 'revenue-6m', from, to],
    enabled,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_revenue_report', {
        p_from: from,
        p_to: to,
      });
      if (error) throw error;
      return data.map((item) => ({
        month: item.month,
        total: item.total,
        payment_count: item.payment_count,
      }));
    },
  });
}

export function useExpiringMembershipsList() {
  return useQuery({
    queryKey: ['dashboard', 'expiring'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_memberships')
        .select('*')
        .eq('status', 'expiring')
        .order('end_date', { ascending: true })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });
}

export function useRecentPaymentsList() {
  return useQuery({
    queryKey: ['dashboard', 'recent-payments'],
    refetchInterval: 15_000,
    queryFn: async (): Promise<PaymentHistoryItem[]> => {
      const { data, error } = await supabase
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
        .eq('status', 'completed')
        .order('paid_at', { ascending: false })
        .limit(6);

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
