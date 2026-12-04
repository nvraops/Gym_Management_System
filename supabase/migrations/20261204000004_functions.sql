-- 0004_functions.sql
-- Business logic RPC functions (SECURITY DEFINER with strict search_path, role/active checks, and clear errors).

-- Internal helper to authenticate and authorize active users
CREATE OR REPLACE FUNCTION public._assert_caller(p_required_role text DEFAULT NULL)
RETURNS TABLE (user_id uuid, user_role text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_active boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required. Please sign in.' USING ERRCODE = '42501';
  END IF;

  SELECT p.role, p.is_active
    INTO v_role, v_active
    FROM public.profiles p
   WHERE p.id = v_uid;

  IF NOT FOUND OR v_active IS NOT TRUE THEN
    RAISE EXCEPTION 'Your account is inactive. Please contact an administrator.' USING ERRCODE = '42501';
  END IF;

  IF p_required_role IS NOT NULL AND v_role <> p_required_role THEN
    RAISE EXCEPTION 'Permission denied: % access is required.', p_required_role USING ERRCODE = '42501';
  END IF;

  RETURN QUERY SELECT v_uid, v_role;
END;
$$;

-- 1. create_membership: creates membership and optional initial payment atomically
CREATE OR REPLACE FUNCTION public.create_membership(
  p_member_id uuid,
  p_plan_id uuid,
  p_start_date date DEFAULT public.ist_today(),
  p_discount numeric DEFAULT 0,
  p_amount_paid numeric DEFAULT 0,
  p_method text DEFAULT NULL,
  p_reference_no text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_uid uuid;
  v_role text;
  v_member_archived_at timestamptz;
  v_plan record;
  v_discount numeric(10,2);
  v_amount_paid numeric(10,2);
  v_net_amount numeric(10,2);
  v_end_date date;
  v_membership_id uuid;
BEGIN
  SELECT c.user_id, c.user_role INTO v_uid, v_role FROM public._assert_caller() c;

  IF p_member_id IS NULL THEN
    RAISE EXCEPTION 'Member is required.' USING ERRCODE = '22023';
  END IF;

  IF p_plan_id IS NULL THEN
    RAISE EXCEPTION 'Plan is required.' USING ERRCODE = '22023';
  END IF;

  IF p_start_date IS NULL THEN
    RAISE EXCEPTION 'Start date is required.' USING ERRCODE = '22023';
  END IF;

  SELECT m.archived_at
    INTO v_member_archived_at
    FROM public.members m
   WHERE m.id = p_member_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_member_archived_at IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot assign a membership to an archived member.' USING ERRCODE = '22023';
  END IF;

  SELECT p.id, p.name, p.duration_months, p.price, p.is_active
    INTO v_plan
    FROM public.plans p
   WHERE p.id = p_plan_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected plan not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_plan.is_active IS NOT TRUE THEN
    RAISE EXCEPTION 'Selected plan (%) is inactive.', v_plan.name USING ERRCODE = '22023';
  END IF;

  v_discount := ROUND(COALESCE(p_discount, 0), 2);
  v_amount_paid := ROUND(COALESCE(p_amount_paid, 0), 2);

  IF v_discount < 0 THEN
    RAISE EXCEPTION 'Discount cannot be negative.' USING ERRCODE = '22023';
  END IF;

  IF v_role = 'staff' AND v_discount > 0 THEN
    RAISE EXCEPTION 'Staff members cannot apply discounts. Please ask an admin.' USING ERRCODE = '42501';
  END IF;

  IF v_discount > v_plan.price THEN
    RAISE EXCEPTION 'Discount cannot exceed the plan price (INR %).', v_plan.price USING ERRCODE = '22023';
  END IF;

  v_net_amount := v_plan.price - v_discount;

  IF v_amount_paid < 0 THEN
    RAISE EXCEPTION 'Initial payment cannot be negative.' USING ERRCODE = '22023';
  END IF;

  IF v_amount_paid > v_net_amount THEN
    RAISE EXCEPTION 'Payment amount (INR %) exceeds the net membership fee (INR %).', v_amount_paid, v_net_amount
      USING ERRCODE = '22023';
  END IF;

  IF v_amount_paid > 0 AND (p_method IS NULL OR p_method NOT IN ('cash', 'upi', 'card', 'bank_transfer')) THEN
    RAISE EXCEPTION 'Select a valid payment method (cash, upi, card, or bank_transfer).' USING ERRCODE = '22023';
  END IF;

  v_end_date := (p_start_date + make_interval(months => v_plan.duration_months))::date - 1;

  BEGIN
    INSERT INTO public.memberships (
      member_id,
      plan_id,
      start_date,
      end_date,
      price,
      discount,
      created_by
    )
    VALUES (
      p_member_id,
      p_plan_id,
      p_start_date,
      v_end_date,
      v_plan.price,
      v_discount,
      v_uid
    )
    RETURNING id INTO v_membership_id;
  EXCEPTION
    WHEN exclusion_violation THEN
      RAISE EXCEPTION 'This membership overlaps with an existing active or scheduled membership for this member.'
        USING ERRCODE = '23P01';
  END;

  IF v_amount_paid > 0 THEN
    INSERT INTO public.payments (
      membership_id,
      amount,
      method,
      reference_no,
      paid_at,
      status,
      recorded_by
    )
    VALUES (
      v_membership_id,
      v_amount_paid,
      p_method,
      NULLIF(btrim(p_reference_no), ''),
      clock_timestamp(),
      'completed',
      v_uid
    );
  END IF;

  RETURN v_membership_id;
END;
$$;

-- 2. record_payment: locks membership row and records a payment up to remaining balance
CREATE OR REPLACE FUNCTION public.record_payment(
  p_membership_id uuid,
  p_amount numeric,
  p_method text,
  p_reference_no text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_uid uuid;
  v_ms record;
  v_amount numeric(10,2);
  v_paid numeric(10,2);
  v_balance numeric(10,2);
  v_payment_id uuid;
BEGIN
  SELECT c.user_id INTO v_uid FROM public._assert_caller() c;

  IF p_membership_id IS NULL THEN
    RAISE EXCEPTION 'Membership is required.' USING ERRCODE = '22023';
  END IF;

  v_amount := ROUND(COALESCE(p_amount, 0), 2);
  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.' USING ERRCODE = '22023';
  END IF;

  IF p_method IS NULL OR p_method NOT IN ('cash', 'upi', 'card', 'bank_transfer') THEN
    RAISE EXCEPTION 'Select a valid payment method (cash, upi, card, or bank_transfer).' USING ERRCODE = '22023';
  END IF;

  -- Lock membership row to serialize concurrent payments
  SELECT ms.id, ms.price, ms.discount, ms.cancelled_at
    INTO v_ms
    FROM public.memberships ms
   WHERE ms.id = p_membership_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Membership not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_ms.cancelled_at IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot record payment for a cancelled membership.' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(SUM(p.amount), 0)::numeric(10,2)
    INTO v_paid
    FROM public.payments p
   WHERE p.membership_id = p_membership_id
     AND p.status = 'completed';

  v_balance := GREATEST((v_ms.price - v_ms.discount) - v_paid, 0)::numeric(10,2);

  IF v_balance <= 0 THEN
    RAISE EXCEPTION 'This membership is already fully paid.' USING ERRCODE = '22023';
  END IF;

  IF v_amount > v_balance THEN
    RAISE EXCEPTION 'Payment amount (INR %) exceeds the remaining balance (INR %).', v_amount, v_balance
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.payments (
    membership_id,
    amount,
    method,
    reference_no,
    paid_at,
    status,
    recorded_by
  )
  VALUES (
    p_membership_id,
    v_amount,
    p_method,
    NULLIF(btrim(p_reference_no), ''),
    clock_timestamp(),
    'completed',
    v_uid
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

-- 3. void_payment: admin only
CREATE OR REPLACE FUNCTION public.void_payment(
  p_payment_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_status text;
  v_reason text;
BEGIN
  PERFORM public._assert_caller('admin');

  IF p_payment_id IS NULL THEN
    RAISE EXCEPTION 'Payment ID is required.' USING ERRCODE = '22023';
  END IF;

  v_reason := btrim(COALESCE(p_reason, ''));
  IF length(v_reason) = 0 THEN
    RAISE EXCEPTION 'A reason is required to void a payment.' USING ERRCODE = '22023';
  END IF;

  SELECT p.status
    INTO v_status
    FROM public.payments p
   WHERE p.id = p_payment_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_status = 'void' THEN
    RAISE EXCEPTION 'This payment has already been voided.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.payments
     SET status = 'void',
         void_reason = v_reason
   WHERE id = p_payment_id;
END;
$$;

-- 4. cancel_membership: admin only
CREATE OR REPLACE FUNCTION public.cancel_membership(
  p_membership_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_cancelled_at timestamptz;
BEGIN
  PERFORM public._assert_caller('admin');

  IF p_membership_id IS NULL THEN
    RAISE EXCEPTION 'Membership ID is required.' USING ERRCODE = '22023';
  END IF;

  SELECT ms.cancelled_at
    INTO v_cancelled_at
    FROM public.memberships ms
   WHERE ms.id = p_membership_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Membership not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_cancelled_at IS NOT NULL THEN
    RAISE EXCEPTION 'This membership is already cancelled.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.memberships
     SET cancelled_at = clock_timestamp()
   WHERE id = p_membership_id;
END;
$$;

-- 5. check_in: reject archived members, members without an active membership, and already checked-in members
CREATE OR REPLACE FUNCTION public.check_in(
  p_member_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_uid uuid;
  v_today date := public.ist_today();
  v_archived_at timestamptz;
  v_has_active boolean;
  v_attendance_id uuid;
BEGIN
  SELECT c.user_id INTO v_uid FROM public._assert_caller() c;

  IF p_member_id IS NULL THEN
    RAISE EXCEPTION 'Member ID is required.' USING ERRCODE = '22023';
  END IF;

  SELECT m.archived_at
    INTO v_archived_at
    FROM public.members m
   WHERE m.id = p_member_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_archived_at IS NOT NULL THEN
    RAISE EXCEPTION 'Archived members cannot check in.' USING ERRCODE = '22023';
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM public.memberships ms
     WHERE ms.member_id = p_member_id
       AND ms.cancelled_at IS NULL
       AND ms.start_date <= v_today
       AND ms.end_date >= v_today
  ) INTO v_has_active;

  IF NOT v_has_active THEN
    RAISE EXCEPTION 'Member does not have an active membership for today.' USING ERRCODE = '22023';
  END IF;

  BEGIN
    INSERT INTO public.attendance (member_id, check_in_at, recorded_by)
    VALUES (p_member_id, clock_timestamp(), v_uid)
    RETURNING id INTO v_attendance_id;
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'Member is already checked in today.' USING ERRCODE = '23505';
  END;

  RETURN v_attendance_id;
END;
$$;

-- 6. check_out: close today's open attendance row
CREATE OR REPLACE FUNCTION public.check_out(
  p_member_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_today date := public.ist_today();
  v_att_id uuid;
  v_check_in_at timestamptz;
BEGIN
  PERFORM public._assert_caller();

  IF p_member_id IS NULL THEN
    RAISE EXCEPTION 'Member ID is required.' USING ERRCODE = '22023';
  END IF;

  SELECT a.id, a.check_in_at
    INTO v_att_id, v_check_in_at
    FROM public.attendance a
   WHERE a.member_id = p_member_id
     AND a.check_out_at IS NULL
     AND (a.check_in_at AT TIME ZONE 'Asia/Kolkata')::date = v_today
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member does not have an open check-in for today.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.attendance
     SET check_out_at = GREATEST(clock_timestamp(), v_check_in_at + interval '1 millisecond')
   WHERE id = v_att_id;

  RETURN v_att_id;
END;
$$;

-- 7. get_dashboard_stats: monthly_revenue is NULL for staff
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS TABLE (
  total_members bigint,
  active_memberships bigint,
  expiring_in_7_days bigint,
  todays_check_ins bigint,
  monthly_revenue numeric(10,2),
  total_dues numeric(10,2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
DECLARE
  v_role text;
  v_today date := public.ist_today();
  v_month_start date := date_trunc('month', v_today::timestamp)::date;
  v_next_month_start date := (date_trunc('month', v_today::timestamp) + interval '1 month')::date;
BEGIN
  SELECT c.user_role INTO v_role FROM public._assert_caller() c;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::bigint
       FROM public.members m
      WHERE m.archived_at IS NULL) AS total_members,
    (SELECT COUNT(*)::bigint
       FROM public.memberships ms
      WHERE ms.cancelled_at IS NULL
        AND ms.start_date <= v_today
        AND ms.end_date >= v_today) AS active_memberships,
    (SELECT COUNT(*)::bigint
       FROM public.memberships ms
      WHERE ms.cancelled_at IS NULL
        AND ms.start_date <= v_today
        AND ms.end_date >= v_today
        AND ms.end_date <= (v_today + 7)) AS expiring_in_7_days,
    (SELECT COUNT(*)::bigint
       FROM public.attendance a
      WHERE (a.check_in_at AT TIME ZONE 'Asia/Kolkata')::date = v_today) AS todays_check_ins,
    CASE
      WHEN v_role = 'admin' THEN
        (SELECT COALESCE(SUM(p.amount), 0)::numeric(10,2)
           FROM public.payments p
          WHERE p.status = 'completed'
            AND (p.paid_at AT TIME ZONE 'Asia/Kolkata')::date >= v_month_start
            AND (p.paid_at AT TIME ZONE 'Asia/Kolkata')::date < v_next_month_start)
      ELSE NULL::numeric(10,2)
    END AS monthly_revenue,
    (SELECT COALESCE(SUM(
        GREATEST((ms.price - ms.discount) - COALESCE(pay.paid_amount, 0), 0)
      ), 0)::numeric(10,2)
       FROM public.memberships ms
       LEFT JOIN (
         SELECT membership_id, SUM(amount)::numeric(10,2) AS paid_amount
           FROM public.payments
          WHERE status = 'completed'
          GROUP BY membership_id
       ) pay ON pay.membership_id = ms.id
      WHERE ms.cancelled_at IS NULL) AS total_dues;
END;
$$;

-- 8. get_revenue_report: admin only
CREATE OR REPLACE FUNCTION public.get_revenue_report(
  p_from date,
  p_to date
)
RETURNS TABLE (
  month date,
  total numeric(10,2),
  payment_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
BEGIN
  PERFORM public._assert_caller('admin');

  IF p_from IS NULL OR p_to IS NULL OR p_from > p_to THEN
    RAISE EXCEPTION 'Provide a valid date range where start date is on or before end date.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH months AS (
    SELECT generate_series(
      date_trunc('month', p_from::timestamp)::date,
      date_trunc('month', p_to::timestamp)::date,
      interval '1 month'
    )::date AS m
  ),
  agg AS (
    SELECT
      date_trunc('month', (p.paid_at AT TIME ZONE 'Asia/Kolkata'))::date AS m,
      SUM(p.amount)::numeric(10,2) AS total_amt,
      COUNT(*)::bigint AS cnt
    FROM public.payments p
    WHERE p.status = 'completed'
      AND (p.paid_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN p_from AND p_to
    GROUP BY 1
  )
  SELECT
    months.m AS month,
    COALESCE(agg.total_amt, 0)::numeric(10,2) AS total,
    COALESCE(agg.cnt, 0)::bigint AS payment_count
  FROM months
  LEFT JOIN agg ON agg.m = months.m
  ORDER BY months.m ASC;
END;
$$;

-- 9. get_attendance_report: active users
CREATE OR REPLACE FUNCTION public.get_attendance_report(
  p_from date,
  p_to date
)
RETURNS TABLE (
  day date,
  visits bigint,
  unique_members bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, pg_temp
AS $$
BEGIN
  PERFORM public._assert_caller();

  IF p_from IS NULL OR p_to IS NULL OR p_from > p_to THEN
    RAISE EXCEPTION 'Provide a valid date range where start date is on or before end date.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH days AS (
    SELECT generate_series(p_from, p_to, interval '1 day')::date AS d
  ),
  agg AS (
    SELECT
      (a.check_in_at AT TIME ZONE 'Asia/Kolkata')::date AS d,
      COUNT(*)::bigint AS visits_cnt,
      COUNT(DISTINCT a.member_id)::bigint AS unique_cnt
    FROM public.attendance a
    WHERE (a.check_in_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN p_from AND p_to
    GROUP BY 1
  )
  SELECT
    days.d AS day,
    COALESCE(agg.visits_cnt, 0)::bigint AS visits,
    COALESCE(agg.unique_cnt, 0)::bigint AS unique_members
  FROM days
  LEFT JOIN agg ON agg.d = days.d
  ORDER BY days.d ASC;
END;
$$;

-- Function execute privileges: revoke from PUBLIC and anon, grant RPCs to authenticated
REVOKE ALL ON FUNCTION public._assert_caller(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ist_today() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ist_today() TO authenticated;

REVOKE ALL ON FUNCTION public.generate_member_code() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_member_code() TO authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_member_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_membership_dates() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_payment_delete() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.create_membership(uuid, uuid, date, numeric, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_membership(uuid, uuid, date, numeric, numeric, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.record_payment(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_payment(uuid, numeric, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.void_payment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.void_payment(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.cancel_membership(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_membership(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.check_in(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_in(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.check_out(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_out(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;

REVOKE ALL ON FUNCTION public.get_revenue_report(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_revenue_report(date, date) TO authenticated;

REVOKE ALL ON FUNCTION public.get_attendance_report(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attendance_report(date, date) TO authenticated;
