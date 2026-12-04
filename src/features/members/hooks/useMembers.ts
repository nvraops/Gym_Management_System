import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { getISTTodayISO } from '@/lib/formatters';
import type { Database, MemberMembershipStatus } from '@/types/database';
import type { MemberFormValues } from '../schemas';

export type MemberViewRow = Database['public']['Views']['v_members']['Row'];
export type MembershipViewRow = Database['public']['Views']['v_memberships']['Row'];
export type PaymentRow = Database['public']['Tables']['payments']['Row'];
export type AttendanceRow = Database['public']['Tables']['attendance']['Row'];

export type MemberStatusFilter = 'all' | MemberMembershipStatus | 'archived';
export type MemberSortField = 'joined_on' | 'full_name' | 'end_date' | 'balance_due';

export interface MembersQueryParams {
  search: string;
  status: MemberStatusFilter;
  sortBy: MemberSortField;
  sortAsc: boolean;
  page: number;
  pageSize: number;
}

export function useMembersList(params: MembersQueryParams) {
  return useQuery({
    queryKey: queryKeys.members({ ...params }),
    queryFn: async () => {
      const from = (params.page - 1) * params.pageSize;
      const to = from + params.pageSize - 1;

      let query = supabase
        .from('v_members')
        .select('*', { count: 'exact' });

      if (params.status === 'archived') {
        query = query.not('archived_at', 'is', null);
      } else {
        query = query.is('archived_at', null);
        if (params.status !== 'all') {
          query = query.eq('membership_status', params.status);
        }
      }

      const trimmed = params.search.trim().replace(/[%_,()]/g, '');
      if (trimmed) {
        query = query.or(
          `full_name.ilike.%${trimmed}%,phone.ilike.%${trimmed}%,member_code.ilike.%${trimmed}%`,
        );
      }

      query = query
        .order(params.sortBy, { ascending: params.sortAsc, nullsFirst: false })
        .range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;

      return {
        rows: data,
        total: count ?? 0,
      };
    },
  });
}

export function useMemberDetail(memberId: string) {
  return useQuery({
    queryKey: queryKeys.memberDetail(memberId),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_members')
        .select('*')
        .eq('id', memberId)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useMemberMemberships(memberId: string) {
  return useQuery({
    queryKey: queryKeys.memberMemberships(memberId),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_memberships')
        .select('*')
        .eq('member_id', memberId)
        .order('start_date', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export interface MemberPaymentWithPlan extends PaymentRow {
  plan_name: string;
  membership_start: string;
  membership_end: string;
}

export function useMemberPayments(memberId: string) {
  return useQuery({
    queryKey: queryKeys.memberPayments(memberId),
    enabled: Boolean(memberId),
    queryFn: async (): Promise<MemberPaymentWithPlan[]> => {
      const { data: msRows, error: msErr } = await supabase
        .from('v_memberships')
        .select('id, plan_name, start_date, end_date')
        .eq('member_id', memberId);
      if (msErr) throw msErr;

      if (msRows.length === 0) return [];
      const msMap = new Map(msRows.map((m) => [m.id, m]));
      const ids = msRows.map((m) => m.id);

      const { data: payRows, error: payErr } = await supabase
        .from('payments')
        .select('*')
        .in('membership_id', ids)
        .order('paid_at', { ascending: false });
      if (payErr) throw payErr;

      return payRows.map((p) => {
        const ms = msMap.get(p.membership_id);
        return {
          ...p,
          plan_name: ms?.plan_name ?? 'Plan',
          membership_start: ms?.start_date ?? '',
          membership_end: ms?.end_date ?? '',
        };
      });
    },
  });
}

export function useMemberAttendance(memberId: string) {
  return useQuery({
    queryKey: queryKeys.memberAttendance(memberId),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('member_id', memberId)
        .order('check_in_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      return data;
    },
  });
}

export function useMemberOpenCheckInToday(memberId: string) {
  const todayISO = getISTTodayISO();
  return useQuery({
    queryKey: ['member', memberId, 'open-checkin', todayISO],
    enabled: Boolean(memberId),
    queryFn: async () => {
      const dayStart = `${todayISO}T00:00:00+05:30`;
      const dayEnd = `${todayISO}T23:59:59.999+05:30`;
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('member_id', memberId)
        .is('check_out_at', null)
        .gte('check_in_at', dayStart)
        .lte('check_in_at', dayEnd)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

async function uploadMemberPhoto(memberId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${memberId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('member-photos')
    .upload(filePath, file, { contentType: file.type, upsert: true });
  if (error) throw error;
  return filePath;
}

export function useSaveMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      memberId?: string;
      values: MemberFormValues;
      photoFile?: File | null;
      existingPhotoPath?: string | null;
    }) => {
      const payload = {
        full_name: input.values.full_name.trim(),
        phone: input.values.phone.trim(),
        email: input.values.email.trim() || null,
        gender: input.values.gender === '' ? null : input.values.gender,
        date_of_birth: input.values.date_of_birth.trim() || null,
        address: input.values.address.trim() || null,
        emergency_contact: input.values.emergency_contact.trim() || null,
        joined_on: input.values.joined_on,
      };

      let savedId = input.memberId;

      if (savedId) {
        const { error } = await supabase.from('members').update(payload).eq('id', savedId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('members')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        savedId = data.id;
      }

      if (input.photoFile && savedId) {
        const newPath = await uploadMemberPhoto(savedId, input.photoFile);
        const { error: photoErr } = await supabase
          .from('members')
          .update({ photo_path: newPath })
          .eq('id', savedId);
        if (photoErr) throw photoErr;

        if (input.existingPhotoPath && input.existingPhotoPath !== newPath) {
          await supabase.storage.from('member-photos').remove([input.existingPhotoPath]);
        }
      }

      return savedId;
    },
    onSuccess: (savedId) => {
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      if (savedId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.memberDetail(savedId) });
      }
    },
  });
}

export function useArchiveMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase
        .from('members')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', memberId);
      if (error) throw error;
    },
    onSuccess: (_, memberId) => {
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberDetail(memberId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}
