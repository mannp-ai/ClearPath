'use client';

import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { programs, type Profile, type ProgramMatch } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice, PageHeader, day } from '@/components/module-ui';

const STATUS: Record<ProgramMatch['status'], { label: string; cls: string }> = {
  potential: { label: 'May apply to you', cls: 'bg-[#e4f3df] text-[#1e5a2a]' },
  'needs-information': { label: 'Need more information', cls: 'bg-[#fff3d6] text-[#6b4300]' },
  'not-yet': { label: 'Not yet', cls: 'bg-[#eef0ec] text-[#2b3140]' },
  excluded: { label: 'Does not seem to apply', cls: 'bg-[#eef0ec] text-[#2b3140]' },
};
const EMPLOYERS = ['', 'public-school', 'government', 'nonprofit', 'private-company', 'self-employed', 'other'];

export default function ProgramsPage() {
  const [profile, setProfile] = useState<Profile>({});
  const [years, setYears] = useState('');
  const [matches, setMatches] = useState<ProgramMatch[] | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([programs.profile(), programs.match()])
      .then(([p, m]) => {
        if (!active) return;
        if (p) { setProfile(p); setYears(p.yearsOfService === undefined ? '' : String(p.yearsOfService)); }
        setMatches(m.matches); setHasProfile(m.hasProfile);
      })
      .catch((e: unknown) => active && setError(getApiErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setMessage('');
    const body: Profile = { ...profile };
    if (years !== '') { const n = Number(years); if (!(n >= 0 && n <= 60)) { setError('Years of service must be between 0 and 60.'); return; } body.yearsOfService = n; }
    if (body.state && !/^[A-Za-z]{2}$/.test(body.state)) { setError('Use the two-letter state code, for example TX.'); return; }
    for (const k of Object.keys(body) as Array<keyof Profile>) if (body[k] === '' || body[k] === undefined) delete body[k];
    setSaving(true);
    try { await programs.saveProfile(body); const m = await programs.match(); setMatches(m.matches); setHasProfile(m.hasProfile); setMessage('Saved. Matches updated below.'); } catch (err) { setError(getApiErrorMessage(err)); } finally { setSaving(false); }
  };

  const visible = (matches ?? []).filter((m) => showAll || m.status !== 'excluded');

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Program finder">
        Find forgiveness and assistance programs that may fit your work. ClearPath can only say a program may apply: the program itself decides who qualifies.
      </PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}
      {loading ? <Loading label="Loading programs…" /> : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <form onSubmit={save} className="cp-card space-y-4 p-5 sm:p-6 lg:col-span-4" aria-label="About your work">
            <h2 className="font-head text-base font-semibold">About your work</h2>
            <p className="text-xs text-[#55606e]">Only these answers are used. ClearPath never asks for a Social Security number, account number or password.</p>
            <Field id="pf-state" label="State you work in (two letters)"><input id="pf-state" className="cp-input uppercase" maxLength={2} value={profile.state ?? ''} onChange={(e) => setProfile({ ...profile, state: e.target.value.toUpperCase() })} placeholder="TX" /></Field>
            <Field id="pf-employer" label="Type of employer"><select id="pf-employer" className="cp-input" value={profile.employerType ?? ''} onChange={(e) => setProfile({ ...profile, employerType: e.target.value })}>{EMPLOYERS.map((o) => <option key={o} value={o}>{o === '' ? 'Not sure / skip' : o.replace('-', ' ')}</option>)}</select></Field>
            <Field id="pf-occupation" label="Your job or occupation"><input id="pf-occupation" className="cp-input" maxLength={120} value={profile.occupation ?? ''} onChange={(e) => setProfile({ ...profile, occupation: e.target.value })} placeholder="For example: high school teacher" /></Field>
            <Field id="pf-public" label="Is your job in public service?"><select id="pf-public" className="cp-input" value={profile.publicServiceJob ?? ''} onChange={(e) => setProfile({ ...profile, publicServiceJob: (e.target.value || undefined) as Profile['publicServiceJob'] })}><option value="">Skip</option><option value="yes">Yes</option><option value="no">No</option><option value="unsure">Not sure</option></select></Field>
            <Field id="pf-years" label="Years in this work so far"><input id="pf-years" className="cp-input" type="number" min="0" max="60" step="0.5" value={years} onChange={(e) => setYears(e.target.value)} /></Field>
            <button type="submit" disabled={saving} className="cp-btn-primary w-full">{saving ? 'Saving…' : 'Save and find programs'}</button>
          </form>

          <div className="space-y-4 lg:col-span-8">
            {!matches || matches.length === 0 ? (
              <EmptyState id="programs-empty" title="No programs are listed yet"><p>Programs are added only after someone has checked them against the official source. None are available right now, so ClearPath will not guess.</p></EmptyState>
            ) : (
              <>
                {!hasProfile && <Notice>Tell us about your work on the left to see which programs may apply. Until then, every program shows as needing more information.</Notice>}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Also show programs that do not seem to apply</label>
                {visible.map((m) => (
                  <article key={m.programId} className="cp-card space-y-3 p-5" aria-labelledby={`pg-${m.slug}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 id={`pg-${m.slug}`} className="font-head text-base font-semibold">{m.name}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[m.status].cls}`}>{STATUS[m.status].label}</span>
                    </div>
                    <p className="text-sm text-[#2b3140]">{m.description}</p>
                    <p className="text-sm"><strong>What it offers:</strong> {m.benefit}</p>
                    {m.reasons.length > 0 && <ul className="list-disc pl-5 text-sm text-[#2b3140]">{m.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
                    {m.missing.length > 0 && <p className="text-sm text-[#6b4300]">To check this, we need: {m.missing.join('; ')}.</p>}
                    {m.toConfirm.length > 0 && (<div className="text-sm"><p className="font-medium">You will need to confirm:</p><ul className="list-disc pl-5 text-[#2b3140]">{m.toConfirm.map((t) => <li key={t}>{t}</li>)}</ul></div>)}
                    {m.requirements.length > 0 && (<div className="text-sm"><p className="font-medium">What it asks for:</p><ul className="list-disc pl-5 text-[#2b3140]">{m.requirements.map((t) => <li key={t}>{t}</li>)}</ul></div>)}
                    {m.limitations.length > 0 && <ul className="list-disc pl-5 text-xs text-[#55606e]">{m.limitations.map((t) => <li key={t}>{t}</li>)}</ul>}
                    {m.verificationNotice && <Notice tone="warn">{m.verificationNotice}</Notice>}
                    {m.deadline && <p className="text-sm"><strong>Deadline:</strong> {day(m.deadline.date)}. {m.deadline.note}</p>}
                    <p className="text-xs text-[#55606e]">
                      Source: <a className="underline" href={m.sourceUrl} target="_blank" rel="noopener noreferrer">official reference</a> · checked {day(m.lastVerified)}
                      {m.applyUrl && <> · <a className="underline" href={m.applyUrl} target="_blank" rel="noopener noreferrer">How to apply</a></>}
                    </p>
                  </article>
                ))}
                {visible.length === 0 && <p className="text-sm text-[#55606e]">None of the listed programs seem to apply to what you entered.</p>}
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
