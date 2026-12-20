'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { api, getApiErrorMessage } from '@/lib/api';

type Count = { key: string; count: number };
type Report = {
  funnel: { step: string; count: number }[];
  signupRate: number;
  paidRate: number;
  daily: { day: string; visits: number; views: number; signups: number; verified: number; addedLoan: number; paid: number; errors: number }[];
  pages: Count[];
  visitSources: Count[];
  signupSources: Count[];
  errors: Count[];
  feedback: { _id: string; rating: number; message: string; page: string; createdAt: string }[];
  averageRating: number | null;
};

const COLUMNS = [['day', 'Day'], ['visits', 'Visits'], ['views', 'Page views'], ['signups', 'Signups'], ['verified', 'Verified'], ['addedLoan', 'Added a loan'], ['paid', 'Paid'], ['errors', 'Errors']] as const;

function Table({ title, head, rows }: { title: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <section className="cp-card overflow-x-auto p-4" role="region" aria-label={title} tabIndex={0}>
      <h2 className="font-head text-base font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-2 text-sm text-[#55606e]">Nothing yet.</p> : (
        <table className="mt-2 w-full text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead><tr>{head.map((h, i) => <th key={h} scope="col" className={`py-2 pr-3 font-semibold text-[#55606e] ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#eef0ec]">
            {rows.map((row) => <tr key={String(row[0])}>{row.map((cell, i) => <td key={i} className={`py-2 pr-3 ${i ? 'text-right tabular-nums' : 'break-all'}`}>{cell}</td>)}</tr>)}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const [days, setDays] = useState(7);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    let active = true;
    api.get<Report>(`/api/v1/admin/reports?days=${days}`)
      .then(({ data }) => { if (active) { setReport(data); setError(''); } })
      .catch((e: unknown) => {
        if (!active) return;
        if (axios.isAxiosError(e) && e.response?.status === 401) router.push('/login?redirect=/admin/reports');
        else setError(getApiErrorMessage(e));
      });
    return () => { active = false; };
  }, [days, router]);

  const counts = (rows: Count[]) => rows.map((r) => [r.key, r.count]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="cp-masthead flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-head">Reports</h1>
          <p className="mt-1 text-sm text-[#55606e]">Visits, signups, conversion, errors and feedback. Days are in Indian time.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold">Period{' '}
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="cp-input w-auto py-1 font-normal">
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </label>
          <Link href="/admin" className="cp-btn-secondary">User accounts</Link>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#b91c1c]">{error}</p>}
      {!report ? (!error && <p className="cp-card p-10 text-center text-sm text-[#55606e]">Loading report…</p>) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {report.funnel.map((f) => (
              <div key={f.step} className="cp-card p-4">
                <dt className="text-xs font-semibold text-[#55606e]">{f.step}</dt>
                <dd className="font-head mt-1 text-2xl font-semibold tabular-nums">{f.count}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-[#55606e]">{report.signupRate}% of visits became signups. {report.paidRate}% of new accounts have paid. Loan, plan and payment figures count the people who signed up in this period.</p>
          <Table title="Daily user acquisition" head={COLUMNS.map((c) => c[1])} rows={report.daily.map((d) => COLUMNS.map((c) => d[c[0]]))} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Table title="Where visits came from" head={['Source', 'Visits']} rows={counts(report.visitSources)} />
            <Table title="Where signups came from" head={['Source', 'Signups']} rows={counts(report.signupSources)} />
            <Table title="Most viewed pages" head={['Page', 'Views']} rows={counts(report.pages)} />
            <Table title="Errors" head={['What and where', 'Times']} rows={counts(report.errors)} />
          </div>
          <section className="cp-card p-4" aria-labelledby="feedback-h">
            <h2 id="feedback-h" className="font-head text-base font-semibold">Customer feedback{report.averageRating ? `: ${report.averageRating} out of 5` : ''}</h2>
            {report.feedback.length === 0 ? <p className="mt-2 text-sm text-[#55606e]">Nothing yet.</p> : (
              <ul className="mt-2 divide-y divide-[#eef0ec] text-sm">
                {report.feedback.map((f) => (
                  <li key={f._id} className="py-2">
                    <p className="font-semibold">{f.rating} out of 5 <span className="font-normal text-[#55606e]">· {f.page || 'unknown page'} · {new Date(f.createdAt).toLocaleDateString('en-IN')}</span></p>
                    {f.message && <p className="whitespace-pre-wrap break-words">{f.message}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
