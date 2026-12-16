import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, KeyRound, Loader2, Lock, MailCheck, User } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import ultronLogo from '@/assets/ultron-logo.png';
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
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 sm:px-8"
      style={{
        background: 'linear-gradient(135deg, #022C30 0%, #022C30 50%, #032030 50.05%, #032030 100%)',
      }}
    >
      <div className="relative z-10 grid w-full max-w-4xl items-center gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Brand Showcase Column */}
        <div className="animate-fade-up flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <div className="animate-float-subtle overflow-hidden rounded-2xl border border-white/15 bg-white p-2 shadow-2xl transition-transform duration-300 hover:scale-[1.02] sm:rounded-3xl sm:p-3">
            <img
              src={ultronLogo}
              alt="ULTRON GYM — Since 2026"
              className="h-24 w-auto rounded-xl object-contain sm:h-40 lg:h-52 lg:rounded-2xl"
            />
          </div>

          <div className="mt-4 space-y-1 sm:mt-5 sm:space-y-1.5">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#2DD4BF] uppercase sm:text-xs">
              Operations &amp; Front Desk
            </p>
            <p className="hidden max-w-xs text-sm leading-relaxed text-white/75 sm:block">
              Member check-ins, plan renewals, and INR fee collections in one place.
            </p>
          </div>
        </div>

        {/* Login / Reset Form Column */}
        <div className="animate-fade-up delay-2 mx-auto w-full max-w-[380px] space-y-5 lg:col-span-6">
          {!isSupabaseConfigured && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-300/30 bg-amber-950/50 p-4 text-xs text-amber-100"
            >
              <p className="font-semibold">Supabase environment not configured</p>
              <p className="mt-1 opacity-90">
                Copy <code className="font-mono-code">.env.example</code> to{' '}
                <code className="font-mono-code">.env</code> and set{' '}
                <code className="font-mono-code">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono-code">VITE_SUPABASE_PUBLISHABLE_KEY</code>.
              </p>
            </div>
          )}

          {inactiveNotice && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-300/30 bg-rose-950/50 p-4 text-xs text-rose-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <div>
                <p className="font-semibold">Account Inactive</p>
                <p className="mt-0.5 opacity-90">{inactiveNotice}</p>
              </div>
            </div>
          )}

          {!forgotMode ? (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-6" noValidate>
              <h1 className="text-center text-2xl font-bold tracking-[0.06em] text-white uppercase sm:text-[28px]">
                USER LOGIN
              </h1>

              <div className="space-y-5">
                {/* Email / Username Pill with Left White Icon Circle */}
                <div>
                  <div className="group relative flex h-13 items-center rounded-full bg-white/22 transition-all duration-200 focus-within:bg-white/28 focus-within:ring-2 focus-within:ring-white/30 hover:bg-white/26">
                    <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-white text-[#032030] shadow-sm transition-transform duration-200 group-focus-within:scale-105">
                      <User className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                    </div>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="Email / Username"
                      aria-label="Email address"
                      className="h-full w-full bg-transparent pr-6 pl-4 text-sm font-medium text-white placeholder:text-white/55 focus:outline-none"
                      {...loginForm.register('email')}
                    />
                  </div>
                  {loginForm.formState.errors.email?.message && (
                    <p role="alert" className="mt-1.5 pl-4 text-xs font-medium text-rose-300">
                      {loginForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                {/* Password Pill with Right White Icon Circle */}
                <div>
                  <div className="group relative flex h-13 items-center rounded-full bg-white/22 transition-all duration-200 focus-within:bg-white/28 focus-within:ring-2 focus-within:ring-white/30 hover:bg-white/26">
                    <input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Password"
                      aria-label="Password"
                      className="h-full w-full bg-transparent pr-4 pl-6 text-sm font-medium text-white placeholder:text-white/55 focus:outline-none"
                      {...loginForm.register('password')}
                    />
                    <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-white text-[#032030] shadow-sm transition-transform duration-200 group-focus-within:scale-105">
                      <Lock className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                    </div>
                  </div>
                  {loginForm.formState.errors.password?.message && (
                    <p role="alert" className="mt-1.5 pl-4 text-xs font-medium text-rose-300">
                      {loginForm.formState.errors.password.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!isSupabaseConfigured || loginForm.formState.isSubmitting}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-bold tracking-[0.08em] text-[#032030] uppercase shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-lg active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-60"
                >
                  {loginForm.formState.isSubmitting && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  LOGIN
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setResetSent(false);
                  }}
                  className="text-xs font-medium text-white/65 transition-colors hover:text-white"
                >
                  Forgot password?
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-center gap-2 text-center">
                <KeyRound className="h-5 w-5 text-white/80" aria-hidden="true" />
                <h1 className="text-2xl font-bold tracking-[0.06em] text-white uppercase">
                  RESET PASSWORD
                </h1>
              </div>

              {resetSent ? (
                <div className="space-y-5 rounded-3xl bg-white/12 p-6 text-center text-white">
                  <MailCheck className="mx-auto h-8 w-8 text-emerald-300" />
                  <p className="text-sm font-medium">Password reset email sent</p>
                  <p className="text-xs text-white/75">
                    Follow the link in your email to open the password update screen.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(false);
                      setResetSent(false);
                    }}
                    className="flex h-12 w-full items-center justify-center rounded-full bg-white text-xs font-bold tracking-[0.08em] text-[#032030] uppercase hover:bg-white/92"
                  >
                    Back to Login
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={forgotForm.handleSubmit(handleForgotPassword)}
                  className="space-y-5"
                  noValidate
                >
                  <p className="text-center text-xs text-white/75">
                    Enter your registered staff email and we will send a reset link.
                  </p>

                  <div>
                    <div className="relative flex h-13 items-center rounded-full bg-white/22 transition-colors focus-within:bg-white/28">
                      <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-white text-[#032030] shadow-sm">
                        <User className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                      </div>
                      <input
                        type="email"
                        autoComplete="email"
                        placeholder="staff@yourgym.in"
                        aria-label="Email address"
                        className="h-full w-full bg-transparent pr-6 pl-4 text-sm font-medium text-white placeholder:text-white/55 focus:outline-none"
                        {...forgotForm.register('email')}
                      />
                    </div>
                    {forgotForm.formState.errors.email?.message && (
                      <p role="alert" className="mt-1.5 pl-4 text-xs font-medium text-rose-300">
                        {forgotForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setForgotMode(false)}
                      className="flex h-12 flex-1 items-center justify-center rounded-full border border-white/30 text-xs font-bold tracking-[0.06em] text-white uppercase hover:bg-white/10"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={!isSupabaseConfigured || forgotForm.formState.isSubmitting}
                      className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white text-xs font-bold tracking-[0.06em] text-[#032030] uppercase hover:bg-white/92 disabled:opacity-60"
                    >
                      {forgotForm.formState.isSubmitting && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      Send Link
                    </button>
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
