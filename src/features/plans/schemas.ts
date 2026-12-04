import { z } from 'zod';

export const planFormSchema = z.object({
  name: z.string().trim().min(2, 'Plan name must be at least 2 characters.').max(80),
  duration_months: z.union([z.literal(1), z.literal(3), z.literal(12)], {
    errorMap: () => ({ message: 'Duration must be 1, 3, or 12 months.' }),
  }),
  price: z.coerce
    .number()
    .min(0, 'Price cannot be negative.')
    .max(1000000, 'Price is too high.'),
  description: z.string().trim().max(300),
  is_active: z.boolean(),
});

export type PlanFormValues = z.infer<typeof planFormSchema>;

export const assignMembershipSchema = z
  .object({
    plan_id: z.string().uuid('Select a membership plan.'),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid start date.'),
    discount: z.coerce.number().min(0, 'Discount cannot be negative.'),
    amount_paid: z.coerce.number().min(0, 'Amount paid cannot be negative.'),
    method: z.enum(['', 'cash', 'upi', 'card', 'bank_transfer']),
    reference_no: z.string().trim().max(100),
  })
  .superRefine((data, ctx) => {
    if (data.amount_paid > 0 && !data.method) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a payment method when recording an initial payment.',
        path: ['method'],
      });
    }
  });

export type AssignMembershipValues = z.infer<typeof assignMembershipSchema>;
