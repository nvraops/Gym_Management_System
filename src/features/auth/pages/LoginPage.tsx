import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Dumbbell, KeyRound, MailCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import {
  forgotPasswordSchema,
  loginSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
} from '../schemas';

export default function LoginPage() {
  const { user, profile, loading, inactiveNotice, clearInactiveNotice } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const forgotForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  if (!loading && user && profile?.is_active) {
    const fromState = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    return <Navigate to={fromState || '/'} replace />;
  }

  const handleLogin = async (values: LoginFormValues) => {
    clearInactiveNotice();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      toast({
        variant: 'error',
        title: 'Sign in failed',
        description: getErrorMessage(error),
      });
    }
  };

  const handleForgotPassword = async (values: ForgotPasswordFormValues) => {
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast({
        variant: 'error',
        title: 'Could not send reset email',
        description: getErrorMessage(error),
      });
      return;
    }
    setResetSent(true);
    toast({
      variant: 'success',
      title: 'Reset link sent',
      description: 'Check your email inbox for the password reset link.',
    });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-8 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-md dark:bg-orange-500">
            <Dumbbell className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            IronPulse Gym
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Staff &amp; Administration Portal
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
          >
            <p className="font-semibold">Supabase environment not configured</p>
            <p className="mt-1 text-xs">
              Copy <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900">.env.example</code> to{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900">.env</code> and set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
            </p>
          </div>
        )}

        {inactiveNotice && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div>
              <p className="font-semibold">Account Inactive</p>
              <p className="mt-0.5 text-xs leading-relaxed">{inactiveNotice}</p>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {!forgotMode ? (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4" noValidate>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sign in</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Invite-only access. Contact an admin if you need an account.
                </p>
              </div>

              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="staff@yourgym.in"
                error={loginForm.formState.errors.email?.message}
                {...loginForm.register('email')}
              />

              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                error={loginForm.formState.errors.password?.message}
                {...loginForm.register('password')}
              />

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setResetSent(false);
                  }}
                  className="text-xs font-medium text-orange-600 hover:text-orange-700 focus-visible:outline-2 focus-visible:outline-orange-500 dark:text-orange-400 dark:hover:text-orange-300"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                className="w-full"
                loading={loginForm.formState.isSubmitting}
                disabled={!isSupabaseConfigured}
              >
                Sign in
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Reset password
                </h2>
              </div>

              {resetSent ? (
                <div className="space-y-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <div className="flex items-center gap-2 font-medium">
                    <MailCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span>Password reset email sent</span>
                  </div>
                  <p className="text-xs">
                    Follow the link in your email to open the password update screen.
                  </p>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setForgotMode(false);
                      setResetSent(false);
                    }}
                  >
                    Back to sign in
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={forgotForm.handleSubmit(handleForgotPassword)}
                  className="space-y-4"
                  noValidate
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enter your registered staff email and we will send you a password reset link.
                  </p>
                  <Input
                    label="Email address"
                    type="email"
                    autoComplete="email"
                    placeholder="staff@yourgym.in"
                    error={forgotForm.formState.errors.email?.message}
                    {...forgotForm.register('email')}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setForgotMode(false)}
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      loading={forgotForm.formState.isSubmitting}
                      disabled={!isSupabaseConfigured}
                    >
                      Send reset link
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
