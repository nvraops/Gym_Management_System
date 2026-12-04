import { z } from 'zod';

export const recordPaymentSchema = z.object({
  membership_id: z.string().uuid('Select a membership with balance due.'),
  amount: z.coerce
    .number()
    .positive('Payment amount must be greater than zero.')
    .max(1000000, 'Amount is too large.'),
  method: z.enum(['cash', 'upi', 'card', 'bank_transfer'], {
    errorMap: () => ({ message: 'Select a payment method.' }),
  }),
  reference_no: z.string().trim().max(100),
});

export type RecordPaymentValues = z.infer<typeof recordPaymentSchema>;

export const voidPaymentSchema = z.object({
  reason: z.string().trim().min(3, 'Enter a reason (at least 3 characters).').max(250),
});

export type VoidPaymentValues = z.infer<typeof voidPaymentSchema>;
