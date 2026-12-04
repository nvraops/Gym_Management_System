-- seed.sql
-- Populates sample plans (Monthly, Quarterly, Yearly) and 20 fictional members
-- with memberships, payments (including partial, unpaid, void, multi-month history),
-- and attendance records in Asia/Kolkata time.
-- Safe to run once on a fresh database (skips if members already exist).

DO $$
DECLARE
  v_today date := public.ist_today();
  v_monthly_id uuid;
  v_quarterly_id uuid;
  v_yearly_id uuid;

  m1 uuid;  m2 uuid;  m3 uuid;  m4 uuid;  m5 uuid;
  m6 uuid;  m7 uuid;  m8 uuid;  m9 uuid;  m10 uuid;
  m11 uuid; m12 uuid; m13 uuid; m14 uuid; m15 uuid;
  m16 uuid; m17 uuid; m18 uuid; m19 uuid; m20 uuid;

  ms_id uuid;
  v_end date;
BEGIN
  -- Seed plans idempotently
  INSERT INTO public.plans (name, duration_months, price, description, is_active)
  VALUES
    ('Monthly', 1, 1500.00, 'Full gym floor, cardio zone, and general trainer guidance for 1 month.', true),
    ('Quarterly', 3, 4000.00, '3-month all-access membership with locker facility and body composition check.', true),
    ('Yearly', 12, 14000.00, 'Annual all-access plan with 2 complimentary personal training sessions.', true)
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO v_monthly_id FROM public.plans WHERE name = 'Monthly';
  SELECT id INTO v_quarterly_id FROM public.plans WHERE name = 'Quarterly';
  SELECT id INTO v_yearly_id FROM public.plans WHERE name = 'Yearly';

  -- Skip member/membership/payment/attendance seeding if already populated
  IF EXISTS (SELECT 1 FROM public.members LIMIT 1) THEN
    RAISE NOTICE 'Members already exist; skipping member seed.';
    RETURN;
  END IF;

  -- Insert 20 fictional members
  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Aarav Sharma', '9876543201', 'aarav.sharma@example.in', 'male', '1995-04-12', 'Indiranagar, Bengaluru', 'Priya Sharma - 9876543101', v_today - 150)
  RETURNING id INTO m1;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Diya Patel', '9876543202', 'diya.patel@example.in', 'female', '1998-08-23', 'Navrangpura, Ahmedabad', 'Kiran Patel - 9876543102', v_today - 90)
  RETURNING id INTO m2;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Rohan Kulkarni', '9876543203', 'rohan.kulkarni@example.in', 'male', '1992-11-05', 'Kothrud, Pune', 'Sunita Kulkarni - 9876543103', v_today - 100)
  RETURNING id INTO m3;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Ananya Nair', '9876543204', 'ananya.nair@example.in', 'female', '1997-01-19', 'Panampilly Nagar, Kochi', 'Rajesh Nair - 9876543104', v_today - 125)
  RETURNING id INTO m4;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Vikram Singh', '9876543205', 'vikram.singh@example.in', 'male', '1990-06-30', 'Malviya Nagar, Jaipur', 'Meera Singh - 9876543105', v_today - 40)
  RETURNING id INTO m5;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Sneha Reddy', '9876543206', 'sneha.reddy@example.in', 'female', '1996-03-14', 'Jubilee Hills, Hyderabad', 'Ramesh Reddy - 9876543106', v_today - 150)
  RETURNING id INTO m6;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Kabir Malhotra', '9876543207', 'kabir.malhotra@example.in', 'male', '1994-09-09', 'Saket, New Delhi', 'Neha Malhotra - 9876543107', v_today - 60)
  RETURNING id INTO m7;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Meera Iyer', '9876543208', 'meera.iyer@example.in', 'female', '1999-12-02', 'Adyar, Chennai', 'Subramanian Iyer - 9876543108', v_today - 130)
  RETURNING id INTO m8;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Arjun Deshmukh', '9876543209', 'arjun.deshmukh@example.in', 'male', '1993-07-17', 'Shivajinagar, Pune', 'Pallavi Deshmukh - 9876543109', v_today - 10)
  RETURNING id INTO m9;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Pooja Verma', '9876543210', 'pooja.verma@example.in', 'female', '1995-10-28', 'Gomti Nagar, Lucknow', 'Anil Verma - 9876543110', v_today - 160)
  RETURNING id INTO m10;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Siddharth Joshi', '9876543211', 'siddharth.joshi@example.in', 'male', '1991-02-11', 'Bandra West, Mumbai', 'Kavita Joshi - 9876543111', v_today - 35)
  RETURNING id INTO m11;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Nandini Bose', '9876543212', 'nandini.bose@example.in', 'female', '1997-05-22', 'Salt Lake, Kolkata', 'Saurav Bose - 9876543112', v_today - 30)
  RETURNING id INTO m12;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Karthik Rao', '9876543213', 'karthik.rao@example.in', 'male', '1996-09-16', 'Jayanagar, Bengaluru', 'Lakshmi Rao - 9876543113', v_today - 32)
  RETURNING id INTO m13;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Ishita Gupta', '9876543214', 'ishita.gupta@example.in', 'female', '1998-07-04', 'Sector 18, Noida', 'Vivek Gupta - 9876543114', v_today - 35)
  RETURNING id INTO m14;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Devansh Mehta', '9876543215', 'devansh.mehta@example.in', 'male', '1989-12-25', 'Alkapuri, Vadodara', 'Ritu Mehta - 9876543115', v_today - 75)
  RETURNING id INTO m15;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Tanvi Kulkarni', '9876543216', 'tanvi.kulkarni@example.in', 'female', '1994-03-08', 'Dadar, Mumbai', 'Nikhil Kulkarni - 9876543116', v_today - 135)
  RETURNING id INTO m16;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Pranav Menon', '9876543217', 'pranav.menon@example.in', 'male', '1993-01-29', 'Edappally, Kochi', 'Deepa Menon - 9876543117', v_today - 50)
  RETURNING id INTO m17;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Riya Chatterjee', '9876543218', 'riya.chatterjee@example.in', 'female', '2000-06-15', 'Ballygunge, Kolkata', 'Subir Chatterjee - 9876543118', v_today - 20)
  RETURNING id INTO m18;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on)
  VALUES ('Harshvardhan Tiwari', '9876543219', 'harsh.tiwari@example.in', 'other', '1996-11-18', 'Civil Lines, Prayagraj', 'Alka Tiwari - 9876543119', v_today - 2)
  RETURNING id INTO m19;

  INSERT INTO public.members (full_name, phone, email, gender, date_of_birth, address, emergency_contact, joined_on, archived_at)
  VALUES ('Zoya Khan', '9876543220', 'zoya.khan@example.in', 'female', '1995-02-07', 'Banjara Hills, Hyderabad', 'Imran Khan - 9876543120', v_today - 140, now() - interval '10 days')
  RETURNING id INTO m20;

  -- Memberships & Payments (historical + current)

  -- M1: Historical Monthly (5 months ago) + Current Yearly (paid)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m1, v_monthly_id, (v_today - interval '5 months')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'upi', 'UPI-50112233', (v_today - interval '5 months')::timestamptz + interval '10 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m1, v_yearly_id, v_today - 60, v_today, 14000.00, 1000.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 13000.00, 'bank_transfer', 'NEFT-8841209', (v_today - 60)::timestamptz + interval '11 hours', 'completed');

  -- M2: Active Quarterly (partial payment: 2000 of 4000 paid)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m2, v_quarterly_id, v_today - 30, v_today, 4000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 2000.00, 'upi', 'UPI-66120045', (v_today - 30)::timestamptz + interval '9 hours', 'completed');

  -- M3: Historical Monthly (3 months ago) + Current Monthly (paid with 200 discount)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m3, v_monthly_id, (v_today - interval '3 months')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'cash', NULL, (v_today - interval '3 months')::timestamptz + interval '18 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m3, v_monthly_id, v_today - 10, v_today, 1500.00, 200.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1300.00, 'card', 'CARD-991044', (v_today - 10)::timestamptz + interval '17 hours', 'completed');

  -- M4: Active Yearly (paid 4 months ago)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m4, v_yearly_id, (v_today - interval '4 months')::date, v_today, 14000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 14000.00, 'card', 'CARD-774312', (v_today - interval '4 months')::timestamptz + interval '12 hours', 'completed');

  -- M5: Active Quarterly (unpaid: 0 paid, 4000 due)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m5, v_quarterly_id, v_today - 15, v_today, 4000.00, 0.00);

  -- M6: Historical Quarterly (5 months ago) + Current Monthly (paid this month)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m6, v_quarterly_id, (v_today - interval '5 months')::date, v_today, 4000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 4000.00, 'upi', 'UPI-31209876', (v_today - interval '5 months')::timestamptz + interval '8 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m6, v_monthly_id, v_today - 3, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'upi', 'UPI-99881122', (v_today - 3)::timestamptz + interval '10 hours', 'completed');

  -- M7: Active Yearly (partial: 10000 paid in two installments, 4000 due)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m7, v_yearly_id, v_today - 45, v_today, 14000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES
    (ms_id, 7000.00, 'bank_transfer', 'IMPS-442190', (v_today - 45)::timestamptz + interval '14 hours', 'completed'),
    (ms_id, 3000.00, 'cash', NULL, (v_today - 2)::timestamptz + interval '16 hours', 'completed');

  -- M8: Historical Monthly (4 months ago) + Current Quarterly (paid)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m8, v_monthly_id, (v_today - interval '4 months')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'cash', NULL, (v_today - interval '4 months')::timestamptz + interval '19 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m8, v_quarterly_id, v_today - 20, v_today, 4000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 4000.00, 'upi', 'UPI-77889900', (v_today - 20)::timestamptz + interval '9 hours', 'completed');

  -- M9: Active Monthly (paid)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m9, v_monthly_id, v_today - 5, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'cash', NULL, (v_today - 5)::timestamptz + interval '7 hours', 'completed');

  -- M10: Historical Monthly (5 months ago) + Current Quarterly (paid)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m10, v_monthly_id, (v_today - interval '5 months')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'card', 'CARD-120034', (v_today - interval '5 months')::timestamptz + interval '11 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m10, v_quarterly_id, v_today - 25, v_today, 4000.00, 500.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 3500.00, 'upi', 'UPI-55443322', (v_today - 25)::timestamptz + interval '18 hours', 'completed');

  -- M11..M14: Expiring within 7 days (guaranteed [today, today+7] on every calendar month)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m11, v_monthly_id, v_today - 26, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'upi', 'UPI-11229900', (v_today - 26)::timestamptz + interval '9 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m12, v_monthly_id, v_today - 25, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1000.00, 'cash', NULL, (v_today - 25)::timestamptz + interval '17 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m13, v_monthly_id, v_today - 24, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'card', 'CARD-330912', (v_today - 24)::timestamptz + interval '10 hours', 'completed');

  -- M14: Expiring Monthly + Upcoming Quarterly renewal starting immediately after
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m14, v_monthly_id, v_today - 27, v_today, 1500.00, 0.00)
  RETURNING id, end_date INTO ms_id, v_end;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'upi', 'UPI-44556611', (v_today - 27)::timestamptz + interval '8 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m14, v_quarterly_id, v_end + 1, v_end + 1, 4000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 4000.00, 'upi', 'UPI-44556699', (v_today - 1)::timestamptz + interval '13 hours', 'completed');

  -- M15..M17: Expired memberships
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m15, v_monthly_id, (v_today - interval '2 months')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'cash', NULL, (v_today - interval '2 months')::timestamptz + interval '11 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m16, v_quarterly_id, (v_today - interval '4 months')::date, v_today, 4000.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 2500.00, 'upi', 'UPI-22334455', (v_today - interval '4 months')::timestamptz + interval '15 hours', 'completed');

  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m17, v_monthly_id, (v_today - interval '1 month' - interval '8 days')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'bank_transfer', 'NEFT-119023', (v_today - interval '1 month' - interval '8 days')::timestamptz + interval '10 hours', 'completed');

  -- M18: Cancelled membership with 1 voided payment (balance = 0)
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount, cancelled_at)
  VALUES (m18, v_monthly_id, v_today - 12, v_today, 1500.00, 0.00, now() - interval '3 days')
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status, void_reason)
  VALUES (ms_id, 1500.00, 'upi', 'UPI-ERR-001', (v_today - 12)::timestamptz + interval '12 hours', 'void', 'Duplicate UPI entry; membership cancelled');

  -- M19: Never subscribed ('none')

  -- M20: Archived member with old expired membership
  INSERT INTO public.memberships (member_id, plan_id, start_date, end_date, price, discount)
  VALUES (m20, v_monthly_id, (v_today - interval '3 months' - interval '15 days')::date, v_today, 1500.00, 0.00)
  RETURNING id INTO ms_id;
  INSERT INTO public.payments (membership_id, amount, method, reference_no, paid_at, status)
  VALUES (ms_id, 1500.00, 'cash', NULL, (v_today - interval '3 months' - interval '15 days')::timestamptz + interval '9 hours', 'completed');

  -- Attendance records (past 7 days + today in IST)
  -- Past days (completed sessions)
  INSERT INTO public.attendance (member_id, check_in_at, check_out_at)
  VALUES
    (m1,  ((v_today - 6)::text || ' 06:30:00+05:30')::timestamptz, ((v_today - 6)::text || ' 07:45:00+05:30')::timestamptz),
    (m2,  ((v_today - 6)::text || ' 07:15:00+05:30')::timestamptz, ((v_today - 6)::text || ' 08:30:00+05:30')::timestamptz),
    (m4,  ((v_today - 6)::text || ' 18:00:00+05:30')::timestamptz, ((v_today - 6)::text || ' 19:20:00+05:30')::timestamptz),
    (m7,  ((v_today - 6)::text || ' 18:30:00+05:30')::timestamptz, ((v_today - 6)::text || ' 19:50:00+05:30')::timestamptz),

    (m1,  ((v_today - 5)::text || ' 06:40:00+05:30')::timestamptz, ((v_today - 5)::text || ' 07:55:00+05:30')::timestamptz),
    (m3,  ((v_today - 5)::text || ' 17:45:00+05:30')::timestamptz, ((v_today - 5)::text || ' 19:00:00+05:30')::timestamptz),
    (m8,  ((v_today - 5)::text || ' 19:00:00+05:30')::timestamptz, ((v_today - 5)::text || ' 20:15:00+05:30')::timestamptz),

    (m2,  ((v_today - 4)::text || ' 07:05:00+05:30')::timestamptz, ((v_today - 4)::text || ' 08:15:00+05:30')::timestamptz),
    (m5,  ((v_today - 4)::text || ' 08:00:00+05:30')::timestamptz, ((v_today - 4)::text || ' 09:10:00+05:30')::timestamptz),
    (m10, ((v_today - 4)::text || ' 18:20:00+05:30')::timestamptz, ((v_today - 4)::text || ' 19:40:00+05:30')::timestamptz),
    (m11, ((v_today - 4)::text || ' 19:15:00+05:30')::timestamptz, ((v_today - 4)::text || ' 20:20:00+05:30')::timestamptz),

    (m1,  ((v_today - 3)::text || ' 06:35:00+05:30')::timestamptz, ((v_today - 3)::text || ' 07:50:00+05:30')::timestamptz),
    (m6,  ((v_today - 3)::text || ' 07:30:00+05:30')::timestamptz, ((v_today - 3)::text || ' 08:40:00+05:30')::timestamptz),
    (m9,  ((v_today - 3)::text || ' 17:50:00+05:30')::timestamptz, ((v_today - 3)::text || ' 19:10:00+05:30')::timestamptz),
    (m12, ((v_today - 3)::text || ' 18:45:00+05:30')::timestamptz, ((v_today - 3)::text || ' 19:55:00+05:30')::timestamptz),
    (m14, ((v_today - 3)::text || ' 19:00:00+05:30')::timestamptz, ((v_today - 3)::text || ' 20:10:00+05:30')::timestamptz),

    (m3,  ((v_today - 2)::text || ' 06:50:00+05:30')::timestamptz, ((v_today - 2)::text || ' 08:05:00+05:30')::timestamptz),
    (m4,  ((v_today - 2)::text || ' 07:20:00+05:30')::timestamptz, ((v_today - 2)::text || ' 08:30:00+05:30')::timestamptz),
    (m7,  ((v_today - 2)::text || ' 18:10:00+05:30')::timestamptz, ((v_today - 2)::text || ' 19:30:00+05:30')::timestamptz),
    (m13, ((v_today - 2)::text || ' 18:40:00+05:30')::timestamptz, ((v_today - 2)::text || ' 19:45:00+05:30')::timestamptz),

    (m1,  ((v_today - 1)::text || ' 06:30:00+05:30')::timestamptz, ((v_today - 1)::text || ' 07:40:00+05:30')::timestamptz),
    (m2,  ((v_today - 1)::text || ' 07:10:00+05:30')::timestamptz, ((v_today - 1)::text || ' 08:25:00+05:30')::timestamptz),
    (m5,  ((v_today - 1)::text || ' 17:30:00+05:30')::timestamptz, ((v_today - 1)::text || ' 18:50:00+05:30')::timestamptz),
    (m8,  ((v_today - 1)::text || ' 18:15:00+05:30')::timestamptz, ((v_today - 1)::text || ' 19:25:00+05:30')::timestamptz),
    (m10, ((v_today - 1)::text || ' 19:00:00+05:30')::timestamptz, ((v_today - 1)::text || ' 20:05:00+05:30')::timestamptz),
    (m11, ((v_today - 1)::text || ' 19:30:00+05:30')::timestamptz, ((v_today - 1)::text || ' 20:35:00+05:30')::timestamptz),

    -- Today: 2 completed + 4 currently checked in
    (m4,  (v_today::text || ' 06:15:00+05:30')::timestamptz, (v_today::text || ' 07:30:00+05:30')::timestamptz),
    (m7,  (v_today::text || ' 07:00:00+05:30')::timestamptz, (v_today::text || ' 08:15:00+05:30')::timestamptz),
    (m1,  (v_today::text || ' 17:30:00+05:30')::timestamptz, NULL),
    (m2,  (v_today::text || ' 17:45:00+05:30')::timestamptz, NULL),
    (m3,  (v_today::text || ' 18:00:00+05:30')::timestamptz, NULL),
    (m6,  (v_today::text || ' 18:10:00+05:30')::timestamptz, NULL);
END $$;
