'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { AdminNav } from '@/components/admin-nav';
import { api, fetchAdminUsers, getApiErrorMessage, type AdminUser } from '@/lib/api';

type Day = { visits: number; signups: number; addedLoan: number; errors: number };
type Report = { funnel: { step: string; count: number }[]; daily: Day[]; feedback: unknown[]; averageRating: number | null };
type Summary = { content: { type: string; status: string; count: number }[]; newEnquiries: number | null; newApplications: number | null; missingLessons?: number };

// What to try when people stop at a step of the journey.
const ADVICE: Record<string, string> = {
  'Signed up': 'Many visitors leave before signing up. Send them to the “last EMI” questions first, and share that link with students.',
  'Verified email': 'People sign up but do not confirm. Check that the email arrives and is not in spam.',
  'Added a loan': 'Verified people are not adding a loan. Ask a few students what stops them, and keep that form short.',
  'Saved a plan': 'Loans are added but plans are not saved. Make saving the plan the obvious next step.',
};

const LABELS: Record<string, string> = { lesson: 'lessons', post: 'articles', page: 'pages', testimonial: 'reviews', faq: 'FAQs', job: 'jobs', partner: 'partners', team: 'team profiles' };

export default function AdminHome() {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  // Drafts only: a person still checks and publishes each one.
  const addLessons = async () => {
    setAdding(true); setAddError('');
    try { await api.post('/api/v1/cms/admin/learn/starter'); router.push('/admin/cms?tab=lesson'); } catch (e) { setAddError(getApiErrorMessage(e)); setAdding(false); }
  };
  const [data, setData] = useState<{ report?: Report; summary?: Summary; users?: AdminUser[] } | null>(null);

  useEffect(() => {
    let active = true;
    // Staff roles see different things, so each part is allowed to fail on its own.
    Promise.allSettled([api.get<Report>('/api/v1/admin/reports?days=30'), api.get<Summary>('/api/v1/cms/admin/summary'), fetchAdminUsers()]).then(([report, summary, users]) => {
      if (!active) return;
      if (summary.status === 'rejected' && axios.isAxiosError(summary.reason) && summary.reason.response?.status === 401) return router.push('/login?redirect=/admin');
      setData({
        report: report.status === 'fulfilled' ? report.value.data : undefined,
        summary: summary.status === 'fulfilled' ? summary.value.data : undefined,
        users: users.status === 'fulfilled' ? users.value : undefined,
      });
    });
    return () => { active = false; };
  }, [router]);

  const { report, summary, users } = data ?? {};
  const sum = (days: Day[], key: keyof Day) => days.reduce((n, d) => n + d[key], 0);
  // The report lists the newest day first.
  const week = report?.daily.slice(0, 7) ?? [];
  const before = report?.daily.slice(7, 14) ?? [];

  const todo: [string, string][] = [];
  for (const c of summary?.content ?? []) if (c.status === 'draft' && c.count) todo.push([`${c.count} ${LABELS[c.type] ?? c.type} waiting as drafts. Check and publish.`, `/admin/cms?tab=${c.type}`]);
  if (summary?.newEnquiries) todo.push([`${summary.newEnquiries} new messages to answer.`, '/admin/cms?tab=enquiries']);
  if (summary?.newApplications) todo.push([`${summary.newApplications} new job applications.`, '/admin/cms?tab=applications']);
  const unverified = users?.filter((u) => u.role === 'USER' && !u.emailVerified).length ?? 0;
  if (unverified) todo.push([`${unverified} accounts never confirmed their email.`, '/admin/users?show=unverified']);
  if (sum(week, 'errors')) todo.push([`${sum(week, 'errors')} errors in the last 7 days.`, '/admin/reports']);

  // The step that loses the largest share of people. Steps with under 10 people say too little.
  const steps = report?.funnel.filter((f) => f.step !== 'Paid') ?? [];
  const drop = steps.slice(1)
    .map((f, i) => ({ step: f.step, from: steps[i].count, lost: steps[i].count ? 1 - f.count / steps[i].count : 0 }))
    .filter((d) => d.from >= 10 && d.lost > 0)
    .sort((a, b) => b.lost - a.lost)[0];
  const most = Math.max(1, ...steps.map((s) => s.count));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="cp-masthead"><h1 className="font-head">Admin home</h1><p className="mt-1 text-sm text-[#55606e]">What needs you, and how students are moving through ClearPath.</p></div>
      <AdminNav />
      {!data ? <p className="cp-card p-10 text-center text-sm text-[#55606e]">Loading…</p> : (
        <>
          {!!summary?.missingLessons && (
            <section className="cp-card flex flex-wrap items-center gap-3 p-5" aria-labelledby="lessons-h">
              <div className="min-w-0 flex-1"><h2 id="lessons-h" className="font-head text-xl font-semibold">{summary.missingLessons} new India lessons are ready</h2><p className="mt-1 text-sm text-[#55606e]">Add them as private drafts, then check and publish each one. The US lessons stay until all are published.</p>{addError && <p role="alert" className="mt-1 text-sm text-[#b91c1c]">{addError}</p>}</div>
              <button type="button" className="cp-btn-primary" disabled={adding} onClick={addLessons}>{adding ? 'Adding…' : 'Add as drafts'}</button>
            </section>
          )}
          <section className="cp-card p-5" aria-labelledby="todo-h">
            <h2 id="todo-h" className="font-head text-xl font-semibold">Do next</h2>
            {todo.length === 0 ? <p className="mt-2 text-sm text-[#55606e]">{summary || users || report ? 'Nothing is waiting for you.' : 'This could not be loaded. Try again.'}</p> : (
              <ol className="mt-3 divide-y divide-[#eef0ec]">
                {todo.map(([text, href], i) => <li key={text} className="flex flex-wrap items-center gap-3 py-3"><span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-[#eef8dc] text-sm font-semibold">{i + 1}</span><span className="min-w-0 flex-1 text-sm">{text}</span><Link href={href} className="cp-btn-secondary" aria-label={`Open: ${text}`}>Open</Link></li>)}
              </ol>
            )}
          </section>

          {report && (
            <>
              <dl className="grid gap-3 sm:grid-cols-3">
                {([['Visits', 'visits'], ['Sign-ups', 'signups'], ['Added a loan', 'addedLoan']] as const).map(([label, key]) => (
                  <div key={key} className="cp-card p-4"><dt className="text-xs font-semibold text-[#55606e]">{label}, last 7 days</dt><dd className="font-head mt-1 text-3xl font-semibold tabular-nums">{sum(week, key)}</dd><dd className="text-xs text-[#55606e]">{sum(before, key)} in the 7 days before</dd></div>
                ))}
              </dl>
              <section className="cp-card space-y-3 p-5" aria-labelledby="journey-h">
                <h2 id="journey-h" className="font-head text-xl font-semibold">Student journey, last 30 days</h2>
                {steps.map((s) => (
                  <div key={s.step}><p className="flex justify-between text-sm"><span>{s.step}</span><span className="font-semibold tabular-nums">{s.count}</span></p><div aria-hidden="true" className="mt-1 h-2 rounded-full bg-[#eef0ec]"><div className="h-2 rounded-full bg-[#0f3d32]" style={{ width: `${(s.count / most) * 100}%` }} /></div></div>
                ))}
                <p className="rounded-lg bg-[#eef8dc] p-3 text-sm">{drop ? <><strong>Biggest drop: {Math.round(drop.lost * 100)}% do not reach “{drop.step}”.</strong> {ADVICE[drop.step]}</> : 'Not enough people yet to say where they stop. Share the site with a first group of students.'}</p>
                <p className="text-sm text-[#55606e]">{report.feedback.length ? `${report.feedback.length} pieces of feedback, average ${report.averageRating} out of 5. ` : 'No feedback yet. '}<Link href="/admin/reports" className="font-semibold underline">See the full report</Link></p>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
