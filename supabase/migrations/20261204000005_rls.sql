-- 0005_rls.sql
-- Row Level Security policies, least-privilege grants, and anon lockdown.

-- Helper functions for RLS policies
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.profiles p
     WHERE p.id = auth.uid()
       AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.profiles p
     WHERE p.id = auth.uid()
       AND p.is_active = true
       AND p.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Enable RLS on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Revoke all access from PUBLIC and anon
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon;

-- Least-privilege grants for authenticated role
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.plans TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.members TO authenticated;

-- memberships, payments, and attendance are written only through RPC functions
GRANT SELECT ON public.memberships TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.attendance TO authenticated;

-- Views
GRANT SELECT ON public.v_memberships TO authenticated;
GRANT SELECT ON public.v_members TO authenticated;

-- profiles policies
-- Users can read their own profile (so inactive users see an explanation before sign-out);
-- admins can read and manage all profiles.
CREATE POLICY profiles_select_self_or_admin
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_update_admin
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- plans policies
CREATE POLICY plans_select_active_users
  ON public.plans
  FOR SELECT
  TO authenticated
  USING (public.is_active_user());

CREATE POLICY plans_insert_admin
  ON public.plans
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY plans_update_admin
  ON public.plans
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- members policies
CREATE POLICY members_select_active_users
  ON public.members
  FOR SELECT
  TO authenticated
  USING (public.is_active_user());

CREATE POLICY members_insert_active_users
  ON public.members
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_user() AND archived_at IS NULL);

-- Staff can edit active (non-archived) members, but cannot set archived_at
CREATE POLICY members_update_staff
  ON public.members
  FOR UPDATE
  TO authenticated
  USING (public.is_active_user() AND archived_at IS NULL)
  WITH CHECK (public.is_active_user() AND archived_at IS NULL);

-- Admins can edit any member including archiving/restoring
CREATE POLICY members_update_admin
  ON public.members
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- memberships, payments, attendance policies (read-only via table; writes via RPC only)
CREATE POLICY memberships_select_active_users
  ON public.memberships
  FOR SELECT
  TO authenticated
  USING (public.is_active_user());

CREATE POLICY payments_select_active_users
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (public.is_active_user());

CREATE POLICY attendance_select_active_users
  ON public.attendance
  FOR SELECT
  TO authenticated
  USING (public.is_active_user());
