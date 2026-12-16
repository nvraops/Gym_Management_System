import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { resetPasswordSchema, type ResetPasswordFormValues } from '../schemas';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [completed, setCompleted] = useState(false);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const handleSubmit = async (values: ResetPasswordFormValues) => {
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      toast({
        variant: 'error',
        title: 'Password update failed',
        description: getErrorMessage(error),
      });
      return;
    }
    setCompleted(true);
    toast({
      variant: 'success',
      title: 'Password updated',
      description: 'You can now sign in with your new password.',
    });
    await supabase.auth.signOut();
    window.setTimeout(() => {
      void navigate('/login', { replace: true });
    }, 1200);
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12"
      style={{
        background: 'linear-gradient(135deg, #022C30 0%, #022C30 50%, #032030 50.05%, #032030 100%)',
      }}
    >
      <div className="relative z-10 w-full max-w-[380px] space-y-6">
        <h1 className="text-center text-2xl font-bold tracking-[0.06em] text-white uppercase sm:text-[28px]">
          NEW PASSWORD
        </h1>

        {completed ? (
          <div className="space-y-4 rounded-3xl bg-white/12 p-6 text-center text-white">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-300" />
            <p className="text-sm font-medium">
              Password updated successfully. Redirecting to sign in...
            </p>
            <Link
              to="/login"
              className="inline-block text-xs font-semibold tracking-wide text-white/85 underline hover:text-white"
            >
              Go to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5" noValidate>
            <div>
              <div className="relative flex h-13 items-center rounded-full bg-white/22 transition-colors focus-within:bg-white/28">
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password (min 8 chars)"
                  aria-label="New password"
                  className="h-full w-full bg-transparent pr-4 pl-6 text-sm font-medium text-white placeholder:text-white/55 focus:outline-none"
                  {...form.register('password')}
                />
                <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-white text-[#032030] shadow-sm">
                  <Lock className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                </div>
              </div>
              {form.formState.errors.password?.message && (
                <p role="alert" className="mt-1.5 pl-4 text-xs font-medium text-rose-300">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <div>
              <div className="relative flex h-13 items-center rounded-full bg-white/22 transition-colors focus-within:bg-white/28">
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  aria-label="Confirm new password"
                  className="h-full w-full bg-transparent pr-4 pl-6 text-sm font-medium text-white placeholder:text-white/55 focus:outline-none"
                  {...form.register('confirmPassword')}
                />
                <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-white text-[#032030] shadow-sm">
                  <Lock className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                </div>
              </div>
              {form.formState.errors.confirmPassword?.message && (
                <p role="alert" className="mt-1.5 pl-4 text-xs font-medium text-rose-300">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-bold tracking-[0.08em] text-[#032030] uppercase shadow-sm transition-all hover:bg-white/92 active:scale-[0.99] disabled:opacity-60"
              >
                {form.formState.isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                UPDATE PASSWORD
              </button>
            </div>

            <div className="text-center">
              <Link
                to="/login"
                className="text-xs font-medium text-white/65 transition-colors hover:text-white"
              >
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
