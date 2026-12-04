import { z } from 'zod';
import { getISTTodayISO } from '@/lib/formatters';

export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

export const memberFormSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits.'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .or(z.literal('')),
  gender: z.enum(['', 'male', 'female', 'other']),
  date_of_birth: z.string().trim(),
  address: z.string().trim().max(300),
  emergency_contact: z.string().trim().max(160),
  joined_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid join date.'),
});

export type MemberFormValues = z.infer<typeof memberFormSchema>;

export function getDefaultMemberValues(): MemberFormValues {
  return {
    full_name: '',
    phone: '',
    email: '',
    gender: '',
    date_of_birth: '',
    address: '',
    emergency_contact: '',
    joined_on: getISTTodayISO(),
  };
}

export function validatePhotoFile(file: File): string | null {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type as (typeof ALLOWED_PHOTO_TYPES)[number])) {
    return 'Photo must be a JPG, PNG, WebP, or GIF image.';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return 'Photo size must be 2 MB or smaller.';
  }
  return null;
}
