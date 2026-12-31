'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, AlertCircle, MailCheck } from 'lucide-react';
import { getApiErrorMessage, verifyEmail } from '@/lib/api';

type VerificationState = { status: 'ready' | 'checking' | 'success' | 'error'; message: string };

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [signIn, setSignIn] = useState(false);
  const [state, setState] = useState<VerificationState>({
    status: 'ready',
    message: 'Enter the password you chose when you signed up.',
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setState({ status: 'checking', message: 'Verifying your email address…' });
    try {
      const result = await verifyEmail(token, password);
      setState({ status: 'success', message: result.message });
      // A full load, so the header and settings pick up the new session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (result.user) window.location.assign('/overview');
      else setSignIn(true);
    } catch (error: unknown) {
      setState({ status: 'error', message: getApiErrorMessage(error) });
    }
  };

  const message = token ? state.message : 'This verification link is missing its security token.';
  const status = token ? state.status : 'error';
  return (
    <div className="w-full max-w-md">
      <div className="cp-card p-6 sm:p-8 space-y-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef8dc] text-[#0f3d32] mb-2">
          {status === 'success' ? (
            <CheckCircle2 className="h-6 w-6 text-[#0f6b53]" />
          ) : status === 'error' ? (
            <AlertCircle className="h-6 w-6 text-[#b91c1c]" />
          ) : (
            <MailCheck className="h-6 w-6 text-[#0f3d32]" />
          )}
        </div>

        <h1 className="font-head text-3xl font-semibold tracking-tight text-[#0b0f1a]">
          Email Verification
        </h1>

        <div
          role={status === 'error' ? 'alert' : 'status'}
          className={`rounded-lg p-4 text-xs sm:text-sm leading-relaxed ${
            status === 'success'
              ? 'border border-[#a7f3d0] bg-[#ecfdf5] text-[#0f6b53]'
              : status === 'error'
              ? 'border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]'
              : 'border border-[#e5e8ee] bg-[#f3efe7] text-[#55606e]'
          }`}
        >
          {message}
        </div>

        {token && status !== 'success' && (
          <form onSubmit={submit} className="space-y-3 text-left">
            <div>
              <label htmlFor="verify-password" className="block text-sm font-medium text-[#2b3140] mb-1.5">Password</label>
              <input id="verify-password" className="cp-input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="cp-btn-primary w-full" disabled={status === 'checking'}>Verify my email</button>
          </form>
        )}

        {status === 'success' && signIn && (
          <Link
            href="/login"
            className="cp-btn-primary w-full"
          >
            <span>Continue to Sign In</span>
          </Link>
        )}

        {status === 'error' && (
          <Link
            href="/login"
            className="cp-btn-secondary w-full"
          >
            Back to Sign In
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
      <Suspense
        fallback={
          <div className="cp-card p-8 text-center text-sm text-[#55606e]">
            Checking verification link…
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </main>
  );
}

