interface ErrorLike {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

export function getErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected error occurred.';
  if (typeof error === 'string') return error;

  const err = error as ErrorLike;
  const code = err.code ?? '';
  const msg = err.message ?? '';

  if (code === '23505') {
    if (msg.includes('members_phone') || msg.includes('phone')) {
      return 'A member with this 10-digit phone number already exists.';
    }
    if (msg.includes('plans_name')) {
      return 'A plan with this name already exists.';
    }
    if (msg.includes('attendance')) {
      return 'Member is already checked in today.';
    }
    return msg || 'Duplicate record found.';
  }

  if (code === '23P01') {
    return 'This membership overlaps with an existing active or scheduled membership.';
  }

  if (code === '42501') {
    return msg || 'You do not have permission to perform this action.';
  }

  if (code === 'PGRST116') {
    return 'Requested record was not found.';
  }

  if (msg.includes('Invalid login credentials')) {
    return 'Incorrect email or password.';
  }

  if (msg.includes('Failed to fetch')) {
    return 'Network error. Please check your internet connection and Supabase configuration.';
  }

  return msg || 'Something went wrong. Please try again.';
}
