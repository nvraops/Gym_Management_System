-- 0002_constraints.sql
-- Domain check constraints, exclusion constraints, partial unique indexes, and integrity triggers.

-- profiles constraints
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'staff'));

-- plans constraints
ALTER TABLE public.plans
  ADD CONSTRAINT plans_name_not_blank_check
  CHECK (length(btrim(name)) > 0);

ALTER TABLE public.plans
  ADD CONSTRAINT plans_duration_months_check
  CHECK (duration_months IN (1, 3, 12));

ALTER TABLE public.plans
  ADD CONSTRAINT plans_price_non_negative_check
  CHECK (price >= 0);

-- members constraints
ALTER TABLE public.members
  ADD CONSTRAINT members_full_name_not_blank_check
  CHECK (length(btrim(full_name)) > 0);

ALTER TABLE public.members
  ADD CONSTRAINT members_phone_10_digits_check
  CHECK (phone ~ '^[0-9]{10}$');

ALTER TABLE public.members
  ADD CONSTRAINT members_gender_check
  CHECK (gender IS NULL OR gender IN ('male', 'female', 'other'));

-- Prevent hard-deleting members (members must be archived instead)
CREATE OR REPLACE FUNCTION public.prevent_member_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  RAISE EXCEPTION 'Members cannot be hard deleted. Archive the member instead.'
    USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER trg_members_prevent_delete
  BEFORE DELETE ON public.members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_member_delete();

-- memberships constraints
ALTER TABLE public.memberships
  ADD CONSTRAINT memberships_price_non_negative_check
  CHECK (price >= 0);

ALTER TABLE public.memberships
  ADD CONSTRAINT memberships_discount_range_check
  CHECK (discount >= 0 AND discount <= price);

ALTER TABLE public.memberships
  ADD CONSTRAINT memberships_dates_order_check
  CHECK (end_date >= start_date);

-- Enforce end_date = start_date + duration_months months - 1 day
CREATE OR REPLACE FUNCTION public.enforce_membership_dates()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_duration_months integer;
BEGIN
  SELECT p.duration_months
    INTO v_duration_months
    FROM public.plans p
   WHERE p.id = NEW.plan_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced plan does not exist.' USING ERRCODE = '23503';
  END IF;

  NEW.end_date := (NEW.start_date + make_interval(months => v_duration_months))::date - 1;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_memberships_enforce_dates
  BEFORE INSERT OR UPDATE OF plan_id, start_date, end_date ON public.memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_membership_dates();

-- Prevent overlapping non-cancelled memberships for the same member (inclusive daterange)
ALTER TABLE public.memberships
  ADD CONSTRAINT memberships_no_overlap_excl
  EXCLUDE USING gist (
    member_id WITH =,
    daterange(start_date, end_date, '[]') WITH &&
  )
  WHERE (cancelled_at IS NULL);

-- payments constraints
ALTER TABLE public.payments
  ADD CONSTRAINT payments_amount_positive_check
  CHECK (amount > 0);

ALTER TABLE public.payments
  ADD CONSTRAINT payments_method_check
  CHECK (method IN ('cash', 'upi', 'card', 'bank_transfer'));

ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check
  CHECK (status IN ('completed', 'void'));

ALTER TABLE public.payments
  ADD CONSTRAINT payments_void_reason_check
  CHECK (
    (status = 'completed' AND void_reason IS NULL)
    OR (status = 'void' AND void_reason IS NOT NULL AND length(btrim(void_reason)) > 0)
  );

-- Prevent hard-deleting payments (payments must be voided instead)
CREATE OR REPLACE FUNCTION public.prevent_payment_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  RAISE EXCEPTION 'Payments cannot be deleted. Void the payment instead.'
    USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER trg_payments_prevent_delete
  BEFORE DELETE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_payment_delete();

-- attendance constraints
ALTER TABLE public.attendance
  ADD CONSTRAINT attendance_checkout_after_checkin_check
  CHECK (check_out_at IS NULL OR check_out_at > check_in_at);

-- Only one open attendance row per member per IST day
CREATE UNIQUE INDEX idx_attendance_open_per_member_ist_day
  ON public.attendance (member_id, ((check_in_at AT TIME ZONE 'Asia/Kolkata')::date))
  WHERE (check_out_at IS NULL);
