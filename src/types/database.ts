export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'admin' | 'staff';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank_transfer';
export type PaymentStatus = 'completed' | 'void';
export type MembershipPaymentStatus = 'paid' | 'partial' | 'unpaid';
export type MembershipStatus = 'upcoming' | 'active' | 'expiring' | 'expired' | 'cancelled';
export type MemberMembershipStatus = MembershipStatus | 'none';
export type MemberGender = 'male' | 'female' | 'other';

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      attendance: {
        Row: {
          id: string;
          member_id: string;
          check_in_at: string;
          check_out_at: string | null;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          check_in_at?: string;
          check_out_at?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          check_in_at?: string;
          check_out_at?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'attendance_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attendance_recorded_by_fkey';
            columns: ['recorded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      members: {
        Row: {
          id: string;
          member_code: string;
          full_name: string;
          phone: string;
          email: string | null;
          gender: MemberGender | null;
          date_of_birth: string | null;
          address: string | null;
          emergency_contact: string | null;
          photo_path: string | null;
          joined_on: string;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          member_code?: string;
          full_name: string;
          phone: string;
          email?: string | null;
          gender?: MemberGender | null;
          date_of_birth?: string | null;
          address?: string | null;
          emergency_contact?: string | null;
          photo_path?: string | null;
          joined_on?: string;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          member_code?: string;
          full_name?: string;
          phone?: string;
          email?: string | null;
          gender?: MemberGender | null;
          date_of_birth?: string | null;
          address?: string | null;
          emergency_contact?: string | null;
          photo_path?: string | null;
          joined_on?: string;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      memberships: {
        Row: {
          id: string;
          member_id: string;
          plan_id: string;
          start_date: string;
          end_date: string;
          price: number;
          discount: number;
          cancelled_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          plan_id: string;
          start_date: string;
          end_date: string;
          price: number;
          discount?: number;
          cancelled_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          plan_id?: string;
          start_date?: string;
          end_date?: string;
          price?: number;
          discount?: number;
          cancelled_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memberships_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memberships_plan_id_fkey';
            columns: ['plan_id'];
            isOneToOne: false;
            referencedRelation: 'plans';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memberships_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          id: string;
          membership_id: string;
          amount: number;
          method: PaymentMethod;
          reference_no: string | null;
          paid_at: string;
          status: PaymentStatus;
          void_reason: string | null;
          recorded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          membership_id: string;
          amount: number;
          method: PaymentMethod;
          reference_no?: string | null;
          paid_at?: string;
          status?: PaymentStatus;
          void_reason?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          membership_id?: string;
          amount?: number;
          method?: PaymentMethod;
          reference_no?: string | null;
          paid_at?: string;
          status?: PaymentStatus;
          void_reason?: string | null;
          recorded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_membership_id_fkey';
            columns: ['membership_id'];
            isOneToOne: false;
            referencedRelation: 'memberships';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_recorded_by_fkey';
            columns: ['recorded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      plans: {
        Row: {
          id: string;
          name: string;
          duration_months: 1 | 3 | 12;
          price: number;
          description: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          duration_months: 1 | 3 | 12;
          price: number;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          duration_months?: 1 | 3 | 12;
          price?: number;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string | null;
          role: UserRole;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          email?: string | null;
          role?: UserRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string | null;
          role?: UserRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      v_members: {
        Row: {
          id: string;
          member_code: string;
          full_name: string;
          phone: string;
          email: string | null;
          gender: MemberGender | null;
          date_of_birth: string | null;
          address: string | null;
          emergency_contact: string | null;
          photo_path: string | null;
          joined_on: string;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
          current_membership_id: string | null;
          current_plan_id: string | null;
          current_plan_name: string | null;
          start_date: string | null;
          end_date: string | null;
          membership_status: MemberMembershipStatus;
          balance_due: number;
        };
        Relationships: [];
      };
      v_memberships: {
        Row: {
          id: string;
          member_id: string;
          plan_id: string;
          member_name: string;
          member_code: string;
          member_phone: string;
          member_archived_at: string | null;
          plan_name: string;
          plan_duration_months: 1 | 3 | 12;
          start_date: string;
          end_date: string;
          price: number;
          discount: number;
          net_amount: number;
          paid_amount: number;
          balance: number;
          payment_status: MembershipPaymentStatus;
          status: MembershipStatus;
          cancelled_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memberships_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memberships_plan_id_fkey';
            columns: ['plan_id'];
            isOneToOne: false;
            referencedRelation: 'plans';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      cancel_membership: {
        Args: {
          p_membership_id: string;
        };
        Returns: undefined;
      };
      check_in: {
        Args: {
          p_member_id: string;
        };
        Returns: string;
      };
      check_out: {
        Args: {
          p_member_id: string;
        };
        Returns: string;
      };
      create_membership: {
        Args: {
          p_member_id: string;
          p_plan_id: string;
          p_start_date?: string;
          p_discount?: number;
          p_amount_paid?: number;
          p_method?: PaymentMethod | null;
          p_reference_no?: string | null;
        };
        Returns: string;
      };
      get_attendance_report: {
        Args: {
          p_from: string;
          p_to: string;
        };
        Returns: {
          day: string;
          visits: number;
          unique_members: number;
        }[];
      };
      get_dashboard_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          total_members: number;
          active_memberships: number;
          expiring_in_7_days: number;
          todays_check_ins: number;
          monthly_revenue: number | null;
          total_dues: number;
        }[];
      };
      get_revenue_report: {
        Args: {
          p_from: string;
          p_to: string;
        };
        Returns: {
          month: string;
          total: number;
          payment_count: number;
        }[];
      };
      is_active_user: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      ist_today: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      record_payment: {
        Args: {
          p_membership_id: string;
          p_amount: number;
          p_method: PaymentMethod;
          p_reference_no?: string | null;
        };
        Returns: string;
      };
      void_payment: {
        Args: {
          p_payment_id: string;
          p_reason: string;
        };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
