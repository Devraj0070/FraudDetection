'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { OtpInput } from '@/components/ui/OtpInput';
import { ResendCountdown } from '@/components/ui/ResendCountdown';
import { ArrowRight, Eye, EyeOff, Landmark, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';

const PaymentRibbon = dynamic(() => import('@/components/3d/PaymentRibbon'), { ssr: false });

type LoginStep = 'credentials' | 'otp-verification';

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();

  // Login credentials state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Login flow state
  const [step, setStep] = useState<LoginStep>('credentials');
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCredentialsSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Enter your username and password to continue.');
      return;
    }

    setLoading(true);
    try {
      // Step 1: Send login OTP
      const initiateRes = await api.otpAuth.initiateLogin({
        username: username.trim(),
        password,
      });

      if (initiateRes.success) {
        setStep('otp-verification');
        setOtp('');
        setResendCooldown(initiateRes.secondsUntilResendAllowed || 0);
      } else {
        setError(initiateRes.message || 'Invalid username or password.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign in is unavailable right now. Try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!otp || otp.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    setLoading(true);
    try {
      // Step 2: Verify OTP and establish session
      const verifyRes = await api.otpAuth.verifyLogin({
        username: username.trim(),
        otp: otp.trim(),
      });

      if (verifyRes.success) {
        // Refresh session and redirect
        await refreshSession();
        const redirectUrl = verifyRes.role?.toUpperCase().includes('ADMIN') ? '/admin' : '/dashboard';
        router.push(redirectUrl);
      } else {
        setError(verifyRes.message || 'Invalid or expired sign-in code.');
        setOtp('');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign in failed. Try again shortly.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const resendRes = await api.otpAuth.resendLoginOtp(username.trim());
      if (resendRes.success) {
        setResendCooldown(resendRes.secondsUntilResendAllowed || 60);
        setOtp('');
      } else {
        setError(resendRes.message || 'Failed to resend sign-in code.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Resend failed. Try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-page text-ink selection:bg-accent selection:text-page">
      <Navbar />
      <main className="relative mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-[1440px] grid-cols-1 pt-16 lg:grid-cols-[1.04fr_0.96fr]">
        <section className="relative hidden min-h-[720px] overflow-hidden border-r border-accent/10 vivid px-12 py-16 lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden="true">
            <PaymentRibbon still className="h-full w-full" />
          </div>
          <div
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--raised)_/_0.96),rgb(var(--raised)_/_0.7)_68%,rgb(var(--raised)_/_0.28)),linear-gradient(0deg,rgb(var(--page)_/_0.72),transparent_42%)]"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <div className="mb-10 inline-flex h-12 w-12 items-center justify-center rounded-full border border-accent/25 bg-page/35 text-accent">
              <Landmark size={21} strokeWidth={1.6} />
            </div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-soft">A quieter way to bank</p>
            <h1 className="max-w-xl font-display text-5xl font-semibold leading-[1.04] tracking-[-0.045em] text-ink xl:text-6xl">
              Clarity and care,
              <br />
              <span className="text-accent">at every step.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-soft">
              Sign in to review your account, make a transfer, or see recent activity.
            </p>
          </div>

          <div className="relative z-10 max-w-md border-l border-accent pl-5">
            <ShieldCheck className="mb-3 text-accent" size={20} strokeWidth={1.6} />
            <p className="text-sm leading-6 text-ink">Your account access is protected by email verification and SafePay security controls.</p>
          </div>
          <span className="pointer-events-none absolute bottom-6 right-8 font-display text-[180px] font-semibold leading-none text-accent/[0.035]">
            S
          </span>
        </section>

        <section className="flex items-center justify-center px-5 py-14 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-[430px]">
            {step === 'credentials' ? (
              <>
                <div className="mb-9 lg:hidden">
                  <div className="mb-7 inline-flex h-11 w-11 items-center justify-center rounded-full border border-accent/20 bg-raised text-accent">
                    <Landmark size={20} strokeWidth={1.6} />
                  </div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-soft">SafePay account access</p>
                  <h1 className="font-display text-4xl font-semibold leading-tight tracking-[-0.04em]">Welcome back.</h1>
                </div>
                <div className="mb-8 hidden lg:block">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-soft">Your account</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Sign in to SafePay</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">Use the username and password associated with your account.</p>
                </div>

                <form onSubmit={handleCredentialsSubmit} className="space-y-5" noValidate>
                  <div>
                    <label htmlFor="username" className="mb-2 block text-sm font-medium text-ink">
                      Username
                    </label>
                    <div className="relative">
                      <UserRound aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} strokeWidth={1.7} />
                      <input
                        id="username"
                        name="username"
                        type="text"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="username"
                        required
                        aria-invalid={Boolean(error && !username.trim())}
                        className="h-12 w-full rounded-xl border border-accent/15 bg-page pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-muted hover:border-accent/30 focus:border-accent focus:ring-2 focus:ring-accent/25"
                        placeholder="Your username"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className="mb-2 block text-sm font-medium text-ink">
                      Password
                    </label>
                    <div className="relative">
                      <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} strokeWidth={1.7} />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                        aria-invalid={Boolean(error && !password)}
                        className="h-12 w-full rounded-xl border border-accent/15 bg-page pl-11 pr-12 text-sm text-ink outline-none transition placeholder:text-muted hover:border-accent/30 focus:border-accent focus:ring-2 focus:ring-accent/25"
                        placeholder="Enter your password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-ink/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div role="alert" aria-live="polite" className="rounded-xl border border-bad/25 bg-badbg/45 px-4 py-3 text-sm leading-5 text-bad">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-page transition hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-wait disabled:opacity-65"
                  >
                    {loading ? 'Sending verification code…' : 'Sign in'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>
                </form>

                <p className="mt-7 text-center text-sm text-muted">
                  New to SafePay?{' '}
                  <Link href="/register" className="font-semibold text-accent underline decoration-accent/70 underline-offset-4 transition hover:text-ink">
                    Open an account
                  </Link>
                </p>
                <div className="mt-10 border-t border-accent/10 pt-5 text-center text-xs leading-5 text-muted">
                  <Link href="/forgot-password" className="font-medium text-accent underline decoration-accent/70 underline-offset-4 transition hover:text-ink">
                    Forgot your password?
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="mb-8">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-soft">Verify your identity</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Enter your code</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">We sent a 6-digit code to your email. Enter it to complete your sign-in.</p>
                </div>

                <form onSubmit={handleOtpVerify} className="space-y-6" noValidate>
                  <div className="flex justify-center">
                    <OtpInput value={otp} onChange={setOtp} disabled={loading} error={Boolean(error)} autoFocus />
                  </div>

                  {error && (
                    <div role="alert" aria-live="polite" className="rounded-xl border border-bad/25 bg-badbg/45 px-4 py-3 text-sm leading-5 text-bad">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-page transition hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-wait disabled:opacity-65"
                  >
                    {loading ? 'Verifying…' : 'Verify and sign in'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>

                  <ResendCountdown initialSeconds={resendCooldown} onResendClick={handleResendOtp} isLoading={loading} error={null} />

                  <button
                    type="button"
                    onClick={() => {
                      setStep('credentials');
                      setOtp('');
                      setError(null);
                    }}
                    className="w-full text-center text-sm text-muted transition hover:text-ink"
                  >
                    Back to sign-in details
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
