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
import { ArrowRight, Eye, EyeOff, Landmark, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';

const SafeHouse3D = dynamic(
  () => import('@/components/3d/SafeHouse3D').then((module) => module.SafeHouse3D),
  { ssr: false, loading: () => null },
);

type RegistrationStep = 'details' | 'otp-verification';

export default function RegisterPage() {
  const router = useRouter();

  // Registration details state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration flow state
  const [step, setStep] = useState<RegistrationStep>('details');
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegistrationSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    // Validation
    if (!username.trim()) {
      setError('Enter a username.');
      return;
    }
    if (username.length < 3 || username.length > 50) {
      setError('Username must be between 3 and 50 characters.');
      return;
    }
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (!/^[A-Za-z0-9+_.-]+@(.+)$/.test(email)) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter a password.');
      return;
    }
    if (password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      // Step 1: Initiate registration and send OTP
      const initiateRes = await api.otpAuth.initiateRegistration({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (initiateRes.success) {
        setStep('otp-verification');
        setOtp('');
        setResendCooldown(initiateRes.secondsUntilResendAllowed || 0);
        setSuccess('Verification code sent to your email. Please check your inbox.');
      } else {
        setError(initiateRes.message || 'Failed to send verification code.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Registration is unavailable right now. Try again shortly.');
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
      // Step 2: Verify OTP and complete registration
      const verifyRes = await api.otpAuth.verifyRegistration({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
        otp: otp.trim(),
      });

      if (verifyRes.success) {
        setSuccess('Account verified successfully! Redirecting to sign in…');
        setTimeout(() => {
          router.push('/login');
        }, 1500);
      } else {
        setError(verifyRes.message || 'Invalid or expired verification code.');
        setOtp('');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Verification failed. Try again shortly.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const resendRes = await api.otpAuth.resendRegistrationOtp(email.trim().toLowerCase());
      if (resendRes.success) {
        setSuccess('New verification code sent to your email.');
        setResendCooldown(resendRes.secondsUntilResendAllowed || 60);
        setOtp('');
      } else {
        setError(resendRes.message || 'Failed to resend verification code.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Resend failed. Try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#12291D] text-[#F5F0E6] selection:bg-[#8B5CF6] selection:text-white">
      <Navbar />
      <main className="relative mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-[1440px] grid-cols-1 pt-16 lg:grid-cols-[0.96fr_1.04fr]">
        <section className="relative hidden min-h-[760px] overflow-hidden border-r border-[#E8DCC4]/10 bg-[#1F3D2B] px-12 py-16 lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
            <SafeHouse3D presentation="authentication" className="h-full w-full" />
          </div>
          <div
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(31,61,43,0.96),rgba(31,61,43,0.7)_68%,rgba(31,61,43,0.28)),linear-gradient(0deg,rgba(18,41,29,0.72),transparent_42%)]"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <div className="mb-10 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#E8DCC4]/25 bg-[#12291D]/35 text-[#E8DCC4]">
              <Landmark size={21} strokeWidth={1.6} />
            </div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#D8C8A8]">Start with the essentials</p>
            <h1 className="max-w-lg font-display text-5xl font-semibold leading-[1.04] tracking-[-0.045em] text-[#F5F0E6] xl:text-6xl">
              A more considered
              <br />
              <span className="text-[#E8DCC4]">way to manage money.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-[#D8C8A8]">
              Create your SafePay account to review balances, send transfers, and keep track of your activity in one place.
            </p>
          </div>
          <div className="relative z-10 max-w-md border-l border-[#8B5CF6] pl-5">
            <ShieldCheck className="mb-3 text-[#E8DCC4]" size={20} strokeWidth={1.6} />
            <p className="text-sm leading-6 text-[#F5F0E6]">Your account is protected by email verification and existing SafePay security.</p>
          </div>
          <span className="pointer-events-none absolute bottom-6 left-8 font-display text-[180px] font-semibold leading-none text-[#E8DCC4]/[0.035]">
            S
          </span>
        </section>

        <section className="flex items-center justify-center px-5 py-12 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-[480px]">
            {step === 'details' ? (
              <>
                <div className="mb-8 lg:hidden">
                  <div className="mb-7 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] text-[#E8DCC4]">
                    <Landmark size={20} strokeWidth={1.6} />
                  </div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#D8C8A8]">SafePay account</p>
                  <h1 className="font-display text-4xl font-semibold leading-tight tracking-[-0.04em]">Open your account.</h1>
                </div>
                <div className="mb-7 hidden lg:block">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#D8C8A8]">Getting started</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Create your account</h2>
                  <p className="mt-2 text-sm leading-6 text-[#A9AA9D]">A few details are all you need to get started.</p>
                </div>

                <form onSubmit={handleRegistrationSubmit} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="username" className="mb-2 block text-sm font-medium">
                      Username
                    </label>
                    <div className="relative">
                      <UserRound aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A9AA9D]" size={18} strokeWidth={1.7} />
                      <input
                        id="username"
                        name="username"
                        type="text"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="username"
                        minLength={3}
                        maxLength={50}
                        required
                        aria-invalid={Boolean(error && !username.trim())}
                        className="h-12 w-full rounded-xl border border-[#E8DCC4]/15 bg-[#0D2117] pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A9AA9D] hover:border-[#E8DCC4]/30 focus:border-[#B7A1E8] focus:ring-2 focus:ring-[#8B5CF6]/25"
                        placeholder="Choose a username"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A9AA9D]" size={18} strokeWidth={1.7} />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        autoComplete="email"
                        required
                        aria-invalid={Boolean(error && !email.trim())}
                        className="h-12 w-full rounded-xl border border-[#E8DCC4]/15 bg-[#0D2117] pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A9AA9D] hover:border-[#E8DCC4]/30 focus:border-[#B7A1E8] focus:ring-2 focus:ring-[#8B5CF6]/25"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="password" className="mb-2 block text-sm font-medium">
                        Password
                      </label>
                      <div className="relative">
                        <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A9AA9D]" size={18} strokeWidth={1.7} />
                        <input
                          id="password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          autoComplete="new-password"
                          minLength={6}
                          required
                          aria-invalid={Boolean(error && password.length > 0 && password.length < 6)}
                          className="h-12 w-full rounded-xl border border-[#E8DCC4]/15 bg-[#0D2117] pl-11 pr-12 text-sm outline-none transition placeholder:text-[#A9AA9D] hover:border-[#E8DCC4]/30 focus:border-[#B7A1E8] focus:ring-2 focus:ring-[#8B5CF6]/25"
                          placeholder="At least 6 characters"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((visible) => !visible)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#A9AA9D] transition hover:bg-white/5 hover:text-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7A1E8]"
                        >
                          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">
                        Confirm password
                      </label>
                      <div className="relative">
                        <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A9AA9D]" size={18} strokeWidth={1.7} />
                        <input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={showPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(event) => setConfirmPassword(event.target.value)}
                          autoComplete="new-password"
                          minLength={6}
                          required
                          aria-invalid={Boolean(error && confirmPassword && password !== confirmPassword)}
                          className="h-12 w-full rounded-xl border border-[#E8DCC4]/15 bg-[#0D2117] pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A9AA9D] hover:border-[#E8DCC4]/30 focus:border-[#B7A1E8] focus:ring-2 focus:ring-[#8B5CF6]/25"
                          placeholder="Repeat password"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-5 text-[#A9AA9D]">Use at least 6 characters. Keep your password private.</p>
                  {error && (
                    <div role="alert" aria-live="polite" className="rounded-xl border border-[#FCA5A5]/25 bg-[#451B1D]/45 px-4 py-3 text-sm leading-5 text-[#FECACA]">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div role="status" aria-live="polite" className="rounded-xl border border-[#86EFAC]/20 bg-[#1F3D2B] px-4 py-3 text-sm leading-5 text-[#D1FAE5]">
                      {success}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E8DCC4] px-5 text-sm font-semibold text-[#12291D] transition hover:bg-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12291D] disabled:cursor-wait disabled:opacity-65"
                  >
                    {loading ? 'Sending verification code…' : 'Create account'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="mb-8">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#D8C8A8]">Verify your email</p>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">Enter your code</h2>
                  <p className="mt-2 text-sm leading-6 text-[#A9AA9D]">We sent a 6-digit code to {email}. Enter it below to complete your registration.</p>
                </div>

                <form onSubmit={handleOtpVerify} className="space-y-6" noValidate>
                  <div className="flex justify-center">
                    <OtpInput value={otp} onChange={setOtp} disabled={loading} error={Boolean(error)} autoFocus />
                  </div>

                  {error && (
                    <div role="alert" aria-live="polite" className="rounded-xl border border-[#FCA5A5]/25 bg-[#451B1D]/45 px-4 py-3 text-sm leading-5 text-[#FECACA]">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E8DCC4] px-5 text-sm font-semibold text-[#12291D] transition hover:bg-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12291D] disabled:cursor-wait disabled:opacity-65"
                  >
                    {loading ? 'Verifying…' : 'Verify and create account'}
                    {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>

                  <ResendCountdown initialSeconds={resendCooldown} onResendClick={handleResendOtp} isLoading={loading} error={null} />

                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setOtp('');
                      setError(null);
                      setSuccess(null);
                    }}
                    className="w-full text-center text-sm text-[#A9AA9D] transition hover:text-[#F5F0E6]"
                  >
                    Back to registration details
                  </button>
                </form>
              </>
            )}

            <p className="mt-7 text-center text-sm text-[#A9AA9D]">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-[#E8DCC4] underline decoration-[#8B5CF6]/70 underline-offset-4 transition hover:text-[#F5F0E6]">
                Sign in
              </Link>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
