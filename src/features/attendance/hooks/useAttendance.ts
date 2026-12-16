import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { getISTTodayISO } from '@/lib/formatters';

export interface AttendanceWithMember {
  id: string;
  member_id: string;
  check_in_at: string;
  check_out_at: string | null;
  member: {
    id: string;
    full_name: string;
    member_code: string;
    phone: string;
    photo_path: string | null;
  };
}

export function useWhoIsInsideNow() {
  const todayISO = getISTTodayISO();
  return useQuery({
    queryKey: queryKeys.attendanceInside,
    refetchInterval: 10_000,
    queryFn: async (): Promise<AttendanceWithMember[]> => {
      const { data, error } = await supabase
        .from('attendance')
        .select(
          `
          id,
          member_id,
          check_in_at,
          check_out_at,
          member:members!inner(id, full_name, member_code, phone, photo_path)
        `,
        )
        .is('check_out_at', null)
        .gte('check_in_at', `${todayISO}T00:00:00+05:30`)
        .lte('check_in_at', `${todayISO}T23:59:59.999+05:30`)
        .order('check_in_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAttendanceByDate(dateISO: string) {
  return useQuery({
    queryKey: queryKeys.attendanceHistory(dateISO),
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(dateISO),
    refetchInterval: 15_000,
    queryFn: async (): Promise<AttendanceWithMember[]> => {
      const { data, error } = await supabase
        .from('attendance')
        .select(
          `
          id,
          member_id,
          check_in_at,
          check_out_at,
          member:members!inner(id, full_name, member_code, phone, photo_path)
        `,
        )
        .gte('check_in_at', `${dateISO}T00:00:00+05:30`)
        .lte('check_in_at', `${dateISO}T23:59:59.999+05:30`)
        .order('check_in_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAttendanceMemberSearch(searchTerm: string) {
  const trimmed = searchTerm.trim().replace(/[%_,()]/g, '');
  return useQuery({
    queryKey: ['attendance', 'member-search', trimmed],
    queryFn: async () => {
      let query = supabase
        .from('v_members')
        .select('*')
        .is('archived_at', null)
        .order('full_name', { ascending: true })
        .limit(12);

      if (trimmed) {
        query = query.or(
          `full_name.ilike.%${trimmed}%,phone.ilike.%${trimmed}%,member_code.ilike.%${trimmed}%`,
        );
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useCheckIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (memberId: string) => {
      const { data, error } = await supabase.rpc('check_in', { p_member_id: memberId });
      if (error) throw error;
      return data;
    },
    onSuccess: (_, memberId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attendanceInside });
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'history'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberAttendance(memberId) });
      void queryClient.invalidateQueries({ queryKey: ['member', memberId, 'open-checkin'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useCheckOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (memberId: string) => {
      const { data, error } = await supabase.rpc('check_out', { p_member_id: memberId });
      if (error) throw error;
      return data;
    },
    onSuccess: (_, memberId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attendanceInside });
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'history'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.memberAttendance(memberId) });
      void queryClient.invalidateQueries({ queryKey: ['member', memberId, 'open-checkin'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
