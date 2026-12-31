'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { OtpInput } from '@/components/ui/OtpInput';
import { ResendCountdown } from '@/components/ui/ResendCountdown';
import { ArrowRight, Eye, EyeOff, Landmark, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';

const PaymentRibbon = dynamic(() => import('@/components/3d/PaymentRibbon'), { ssr: false });

type PasswordResetStep = 'email' | 'otp-verification' | 'new-password';

export default function ForgotPasswordPage() {
  const router = useRouter();

  // Password reset state
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Flow state
  const [step, setStep] = useState<PasswordResetStep>('email');
  const [resendCooldown, setResendCooldown] = useState(0);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (!/^[A-Za-z0-9+_.-]+@(.+)$/.test(email)) {
      setError('Please provide a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const initiateRes = await api.otpAuth.initiatePasswordReset({
        email: email.trim().toLowerCase(),
      });

      if (initiateRes.success) {
        setStep('otp-verification');
        setOtp('');
        setResendCooldown(initiateRes.secondsUntilResendAllowed || 0);
        setSuccess('If this email is registered, you will receive a password reset code shortly.');
      } else {
        setError(initiateRes.message || 'Failed to send password reset code.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Request failed. Try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!otp || otp.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    setLoading(true);
    try {
      // Move to password entry step (OTP is verified in the final step)
      setStep('new-password');
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!newPassword) {
      setError('Enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const verifyRes = await api.otpAuth.verifyPasswordReset({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
      });

      if (verifyRes.success) {
        setSuccess('Password reset successfully! Redirecting to sign in…');
        setTimeout(() => {
          router.push('/login');
        }, 1500);
      } else {
        setError(verifyRes.message || 'Password reset failed.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Password reset failed. Try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const resendRes = await api.otpAuth.initiatePasswordReset({
        email: email.trim().toLowerCase(),
      });
      if (resendRes.success) {
        setSuccess('New reset code sent to your email.');
        setResendCooldown(resendRes.secondsUntilResendAllowed || 60);
        setOtp('');
      } else {
        setError(resendRes.message || 'Failed to resend reset code.');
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
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-soft">Account access</p>
            <h1 className="max-w-xl font-display text-5xl font-semibold leading-[1.04] tracking-[-0.045em] text-ink xl:text-6xl">
              Reset your password
              <br />
              <span className="text-accent">securely.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-soft">
              We'll send a verification code to your email. Use it to set a new password for your SafePay account.
            </p>
          </div>

          <div className="relative z-10 max-w-md border-l border-accent pl-5">
            <ShieldCheck className="mb-3 text-accent" size={20} strokeWidth={1.6} />
            <p className="text-sm leading-6 text-ink">Your account is protected by email verification and SafePay security controls.</p>
          </div>
          <span className="pointer-events-none absolute bottom-6 right-8 font-display text-[180px] font-semibold leading-none text-accent/[0.035]">
            S
          </span>
        </section>

        <section className="flex items-center justify-center px-5 py-14 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-[430px]">
            {step === 'email' && (
              <>
                <div className="mb-9 lg:hidden">
                  <div className="mb-7 inline-flex h-11 w-11 items-center justify-center rounded-full border border-accent/20 bg-raised text-accent">
                    <Landmark size={20} strokeWidth={1.6} />
                  </div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-soft">Password reset</p>
                  <h1 className="font-display text-4xl font-semibold leading-tight tracking-[-0.04em]">Reset your password.</h1>
                </div>
                <div className="mb-8 hidden lg:block">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-soft">Account recovery</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Reset your password</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">Enter the email address associated with your SafePay account.</p>
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-5" noValidate>
                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} strokeWidth={1.7} />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        autoComplete="email"
                        required
                        aria-invalid={Boolean(error && !email.trim())}
                        className="h-12 w-full rounded-xl border border-accent/15 bg-page pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-muted hover:border-accent/30 focus:border-accent focus:ring-2 focus:ring-accent/25"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  {error && (
                    <div role="alert" aria-live="polite" className="rounded-xl border border-bad/25 bg-badbg/45 px-4 py-3 text-sm leading-5 text-bad">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div role="status" aria-live="polite" className="rounded-xl border border-ok/20 bg-raised px-4 py-3 text-sm leading-5 text-ok">
                      {success}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-page transition hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-wait disabled:opacity-65"
                  >
                    {loading ? 'Sending code…' : 'Send reset code'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>
                </form>

                <p className="mt-7 text-center text-sm text-muted">
                  Remember your password?{' '}
                  <Link href="/login" className="font-semibold text-accent underline decoration-accent/70 underline-offset-4 transition hover:text-ink">
                    Sign in
                  </Link>
                </p>
                <div className="mt-10 border-t border-accent/10 pt-5 text-center text-xs leading-5 text-muted">
                  If you need help, contact SafePay support.
                </div>
              </>
            )}

            {step === 'otp-verification' && (
              <>
                <div className="mb-8">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-soft">Verify your identity</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Enter your code</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">We sent a 6-digit code to {email}. Enter it to continue.</p>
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
                    {loading ? 'Verifying…' : 'Verify and continue'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>

                  <ResendCountdown initialSeconds={resendCooldown} onResendClick={handleResendOtp} isLoading={loading} error={null} />

                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setOtp('');
                      setError(null);
                      setSuccess(null);
                    }}
                    className="w-full text-center text-sm text-muted transition hover:text-ink"
                  >
                    Back to email entry
                  </button>
                </form>
              </>
            )}

            {step === 'new-password' && (
              <>
                <div className="mb-8">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-soft">Create new password</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Set a new password</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">Create a strong password to secure your SafePay account.</p>
                </div>

                <form onSubmit={handlePasswordReset} className="space-y-5" noValidate>
                  <div>
                    <label htmlFor="newPassword" className="mb-2 block text-sm font-medium text-ink">
                      New password
                    </label>
                    <div className="relative">
                      <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} strokeWidth={1.7} />
                      <input
                        id="newPassword"
                        name="newPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={6}
                        required
                        aria-invalid={Boolean(error && newPassword.length > 0 && newPassword.length < 6)}
                        className="h-12 w-full rounded-xl border border-accent/15 bg-page pl-11 pr-12 text-sm text-ink outline-none transition placeholder:text-muted hover:border-accent/30 focus:border-accent focus:ring-2 focus:ring-accent/25"
                        placeholder="At least 6 characters"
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

                  <div>
                    <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-ink">
                      Confirm password
                    </label>
                    <div className="relative">
                      <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} strokeWidth={1.7} />
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={6}
                        required
                        aria-invalid={Boolean(error && confirmPassword && newPassword !== confirmPassword)}
                        className="h-12 w-full rounded-xl border border-accent/15 bg-page pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-muted hover:border-accent/30 focus:border-accent focus:ring-2 focus:ring-accent/25"
                        placeholder="Repeat password"
                      />
                    </div>
                  </div>

                  <p className="text-xs leading-5 text-muted">Use at least 6 characters. Keep your password private.</p>

                  {error && (
                    <div role="alert" aria-live="polite" className="rounded-xl border border-bad/25 bg-badbg/45 px-4 py-3 text-sm leading-5 text-bad">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div role="status" aria-live="polite" className="rounded-xl border border-ok/20 bg-raised px-4 py-3 text-sm leading-5 text-ok">
                      {success}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-page transition hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-wait disabled:opacity-65"
                  >
                    {loading ? 'Resetting password…' : 'Reset password'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep('otp-verification');
                      setNewPassword('');
                      setConfirmPassword('');
                      setError(null);
                    }}
                    className="w-full text-center text-sm text-muted transition hover:text-ink"
                  >
                    Back to code entry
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
