-- backend_tests.sql
-- Comprehensive SQL verification suite for RLS, role limits, constraints, and RPC functions.
-- Runs inside a transaction and rolls back at the end so it leaves no test artifacts.

BEGIN;

DO $$
DECLARE
  v_admin_id uuid := '11111111-1111-1111-1111-111111111111';
  v_staff_id uuid := '22222222-2222-2222-2222-222222222222';
  v_inactive_id uuid := '33333333-3333-3333-3333-333333333333';

  v_plan_id uuid;
  v_member_id uuid;
  v_archived_member_id uuid;
  v_expired_member_id uuid;
  v_ms_id uuid;
  v_ms2_id uuid;
  v_pay_id uuid;
  v_att_id uuid;
  v_today date := public.ist_today();

  v_count bigint;
  v_stats record;
  v_vm record;
  v_failed boolean;
BEGIN
  -- 0. Create synthetic auth users; trigger must auto-create inactive staff profiles
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES
    (v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'test-admin@gym.local', '', now(), '{}'::jsonb, '{"full_name":"Test Admin"}'::jsonb, now(), now()),
    (v_staff_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'test-staff@gym.local', '', now(), '{}'::jsonb, '{"full_name":"Test Staff"}'::jsonb, now(), now()),
    (v_inactive_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'test-inactive@gym.local', '', now(), '{}'::jsonb, '{"full_name":"Test Inactive"}'::jsonb, now(), now());

  -- Verify trigger created inactive staff profiles by default
  SELECT COUNT(*) INTO v_count
    FROM public.profiles
   WHERE id IN (v_admin_id, v_staff_id, v_inactive_id)
     AND role = 'staff'
     AND is_active = false;
  IF v_count <> 3 THEN
    RAISE EXCEPTION 'FAIL: auth.users trigger did not create 3 inactive staff profiles (got %).', v_count;
  END IF;

  -- Activate admin & staff profiles
  UPDATE public.profiles SET role = 'admin', is_active = true WHERE id = v_admin_id;
  UPDATE public.profiles SET role = 'staff', is_active = true WHERE id = v_staff_id;

  -- Create a test plan as owner/admin context
  INSERT INTO public.plans (name, duration_months, price, description, is_active)
  VALUES ('Test Monthly Plan', 1, 2000.00, 'Test plan', true)
  RETURNING id INTO v_plan_id;

  -- ============================================================================
  -- TEST 1: anon role is completely blocked
  -- ============================================================================
  SET LOCAL ROLE anon;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{}', true);

  v_failed := false;
  BEGIN
    PERFORM COUNT(*) FROM public.members;
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: anon could SELECT from public.members.';
  END IF;

  v_failed := false;
  BEGIN
    PERFORM COUNT(*) FROM public.v_members;
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: anon could SELECT from public.v_members.';
  END IF;

  v_failed := false;
  BEGIN
    PERFORM * FROM public.get_dashboard_stats();
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: anon could execute get_dashboard_stats().';
  END IF;

  RESET ROLE;

  -- ============================================================================
  -- TEST 2: Inactive authenticated user cannot read gym data or call RPCs
  -- ============================================================================
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_inactive_id::text, true);
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_inactive_id, 'role', 'authenticated')::text, true);

  SELECT COUNT(*) INTO v_count FROM public.plans;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: inactive user read % rows from plans.', v_count;
  END IF;

  v_failed := false;
  BEGIN
    PERFORM * FROM public.get_dashboard_stats();
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: inactive user could call get_dashboard_stats().';
  END IF;

  RESET ROLE;

  -- ============================================================================
  -- TEST 3: Active staff permissions & limits
  -- ============================================================================
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_staff_id::text, true);
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_staff_id, 'role', 'authenticated')::text, true);

  -- Staff can add a member (member_code auto-generated)
  INSERT INTO public.members (full_name, phone, gender)
  VALUES ('Test Member One', '9999900001', 'male')
  RETURNING id INTO v_member_id;

  -- Staff can edit active member
  UPDATE public.members SET address = 'Koramangala, Bengaluru' WHERE id = v_member_id;

  -- Staff CANNOT archive a member
  v_failed := false;
  BEGIN
    UPDATE public.members SET archived_at = now() WHERE id = v_member_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: staff was able to archive a member.';
  END IF;

  -- Staff CANNOT edit plans
  v_failed := false;
  BEGIN
    UPDATE public.plans SET price = 999.00 WHERE id = v_plan_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'FAIL: staff updated a plan.';
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;

  -- Staff CANNOT update profiles/roles
  UPDATE public.profiles SET role = 'admin' WHERE id = v_staff_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'FAIL: staff updated their own profile role.';
  END IF;

  -- Staff CANNOT write directly to memberships/payments/attendance tables
  v_failed := false;
  BEGIN
    INSERT INTO public.attendance (member_id) VALUES (v_member_id);
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: staff directly inserted into attendance without RPC.';
  END IF;

  -- Staff CANNOT sell membership with a discount > 0
  v_failed := false;
  BEGIN
    PERFORM public.create_membership(v_member_id, v_plan_id, v_today, 100.00, 1000.00, 'cash', NULL);
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: staff applied a discount on create_membership.';
  END IF;

  -- Staff CAN sell membership with 0 discount and partial payment
  v_ms_id := public.create_membership(v_member_id, v_plan_id, v_today, 0.00, 1200.00, 'upi', 'UPI-TEST-1');

  -- Verify end_date = start_date + 1 month - 1 day
  SELECT * INTO v_vm FROM public.v_memberships WHERE id = v_ms_id;
  IF v_vm.end_date <> ((v_today + interval '1 month')::date - 1) THEN
    RAISE EXCEPTION 'FAIL: end_date mismatch (got %, expected %).', v_vm.end_date, ((v_today + interval '1 month')::date - 1);
  END IF;
  IF v_vm.balance <> 800.00 OR v_vm.payment_status <> 'partial' THEN
    RAISE EXCEPTION 'FAIL: partial payment balance/status mismatch (balance=%, status=%).', v_vm.balance, v_vm.payment_status;
  END IF;

  -- Staff CANNOT see revenue totals in get_dashboard_stats or get_revenue_report
  SELECT * INTO v_stats FROM public.get_dashboard_stats();
  IF v_stats.monthly_revenue IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: staff received non-null monthly_revenue (%).', v_stats.monthly_revenue;
  END IF;

  v_failed := false;
  BEGIN
    PERFORM * FROM public.get_revenue_report(v_today - 30, v_today);
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: staff called get_revenue_report().';
  END IF;

  -- ============================================================================
  -- TEST 4: Overpayment rejected; exact remaining payment succeeds
  -- ============================================================================
  v_failed := false;
  BEGIN
    PERFORM public.record_payment(v_ms_id, 801.00, 'cash', NULL);
  EXCEPTION WHEN invalid_parameter_value THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: overpayment (801 vs balance 800) was not rejected.';
  END IF;

  v_pay_id := public.record_payment(v_ms_id, 800.00, 'cash', NULL);
  SELECT * INTO v_vm FROM public.v_memberships WHERE id = v_ms_id;
  IF v_vm.balance <> 0.00 OR v_vm.payment_status <> 'paid' THEN
    RAISE EXCEPTION 'FAIL: membership not marked paid after paying remaining balance.';
  END IF;

  -- Staff CANNOT void payment or cancel membership
  v_failed := false;
  BEGIN
    PERFORM public.void_payment(v_pay_id, 'Staff attempt');
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: staff voided a payment.';
  END IF;

  v_failed := false;
  BEGIN
    PERFORM public.cancel_membership(v_ms_id);
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: staff cancelled a membership.';
  END IF;

  -- ============================================================================
  -- TEST 5: Overlapping membership rejected
  -- ============================================================================
  v_failed := false;
  BEGIN
    PERFORM public.create_membership(v_member_id, v_plan_id, v_today + 5, 0.00, 0.00, NULL, NULL);
  EXCEPTION WHEN exclusion_violation THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: overlapping membership was allowed.';
  END IF;

  -- ============================================================================
  -- TEST 6: Double check-in rejected; check-out closes open row
  -- ============================================================================
  v_att_id := public.check_in(v_member_id);

  v_failed := false;
  BEGIN
    PERFORM public.check_in(v_member_id);
  EXCEPTION WHEN unique_violation THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: double check-in on same IST day was allowed.';
  END IF;

  PERFORM public.check_out(v_member_id);

  -- ============================================================================
  -- TEST 7: Admin privileges, void, cancel, archived/expired check-in rejection
  -- ============================================================================
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);

  -- Admin sees monthly_revenue and can run revenue report
  SELECT * INTO v_stats FROM public.get_dashboard_stats();
  IF v_stats.monthly_revenue IS NULL OR v_stats.monthly_revenue < 2000.00 THEN
    RAISE EXCEPTION 'FAIL: admin monthly_revenue missing or incorrect (%).', v_stats.monthly_revenue;
  END IF;
  PERFORM * FROM public.get_revenue_report(v_today - 30, v_today);

  -- Admin voids the second payment -> balance returns to 800
  PERFORM public.void_payment(v_pay_id, 'Test void reason');
  SELECT * INTO v_vm FROM public.v_memberships WHERE id = v_ms_id;
  IF v_vm.balance <> 800.00 OR v_vm.payment_status <> 'partial' THEN
    RAISE EXCEPTION 'FAIL: void_payment did not restore balance (got %, status %).', v_vm.balance, v_vm.payment_status;
  END IF;

  -- Admin cancels membership -> balance becomes 0, status becomes cancelled, and new overlapping membership succeeds
  PERFORM public.cancel_membership(v_ms_id);
  SELECT * INTO v_vm FROM public.v_memberships WHERE id = v_ms_id;
  IF v_vm.balance <> 0.00 OR v_vm.status <> 'cancelled' THEN
    RAISE EXCEPTION 'FAIL: cancel_membership failed (balance=%, status=%).', v_vm.balance, v_vm.status;
  END IF;

  v_ms2_id := public.create_membership(v_member_id, v_plan_id, v_today, 500.00, 1500.00, 'card', 'CARD-TEST-2');
  IF v_ms2_id IS NULL THEN
    RAISE EXCEPTION 'FAIL: admin could not create membership after cancelling prior one.';
  END IF;

  -- Archived member check-in fails
  INSERT INTO public.members (full_name, phone)
  VALUES ('Archived Test Member', '9999900002')
  RETURNING id INTO v_archived_member_id;
  UPDATE public.members SET archived_at = now() WHERE id = v_archived_member_id;

  v_failed := false;
  BEGIN
    PERFORM public.check_in(v_archived_member_id);
  EXCEPTION WHEN invalid_parameter_value THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: archived member was able to check in.';
  END IF;

  -- Expired member check-in fails
  INSERT INTO public.members (full_name, phone)
  VALUES ('Expired Test Member', '9999900003')
  RETURNING id INTO v_expired_member_id;
  PERFORM public.create_membership(v_expired_member_id, v_plan_id, (v_today - interval '2 months')::date, 0.00, 0.00, NULL, NULL);

  v_failed := false;
  BEGIN
    PERFORM public.check_in(v_expired_member_id);
  EXCEPTION WHEN invalid_parameter_value THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: expired member was able to check in.';
  END IF;

  RESET ROLE;
  RAISE NOTICE 'ALL BACKEND TESTS PASSED SUCCESSFULLY.';
END $$;

ROLLBACK;
