'use client';

import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { notifications, reminders, type AppNotification, type NotifPrefs, type Reminder } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice } from '@/components/module-ui';

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const EMAIL_STATUS: Record<string, string> = {
  disabled: '',
  pending: 'Email queued',
  'not-configured': 'Email could not be sent: email delivery is not set up yet. You still have this notice here.',
  failed: 'Email could not be sent. You still have this notice here.',
  sent: 'Email sent',
};

export function RemindersPanel() {
  const [list, setList] = useState<Reminder[]>([]);
  const [inbox, setInbox] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [prefs, setPrefs] = useState<NotifPrefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [at, setAt] = useState('');
  const [repeat, setRepeat] = useState<'none' | 'monthly' | 'yearly'>('none');
  const [kind, setKind] = useState<'recertification' | 'deadline' | 'custom'>('recertification');

  const fetchAll = () => Promise.all([notifications.list(), reminders.list().catch((e: unknown) => { if ((e as { response?: { status?: number } }).response?.status !== 402) throw e; return []; }), notifications.prefs()]);
  const apply = ([n, r, p]: Awaited<ReturnType<typeof fetchAll>>) => { setInbox(n.notifications); setUnread(n.unread); setList(r); setPrefs(p); };
  const load = () => fetchAll().then(apply);
  useEffect(() => {
    let active = true;
    fetchAll().then(([n, r, p]) => { if (!active) return; setInbox(n.notifications); setUnread(n.unread); setList(r); setPrefs(p); }).catch((e: unknown) => active && setError(getApiErrorMessage(e))).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const guarded = async (fn: () => Promise<void>) => { setBusy(true); setError(''); setMessage(''); try { await fn(); } catch (e) { setError(getApiErrorMessage(e)); } finally { setBusy(false); } };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !at) { setError('Add a title and a date and time.'); return; }
    const when = new Date(at);
    if (Number.isNaN(when.getTime())) { setError('That date and time is not valid.'); return; }
    void guarded(async () => { await reminders.create({ title: title.trim(), note: note.trim() || undefined, remindAt: when.toISOString(), repeat, type: kind }); setTitle(''); setNote(''); setAt(''); setRepeat('none'); await load(); setMessage('Reminder added.'); });
  };
  const savePrefs = (patch: Partial<NotifPrefs>) => guarded(async () => {
    const tz = prefs?.timezone && prefs.timezone !== 'UTC' ? prefs.timezone : Intl.DateTimeFormat().resolvedOptions().timeZone;
    const saved = await notifications.savePrefs({ ...patch, timezone: tz });
    setPrefs({ inApp: saved.preferences.inApp, email: saved.preferences.email, timezone: saved.preferences.timezone });
  });

  return (
    <div className="space-y-8">
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}
      {loading ? <Loading label="Loading…" /> : (
        <>
          <section className="cp-card p-5" aria-labelledby="inbox-h">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="inbox-h" className="font-head text-base font-semibold">Notices {unread > 0 && <span className="ml-1 rounded-full bg-[#0f3d32] px-2 py-0.5 text-xs text-white">{unread} new</span>}</h2>
              {unread > 0 && <button type="button" className="cp-btn-secondary" disabled={busy} onClick={() => guarded(async () => { await notifications.readAll(); await load(); })}>Mark all read</button>}
            </div>
            {inbox.length === 0 ? <p className="mt-3 text-sm text-[#55606e]">Nothing yet. When a reminder is due, or when ClearPath publishes a verified change to the federal rules that affects something you saved, it will show up here.</p> : (
              <ul className="mt-3 divide-y divide-[#eef0ec]">
                {inbox.map((n) => (
                  <li key={n._id} className="space-y-1 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className={`text-sm ${n.readAt ? '' : 'font-semibold'}`}>{n.kind === 'rule-change' && <span className="mr-2 rounded bg-[#fff3d6] px-1.5 py-0.5 text-xs font-medium text-[#6b4300]">Rule change</span>}{n.title}</p>
                      <div className="flex shrink-0 gap-2">
                        {!n.readAt && <button type="button" className="cp-btn-secondary" disabled={busy} onClick={() => guarded(async () => { await notifications.read(n._id); await load(); })}>Mark read</button>}
                        <button type="button" className="cp-btn-secondary" disabled={busy} aria-label={`Delete notice: ${n.title}`} onClick={() => guarded(async () => { await notifications.remove(n._id); await load(); })}>Delete</button>
                      </div>
                    </div>
                    {n.body && <p className="whitespace-pre-line text-sm text-[#2b3140]">{n.body}</p>}
                    <p className="text-xs text-[#55606e]">{when(n.createdAt)}{EMAIL_STATUS[n.delivery.email] ? ` · ${EMAIL_STATUS[n.delivery.email]}` : ''}{n.sourceUrl && <> · <a className="underline" href={n.sourceUrl} target="_blank" rel="noopener noreferrer">Official source</a></>}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="cp-card space-y-4 p-5" aria-labelledby="new-h">
            <h2 id="new-h" className="font-head text-base font-semibold">New reminder</h2>
            <p className="text-xs text-[#55606e]">Use the date your servicer or StudentAid.gov gives you. ClearPath cannot know your official deadline.</p>
            <form onSubmit={add} className="grid gap-4 sm:grid-cols-2" aria-label="New reminder">
              <Field id="rem-kind" label="What kind of date?"><select id="rem-kind" className="cp-input" value={kind} onChange={(e) => { const k = e.target.value as typeof kind; setKind(k); if (k === 'recertification') setRepeat('yearly'); }}><option value="recertification">Income-driven plan recertification</option><option value="deadline">A servicer or program deadline</option><option value="custom">Something else</option></select></Field>
              <Field id="rem-title" label="What should we remind you about?"><input id="rem-title" className="cp-input" maxLength={200} required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
              <Field id="rem-at" label="When (your local time)"><input id="rem-at" className="cp-input" type="datetime-local" required value={at} onChange={(e) => setAt(e.target.value)} /></Field>
              <Field id="rem-note" label="Note (optional)"><input id="rem-note" className="cp-input" maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
              <Field id="rem-repeat" label="Repeat"><select id="rem-repeat" className="cp-input" value={repeat} onChange={(e) => setRepeat(e.target.value as typeof repeat)}><option value="none">Does not repeat</option><option value="monthly">Every month</option><option value="yearly">Every year</option></select></Field>
              <div className="sm:col-span-2"><button type="submit" className="cp-btn-primary" disabled={busy}>Add reminder</button></div>
            </form>
          </section>

          <section className="cp-card p-5" aria-labelledby="mine-h">
            <h2 id="mine-h" className="font-head text-base font-semibold">Your reminders</h2>
            {list.length === 0 ? (
              <EmptyState id="rem-empty" title="No reminders yet" className="mt-3 border-0 p-0 sm:p-0"><p>Add one above, for example the day your grace period ends or a date you want to review your plan.</p></EmptyState>
            ) : (
              <ul className="mt-3 divide-y divide-[#eef0ec]">
                {list.map((r) => (
                  <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div><p className="text-sm font-medium">{r.title}</p><p className="text-xs text-[#55606e]">{when(r.remindAt)}{r.repeat !== 'none' ? ` · repeats ${r.repeat === 'monthly' ? 'every month' : 'every year'}` : ''}{r.enabled ? '' : ' · paused'}</p></div>
                    <div className="flex gap-2">
                      <button type="button" className="cp-btn-secondary" disabled={busy} onClick={() => guarded(async () => { await reminders.update(r._id, { enabled: !r.enabled }); await load(); })}>{r.enabled ? 'Pause' : 'Resume'}</button>
                      <button type="button" className="cp-btn-secondary" disabled={busy} aria-label={`Delete reminder: ${r.title}`} onClick={() => guarded(async () => { await reminders.remove(r._id); await load(); })}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {prefs && (
            <section className="cp-card space-y-3 p-5" aria-labelledby="prefs-h">
              <h2 id="prefs-h" className="font-head text-base font-semibold">How you hear from us</h2>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={prefs.inApp} disabled={busy} onChange={(e) => savePrefs({ inApp: e.target.checked })} /> Show notices in ClearPath</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={prefs.email} disabled={busy} onChange={(e) => savePrefs({ email: e.target.checked })} /> Also email me</label>
              <p className="text-xs text-[#55606e]">Email delivery is not switched on for ClearPath yet. If you turn this on, each notice will say whether its email went out, and the notice will always still be here.</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
