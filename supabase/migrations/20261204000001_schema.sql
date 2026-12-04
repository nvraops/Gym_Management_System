-- 0001_schema.sql
-- Core extensions, sequences, tables, indexes, and utility triggers for the Gym Management System.

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Sequence for human-readable member codes (GYM-0001, GYM-0002, ...)
CREATE SEQUENCE IF NOT EXISTS public.member_code_seq
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

-- Helper: current IST date
CREATE OR REPLACE FUNCTION public.ist_today()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = pg_catalog
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date;
$$;

-- Helper: format next member code safely even past 9999
CREATE OR REPLACE FUNCTION public.generate_member_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_seq bigint;
BEGIN
  v_seq := nextval('public.member_code_seq');
  IF v_seq < 10000 THEN
    RETURN 'GYM-' || lpad(v_seq::text, 4, '0');
  END IF;
  RETURN 'GYM-' || v_seq::text;
END;
$$;

-- Trigger function to automatically maintain updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 1. profiles (linked 1:1 to auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text,
  role text NOT NULL DEFAULT 'staff',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_role ON public.profiles (role);
CREATE INDEX idx_profiles_is_active ON public.profiles (is_active);
CREATE INDEX idx_profiles_full_name ON public.profiles (full_name);

CREATE TRIGGER trg_profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Trigger on auth.users to create an inactive staff profile automatically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_name text;
BEGIN
  v_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Staff Member'
  );

  INSERT INTO public.profiles (id, full_name, email, role, is_active)
  VALUES (NEW.id, v_name, NEW.email, 'staff', false)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 2. plans
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  duration_months integer NOT NULL,
  price numeric(10,2) NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_plans_is_active ON public.plans (is_active);

CREATE TRIGGER trg_plans_set_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. members
CREATE TABLE public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_code text NOT NULL UNIQUE DEFAULT public.generate_member_code(),
  full_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  email text,
  gender text,
  date_of_birth date,
  address text,
  emergency_contact text,
  photo_path text,
  joined_on date NOT NULL DEFAULT public.ist_today(),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_members_full_name ON public.members (lower(full_name));
CREATE INDEX idx_members_phone ON public.members (phone);
CREATE INDEX idx_members_member_code ON public.members (member_code);
CREATE INDEX idx_members_archived_at ON public.members (archived_at);
CREATE INDEX idx_members_joined_on ON public.members (joined_on);

CREATE TRIGGER trg_members_set_updated_at
  BEFORE UPDATE ON public.members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. memberships
CREATE TABLE public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE RESTRICT,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  end_date date NOT NULL,
  price numeric(10,2) NOT NULL,
  discount numeric(10,2) NOT NULL DEFAULT 0,
  cancelled_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_memberships_member_id ON public.memberships (member_id);
CREATE INDEX idx_memberships_plan_id ON public.memberships (plan_id);
CREATE INDEX idx_memberships_created_by ON public.memberships (created_by);
CREATE INDEX idx_memberships_dates ON public.memberships (start_date, end_date) WHERE cancelled_at IS NULL;

CREATE TRIGGER trg_memberships_set_updated_at
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. payments
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL REFERENCES public.memberships(id) ON DELETE RESTRICT,
  amount numeric(10,2) NOT NULL,
  method text NOT NULL,
  reference_no text,
  paid_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'completed',
  void_reason text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_membership_id ON public.payments (membership_id);
CREATE INDEX idx_payments_recorded_by ON public.payments (recorded_by);
CREATE INDEX idx_payments_paid_at ON public.payments (paid_at DESC);
CREATE INDEX idx_payments_status ON public.payments (status);

CREATE TRIGGER trg_payments_set_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. attendance
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE RESTRICT,
  check_in_at timestamptz NOT NULL DEFAULT now(),
  check_out_at timestamptz,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_attendance_member_id ON public.attendance (member_id);
CREATE INDEX idx_attendance_recorded_by ON public.attendance (recorded_by);
CREATE INDEX idx_attendance_check_in_at ON public.attendance (check_in_at DESC);

CREATE TRIGGER trg_attendance_set_updated_at
  BEFORE UPDATE ON public.attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
