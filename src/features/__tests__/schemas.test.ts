import { describe, expect, it } from 'vitest';
import { loginSchema, resetPasswordSchema } from '@/features/auth/schemas';
import { memberFormSchema, validatePhotoFile } from '@/features/members/schemas';
import { assignMembershipSchema, planFormSchema } from '@/features/plans/schemas';
import { recordPaymentSchema, voidPaymentSchema } from '@/features/payments/schemas';

describe('Form validation schemas', () => {
  it('validates login credentials', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: '123' }).success).toBe(false);
    expect(
      loginSchema.safeParse({ email: 'staff@gym.in', password: 'password123' }).success,
    ).toBe(true);
  });

  it('validates matching reset passwords', () => {
    expect(
      resetPasswordSchema.safeParse({ password: 'password123', confirmPassword: 'other' }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({ password: 'password123', confirmPassword: 'password123' })
        .success,
    ).toBe(true);
  });

  it('requires 10-digit phone numbers for members', () => {
    const invalid = memberFormSchema.safeParse({
      full_name: 'Aarav Sharma',
      phone: '12345',
      email: '',
      gender: 'male',
      date_of_birth: '',
      address: '',
      emergency_contact: '',
      joined_on: '2026-12-04',
    });
    expect(invalid.success).toBe(false);

    const valid = memberFormSchema.safeParse({
      full_name: 'Aarav Sharma',
      phone: '9876543210',
      email: 'aarav@example.in',
      gender: 'male',
      date_of_birth: '1995-04-12',
      address: 'Bengaluru',
      emergency_contact: '9876543211',
      joined_on: '2026-12-04',
    });
    expect(valid.success).toBe(true);
  });

  it('validates photo file type and 2 MB limit', () => {
    const badType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validatePhotoFile(badType)).toMatch(/JPG, PNG, WebP, or GIF/);

    const okFile = new File(['abc'], 'avatar.png', { type: 'image/png' });
    expect(validatePhotoFile(okFile)).toBeNull();
  });

  it('enforces valid plan durations (1, 3, or 12)', () => {
    expect(
      planFormSchema.safeParse({
        name: 'Six Month',
        duration_months: 6,
        price: 7000,
        description: '',
        is_active: true,
      }).success,
    ).toBe(false);

    expect(
      planFormSchema.safeParse({
        name: 'Quarterly',
        duration_months: 3,
        price: 4000,
        description: '3 months',
        is_active: true,
      }).success,
    ).toBe(true);
  });

  it('requires payment method when initial payment > 0 on membership assignment', () => {
    const missingMethod = assignMembershipSchema.safeParse({
      plan_id: '11111111-1111-4111-8111-111111111111',
      start_date: '2026-12-04',
      discount: 0,
      amount_paid: 1500,
      method: '',
      reference_no: '',
    });
    expect(missingMethod.success).toBe(false);

    const unpaidOk = assignMembershipSchema.safeParse({
      plan_id: '11111111-1111-4111-8111-111111111111',
      start_date: '2026-12-04',
      discount: 0,
      amount_paid: 0,
      method: '',
      reference_no: '',
    });
    expect(unpaidOk.success).toBe(true);
  });

  it('validates payment recording and void reason', () => {
    expect(
      recordPaymentSchema.safeParse({
        membership_id: '11111111-1111-4111-8111-111111111111',
        amount: 0,
        method: 'upi',
        reference_no: '',
      }).success,
    ).toBe(false);

    expect(voidPaymentSchema.safeParse({ reason: 'ok' }).success).toBe(false);
    expect(voidPaymentSchema.safeParse({ reason: 'Duplicate entry' }).success).toBe(true);
  });
});
