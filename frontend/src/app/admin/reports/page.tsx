'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { AdminNav } from '@/components/admin-nav';
import { api, getApiErrorMessage } from '@/lib/api';

type Count = { key: string; count: number };
type Day = { day: string; visits: number; views: number; signups: number; verified: number; addedLoan: number; paid: number; errors: number; loans: number; plans: number };
type Report = {
  funnel: { step: string; count: number }[];
  totals: { students: number; verified: number; loans: number; plans: number };
  previous: { visits: number; views: number; signups: number; errors: number };
  daily: Day[];
  hours: number[];
  pages: Count[]; entryPages: Count[]; visitSources: Count[]; signupSources: Count[];
  devices: Count[]; browsers: Count[]; systems: Count[]; speed: Count[]; errors: Count[];
  feedback: { _id: string; rating: number; message: string; page: string; createdAt: string }[];
  averageRating: number | null;
};

const SERIES = [['visits', 'Visits'], ['views', 'Page views'], ['signups', 'Sign-ups'], ['loans', 'Loans added'], ['plans', 'Plans saved'], ['errors', 'Errors']] as const;
const COLUMNS = [['day', 'Day'], ...SERIES, ['verified', 'Verified'], ['paid', 'Paid']] as const;

const shortDay = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// Plain bars drawn with CSS: no chart library to download.
function Columns({ data, label }: { data: { name: string; value: number }[]; label: string }) {
  const most = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure aria-label={label} role="img">
      <div className="flex h-40 items-end gap-px">
        {data.map((d) => <div key={d.name} title={`${d.name}: ${d.value}`} className="min-w-0 flex-1 rounded-t bg-[#0f3d32] hover:bg-[#6f9a45]" style={{ height: `${Math.max((d.value / most) * 100, d.value ? 3 : 1)}%`, opacity: d.value ? 1 : 0.15 }} />)}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-[#55606e]"><span>{data[0]?.name}</span><span>Highest: {most === 1 && !data.some((d) => d.value) ? 0 : most}</span><span>{data.at(-1)?.name}</span></figcaption>
    </figure>
  );
}

function Bars({ title, rows, note }: { title: string; rows: Count[]; note?: string }) {
  const sum = rows.reduce((n, r) => n + r.count, 0);
  const most = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="cp-card p-5" aria-label={title}>
      <h2 className="font-head text-base font-semibold">{title}</h2>
      {note && <p className="text-xs text-[#55606e]">{note}</p>}
      {rows.length === 0 ? <p className="mt-2 text-sm text-[#55606e]">Nothing yet.</p> : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.key} className="text-sm">
              <p className="flex justify-between gap-3"><span className="min-w-0 break-all">{r.key}</span><span className="shrink-0 tabular-nums"><strong>{r.count}</strong> <span className="text-[#55606e]">({Math.round((r.count / sum) * 100)}%)</span></span></p>
              <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-[#eef0ec]"><div className="h-1.5 rounded-full bg-[#0f3d32]" style={{ width: `${(r.count / most) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(7);
  const [series, setSeries] = useState<(typeof SERIES)[number][0]>('visits');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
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
  }, [days, reload, router]);

  // The server lists the newest day first; charts read left to right.
  const daily = report ? [...report.daily].reverse() : [];
  const sum = (key: keyof Day) => daily.reduce((n, d) => n + Number(d[key]), 0);
  const change = (now: number, then: number) => (then ? `${now >= then ? 'Up' : 'Down'} ${Math.abs(Math.round(((now - then) / then) * 100))}% on the period before` : 'Nothing in the period before');
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, i) => ({ name, value: daily.filter((d) => (new Date(`${d.day}T00:00:00`).getDay() + 6) % 7 === i).reduce((n, d) => n + d.visits, 0) }));
  const most = Math.max(1, ...(report?.funnel.map((f) => f.count) ?? []));

  const download = () => {
    const csv = [COLUMNS.map((c) => c[1]), ...daily.map((d) => COLUMNS.map((c) => d[c[0]]))].map((row) => row.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `clearpath-${days}-days.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="cp-masthead">
        <h1 className="font-head">Analytics</h1>
        <p className="mt-1 text-sm text-[#55606e]">Anonymous counts only, in Indian time. Visible to administrators; your team’s own browsing is left out.</p>
      </div>
      <AdminNav />
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold">Period
          <select value={days} onChange={(e) => { setReport(null); setDays(Number(e.target.value)); }} className="cp-input mt-1 w-44 font-normal">
            <option value={1}>Today</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </label>
        <button type="button" className="cp-btn-secondary" onClick={() => setReload((n) => n + 1)}>Refresh</button>
        <button type="button" className="cp-btn-secondary" disabled={!report} onClick={download}>Download CSV</button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#b91c1c]">{error}</p>}
      {!report ? (!error && <div role="status" aria-label="Loading analytics" className="grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}</div>) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([['Visits', sum('visits'), report.previous.visits], ['Page views', sum('views'), report.previous.views], ['Sign-ups', sum('signups'), report.previous.signups], ['Errors', sum('errors'), report.previous.errors]] as const).map(([label, now, then]) => (
              <div key={label} className="cp-card p-4"><dt className="text-xs font-semibold text-[#55606e]">{label}</dt><dd className="font-head mt-1 text-3xl font-semibold tabular-nums">{now}</dd><dd className="text-xs text-[#55606e]">{change(now, then)}</dd></div>
            ))}
          </dl>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([['Students, all time', report.totals.students], ['Verified', report.totals.verified], ['Loans saved', report.totals.loans], ['Plans saved', report.totals.plans]] as const).map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[#eef8dc] p-4"><dt className="text-xs font-semibold text-[#2b3140]">{label}</dt><dd className="font-head text-2xl font-semibold tabular-nums">{value}</dd></div>
            ))}
          </dl>

          <section className="cp-card space-y-3 p-5" aria-labelledby="trend-h">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="trend-h" className="font-head text-base font-semibold">Day by day</h2>
              <div className="flex flex-wrap gap-1">{SERIES.map(([key, label]) => <button key={key} type="button" aria-pressed={series === key} onClick={() => setSeries(key)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${series === key ? 'bg-[#0f3d32] text-white' : 'bg-[#eef0ec]'}`}>{label}</button>)}</div>
            </div>
            <Columns label={`${SERIES.find((s) => s[0] === series)![1]} per day`} data={daily.map((d) => ({ name: shortDay(d.day), value: d[series] }))} />
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="cp-card space-y-3 p-5 lg:col-span-2" aria-labelledby="hours-h">
              <h2 id="hours-h" className="font-head text-base font-semibold">Page views by hour of day</h2>
              <Columns label="Page views by hour" data={report.hours.map((value, h) => ({ name: `${h}:00`, value }))} />
            </section>
            <section className="cp-card space-y-3 p-5" aria-labelledby="week-h">
              <h2 id="week-h" className="font-head text-base font-semibold">Visits by weekday</h2>
              <Columns label="Visits by weekday" data={weekdays} />
            </section>
          </div>

          <section className="cp-card space-y-3 p-5" aria-labelledby="funnel-h">
            <h2 id="funnel-h" className="font-head text-base font-semibold">Journey of people in this period</h2>
            {report.funnel.map((f, i) => (
              <div key={f.step}>
                <p className="flex justify-between text-sm"><span>{f.step}</span><span className="tabular-nums"><strong>{f.count}</strong>{i > 0 && report.funnel[i - 1].count > 0 && <span className="text-[#55606e]"> · {Math.round((f.count / report.funnel[i - 1].count) * 100)}% of the step before</span>}</span></p>
                <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-[#eef0ec]"><div className="h-2 rounded-full bg-[#0f3d32]" style={{ width: `${(f.count / most) * 100}%` }} /></div>
              </div>
            ))}
          </section>

          <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Bars title="Where visits came from" rows={report.visitSources} />
            <Bars title="Where sign-ups came from" rows={report.signupSources} />
            <Bars title="First page of a visit" rows={report.entryPages} />
            <Bars title="Most viewed pages" rows={report.pages} />
            <Bars title="Devices" rows={report.devices} />
            <Bars title="Browsers" rows={report.browsers} />
            <Bars title="Operating systems" rows={report.systems} />
            <Bars title="How fast the first page loaded" rows={report.speed} />
            <Bars title="Errors" rows={report.errors} />
          </div>

          <section className="cp-card p-5" aria-labelledby="feedback-h">
            <h2 id="feedback-h" className="font-head text-base font-semibold">Feedback{report.averageRating ? `: ${report.averageRating} out of 5` : ''}</h2>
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

          <details className="cp-card p-5">
            <summary className="min-h-6 cursor-pointer font-semibold">Every day as a table</summary>
            <div className="mt-3 overflow-x-auto" role="region" aria-label="Daily figures" tabIndex={0}>
              <table className="w-full text-left text-sm">
                <thead><tr>{COLUMNS.map((c) => <th key={c[0]} scope="col" className="py-2 pr-3 font-semibold text-[#55606e]">{c[1]}</th>)}</tr></thead>
                <tbody className="divide-y divide-[#eef0ec]">{report.daily.map((d) => <tr key={d.day}>{COLUMNS.map((c) => <td key={c[0]} className="py-2 pr-3 tabular-nums">{d[c[0]]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </main>
  );
}
