-- 0003_views.sql
-- Read-only reporting/summary views with security_invoker = true.

CREATE OR REPLACE VIEW public.v_memberships
WITH (security_invoker = true) AS
SELECT
  ms.id,
  ms.member_id,
  ms.plan_id,
  m.full_name AS member_name,
  m.member_code,
  m.phone AS member_phone,
  m.archived_at AS member_archived_at,
  p.name AS plan_name,
  p.duration_months AS plan_duration_months,
  ms.start_date,
  ms.end_date,
  ms.price,
  ms.discount,
  (ms.price - ms.discount)::numeric(10,2) AS net_amount,
  COALESCE(pay.paid_amount, 0)::numeric(10,2) AS paid_amount,
  CASE
    WHEN ms.cancelled_at IS NOT NULL THEN 0::numeric(10,2)
    ELSE GREATEST((ms.price - ms.discount) - COALESCE(pay.paid_amount, 0), 0)::numeric(10,2)
  END AS balance,
  CASE
    WHEN COALESCE(pay.paid_amount, 0) >= (ms.price - ms.discount) THEN 'paid'
    WHEN COALESCE(pay.paid_amount, 0) > 0 THEN 'partial'
    ELSE 'unpaid'
  END AS payment_status,
  CASE
    WHEN ms.cancelled_at IS NOT NULL THEN 'cancelled'
    WHEN ms.start_date > public.ist_today() THEN 'upcoming'
    WHEN ms.end_date < public.ist_today() THEN 'expired'
    WHEN ms.end_date <= (public.ist_today() + 7) THEN 'expiring'
    ELSE 'active'
  END AS status,
  ms.cancelled_at,
  ms.created_by,
  ms.created_at,
  ms.updated_at
FROM public.memberships ms
JOIN public.members m ON m.id = ms.member_id
JOIN public.plans p ON p.id = ms.plan_id
LEFT JOIN (
  SELECT
    membership_id,
    SUM(amount)::numeric(10,2) AS paid_amount
  FROM public.payments
  WHERE status = 'completed'
  GROUP BY membership_id
) pay ON pay.membership_id = ms.id;

CREATE OR REPLACE VIEW public.v_members
WITH (security_invoker = true) AS
SELECT
  m.id,
  m.member_code,
  m.full_name,
  m.phone,
  m.email,
  m.gender,
  m.date_of_birth,
  m.address,
  m.emergency_contact,
  m.photo_path,
  m.joined_on,
  m.archived_at,
  m.created_at,
  m.updated_at,
  cm.id AS current_membership_id,
  cm.plan_id AS current_plan_id,
  cm.plan_name AS current_plan_name,
  cm.start_date,
  cm.end_date,
  COALESCE(cm.status, 'none') AS membership_status,
  COALESCE(dues.balance_due, 0)::numeric(10,2) AS balance_due
FROM public.members m
LEFT JOIN LATERAL (
  SELECT
    vm.id,
    vm.plan_id,
    vm.plan_name,
    vm.start_date,
    vm.end_date,
    vm.status
  FROM public.v_memberships vm
  WHERE vm.member_id = m.id
  ORDER BY
    CASE vm.status
      WHEN 'active' THEN 1
      WHEN 'expiring' THEN 1
      WHEN 'upcoming' THEN 2
      WHEN 'expired' THEN 3
      WHEN 'cancelled' THEN 4
      ELSE 5
    END ASC,
    CASE WHEN vm.status = 'upcoming' THEN vm.start_date END ASC,
    vm.end_date DESC,
    vm.created_at DESC
  LIMIT 1
) cm ON true
LEFT JOIN (
  SELECT
    member_id,
    SUM(balance)::numeric(10,2) AS balance_due
  FROM public.v_memberships
  GROUP BY member_id
) dues ON dues.member_id = m.id;
