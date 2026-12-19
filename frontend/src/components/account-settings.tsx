'use client';

import { useEffect, useState } from 'react';
import { api, getApiErrorMessage, type SessionUser } from '@/lib/api';

export function AccountSettings() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [recovery, setRecovery] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<{ user: SessionUser }>('/api/v1/auth/me').then((r) => setUser(r.data.user)).catch(() => {});
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e: unknown) {
      setError(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const download = () => run(async () => {
    const { data } = await api.get('/api/v1/account/export');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clearpath-my-data.json';
    link.click();
    URL.revokeObjectURL(url);
  });

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (user?.totpEnabled) {
        await api.post('/api/v1/account/2fa/disable', { code, password });
        setPassword('');
        setUser({ ...user, totpEnabled: false });
        setRecovery('');
      } else {
        const { data } = await api.post<{ recoveryCode: string }>('/api/v1/account/2fa/enable', { code });
        setRecovery(data.recoveryCode);
        setSecret('');
        setUser(user && { ...user, totpEnabled: true });
      }
      setCode('');
    });
  };

  const remove = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.delete('/api/v1/account', { data: { confirm } });
      // a full load clears every cached piece of the deleted account
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/');
    });
  };

  const signOutEverywhere = () => run(async () => {
    await api.post('/api/v1/auth/sessions/revoke');
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/login');
  });

  if (!user) return null;
  const staff = user.role !== 'USER';
  const passwordField = (
    <div>
      <label htmlFor="two-step-password" className="block text-xs font-medium text-[#2b3140] mb-1.5">Your password</label>
      <input id="two-step-password" className="cp-input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
    </div>
  );

  return (
    <>
      {error && <p role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#b91c1c]">{error}</p>}

      {(staff || user.totpEnabled) && (
        <section aria-labelledby="two-step-title" className="cp-card p-5 sm:p-6 space-y-3">
          <h2 id="two-step-title" className="font-head text-lg font-semibold">Two-step sign-in</h2>
          <p className="text-sm text-[#55606e]">{user.totpEnabled ? 'On. Signing in needs your password and a code from your phone.' : 'Your account can manage ClearPath, so protect it with a code from an authenticator app.'}</p>
          {recovery && (
            <p role="status" className="rounded-lg border border-[#c4e58f] bg-[#eef8dc] p-3 text-sm">
              Save this recovery code now; it is shown only once. <code className="mt-1 block break-all font-semibold">{recovery}</code>
            </p>
          )}
          {!user.totpEnabled && !secret && (
            <form onSubmit={(e) => { e.preventDefault(); run(async () => { setSecret((await api.post<{ secret: string }>('/api/v1/account/2fa/setup', { password })).data.secret); setPassword(''); }); }} className="space-y-3">
              {passwordField}
              <button type="submit" className="cp-btn-secondary" disabled={busy}>Set up</button>
            </form>
          )}
          {secret && (
            <p className="text-sm">In your authenticator app, add an account, choose to enter a key, and type this one: <code className="mt-1 block break-all font-semibold">{secret}</code></p>
          )}
          {(secret || user.totpEnabled) && (
            <form onSubmit={submitCode} className="space-y-3">
              {user.totpEnabled && passwordField}
              <div>
                <label htmlFor="two-step-code" className="block text-xs font-medium text-[#2b3140] mb-1.5">6-digit code from the app</label>
                <input id="two-step-code" className="cp-input" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" required value={code} onChange={(e) => setCode(e.target.value)} />
              </div>
              <button type="submit" className="cp-btn-secondary" disabled={busy}>{user.totpEnabled ? 'Turn off' : 'Turn on'}</button>
            </form>
          )}
        </section>
      )}

      <section aria-labelledby="sessions-title" className="cp-card p-5 sm:p-6 space-y-3">
        <h2 id="sessions-title" className="font-head text-lg font-semibold">Signed-in devices</h2>
        <p className="text-sm text-[#55606e]">Used a shared computer, or something looks wrong? This signs you out on every device, including this one.</p>
        <button type="button" className="cp-btn-secondary" disabled={busy} onClick={signOutEverywhere}>Sign out everywhere</button>
      </section>

      <section aria-labelledby="your-data-title" className="cp-card p-5 sm:p-6 space-y-3">
        <h2 id="your-data-title" className="font-head text-lg font-semibold">Your data</h2>
        <p className="text-sm text-[#55606e]">Download everything saved in your account, or delete the account.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="cp-btn-secondary" disabled={busy} onClick={download}>Download my data</button>
          {!staff && !deleting && <button type="button" className="cp-btn-secondary text-[#b91c1c]" onClick={() => setDeleting(true)}>Delete my account</button>}
        </div>
        {staff && <p className="text-sm text-[#55606e]">A staff account can be deleted after a super admin removes its role.</p>}
        {deleting && (
          <form onSubmit={remove} className="space-y-3 rounded-lg border border-[#fecaca] p-4">
            <p className="text-sm">This permanently deletes your account, loans, plans and reminders. It cannot be undone.</p>
            <div>
              <label htmlFor="delete-confirm" className="block text-xs font-medium text-[#2b3140] mb-1.5">Your password (or your email address if you only use Google)</label>
              <input id="delete-confirm" className="cp-input" type="password" autoComplete="current-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="cp-btn-primary" disabled={busy}>Delete permanently</button>
              <button type="button" className="cp-btn-secondary" onClick={() => { setDeleting(false); setConfirm(''); }}>Keep my account</button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
