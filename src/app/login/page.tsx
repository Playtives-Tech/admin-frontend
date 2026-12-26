'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import QRCode from 'qrcode';
import { useAuth } from '@/components/providers/auth-provider';
import { ApiError } from '@/lib/api';
import {
  loginAdmin,
  setupAdminMfa,
  verifyAdminMfa,
  type AdminLoginResponse,
  type AdminMfaChallenge,
} from '@/lib/services/auth-service';
import { cn } from '@/lib/utils';
import { decodeToken } from '@/lib/auth';
import { navItems } from '@/components/dashboard/nav-items';

export default function LoginPage(): React.JSX.Element {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [challenge, setChallenge] = useState<AdminMfaChallenge | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [completed, setCompleted] = useState<
    (AdminLoginResponse & { recoveryCodes: string[] }) | null
  >(null);

  function completeLogin(response: AdminLoginResponse): void {
    if (
      !response ||
      typeof response.accessToken !== 'string' ||
      !response.user ||
      !Array.isArray(response.user.roles)
    )
      throw new Error('Sign-in response is incomplete. Please refresh and try again.');
    if (!response.user.roles.some((role) => role === 'ADMIN' || role === 'SUPER_ADMIN'))
      throw new Error('Admin access is required');
    login(response.accessToken);
    const payload = decodeToken(response.accessToken);
    const sections = Array.isArray(payload?.adminSections) ? payload.adminSections : null;
    const firstSection = sections
      ? navItems.find((item) => sections.includes(item.href.slice(1)))?.href
      : null;
    router.replace(firstSection ?? '/overview');
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setIsPending(true);
    try {
      if (!email || !password) {
        throw new Error('Email and password are required');
      }
      const response = await loginAdmin(email.trim().toLowerCase(), password);
      if ('mfaRequired' in response) {
        setPassword('');
        setChallenge(response);
        if (response.setupRequired) {
          const details = await setupAdminMfa(response.challengeToken);
          setSetup({
            secret: details.secret,
            qr: await QRCode.toDataURL(details.otpauthUrl, { width: 220, margin: 1 }),
          });
        }
      } else completeLogin(response);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setIsPending(false);
    }
  }

  async function handleMfa(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!challenge) return;
    setError('');
    setIsPending(true);
    try {
      const response = await verifyAdminMfa(challenge.challengeToken, code);
      if (response.recoveryCodes?.length) {
        setSetup(null);
        setChallenge(null);
        setCompleted({ ...response, recoveryCodes: response.recoveryCodes });
      } else completeLogin(response);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not verify the code');
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="app-background flex min-h-dvh items-center justify-center px-4">
      <div className="w-full min-w-0 max-w-sm">
        {/* Logo / wordmark */}
        <div className="mb-10 text-center">
          <Image
            src="/playtives-logo-dark.png"
            alt="Playtives"
            width={208}
            height={50}
            className="mx-auto h-12 w-auto object-contain"
          />
          <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-brand">
            Admin workspace
          </p>
          <p className="text-sm text-muted-foreground">
            {completed
              ? 'Keep your recovery codes safe'
              : challenge
                ? 'Verify your administrator sign-in'
                : 'Sign in to your admin workspace'}
          </p>
        </div>

        {/* Card */}
        <div className="app-surface min-w-0 rounded-2xl border px-8 py-8 shadow-sm">
          {completed ? (
            <div className="grid gap-5">
              <h1 className="text-lg font-semibold">Save your recovery codes</h1>
              <p className="text-sm text-muted-foreground">
                Each code works once if you lose your authenticator. Store them somewhere private.
                They will not be shown again.
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-xl border bg-muted p-4 font-mono text-sm">
                {completed.recoveryCodes.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => completeLogin(completed)}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-semibold text-brand-foreground"
              >
                I’ve saved these codes
              </button>
            </div>
          ) : challenge ? (
            <form onSubmit={handleMfa} className="grid min-w-0 gap-5">
              <h1 className="text-lg font-semibold">
                {setup
                  ? 'Set up your authenticator'
                  : useRecovery
                    ? 'Recovery code'
                    : 'Authenticator code'}
              </h1>
              {setup ? (
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>Scan this code in your authenticator app, then enter its six-digit code.</p>
                  {/* The QR is generated locally; the secret is never sent to a QR service. */}
                  <Image
                    src={setup.qr}
                    alt="Authenticator setup QR code"
                    width={220}
                    height={220}
                    unoptimized
                    className="mx-auto rounded-lg border bg-white p-2"
                  />
                  <p className="break-all text-xs">
                    Can’t scan? Enter this key manually:{' '}
                    <strong className="text-foreground">{setup.secret}</strong>
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Enter the current code from your authenticator app.
                </p>
              )}
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500"
                >
                  {error}
                </div>
              )}
              <div className="grid min-w-0 gap-1.5">
                <label htmlFor="mfa-code" className="text-sm font-medium">
                  {useRecovery ? 'Recovery code' : 'Six-digit code'}
                </label>
                <input
                  id="mfa-code"
                  autoFocus
                  autoComplete={useRecovery ? 'off' : 'one-time-code'}
                  inputMode={useRecovery ? 'text' : 'numeric'}
                  pattern={useRecovery ? '[A-Fa-f0-9]{5}-[A-Fa-f0-9]{5}' : '[0-9]{6}'}
                  maxLength={useRecovery ? 11 : 6}
                  value={code}
                  onChange={(event) =>
                    setCode(
                      useRecovery
                        ? event.target.value
                            .toUpperCase()
                            .replace(/[^A-F0-9-]/g, '')
                            .slice(0, 11)
                        : event.target.value.replace(/\D/g, '').slice(0, 6),
                    )
                  }
                  className="box-border w-full min-w-0 rounded-xl border bg-muted px-4 py-2.5 text-center font-mono text-lg tracking-[.3em] outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/25"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isPending || code.length !== (useRecovery ? 11 : 6)}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-60"
              >
                {isPending ? 'Verifying…' : 'Verify and sign in'}
              </button>
              {!setup ? (
                <button
                  type="button"
                  onClick={() => {
                    setUseRecovery((current) => !current);
                    setCode('');
                    setError('');
                  }}
                  className="text-sm font-medium text-brand"
                >
                  {useRecovery ? 'Use authenticator code' : 'Use a recovery code'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setChallenge(null);
                  setSetup(null);
                  setCode('');
                  setError('');
                }}
                className="text-sm font-medium text-brand"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="grid min-w-0 gap-5">
              {/* Error banner */}
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500"
                >
                  {error}
                </div>
              )}

              {/* Email */}
              <div className="grid min-w-0 gap-1.5">
                <label htmlFor="email" className="text-sm font-medium">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@playtives.com"
                  className={cn(
                    'box-border w-full min-w-0 rounded-xl border bg-muted px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground',
                    'outline-none ring-offset-background transition',
                    'focus:border-brand/50 focus:ring-2 focus:ring-brand/25',
                  )}
                />
              </div>

              {/* Password */}
              <div className="grid min-w-0 gap-1.5">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={cn(
                    'box-border w-full min-w-0 rounded-xl border bg-muted px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground',
                    'outline-none ring-offset-background transition',
                    'focus:border-brand/50 focus:ring-2 focus:ring-brand/25',
                  )}
                />
              </div>

              {/* Submit */}
              <button
                id="login-submit"
                type="submit"
                disabled={isPending}
                className={cn(
                  'mt-1 w-full rounded-xl bg-brand py-2.5 text-sm font-semibold text-brand-foreground',
                  'transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                {isPending ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Playtives Admin — restricted access
        </p>
      </div>
    </main>
  );
}
