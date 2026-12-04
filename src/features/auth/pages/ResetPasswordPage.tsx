import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-8 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-md dark:bg-orange-500">
            <Dumbbell className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
            Set New Password
          </h1>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {completed ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Password updated successfully. Redirecting to sign in...
              </p>
              <Link
                to="/login"
                className="inline-block text-sm font-medium text-orange-600 hover:underline dark:text-orange-400"
              >
                Go to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
              <Input
                label="New password"
                type="password"
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                error={form.formState.errors.password?.message}
                {...form.register('password')}
              />
              <Input
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                error={form.formState.errors.confirmPassword?.message}
                {...form.register('confirmPassword')}
              />
              <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
                Update password
              </Button>
              <div className="text-center">
                <Link
                  to="/login"
                  className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Back to sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
