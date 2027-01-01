import mongoose from 'mongoose';
import type { Request } from 'express';
import { Feedback, Metric } from '../models/Metric';
import { Loan } from '../models/Loan';
import { Scenario } from '../models/Scenario';
import { User } from '../models/User';

const TZ = 'Asia/Kolkata';
export const dayOf = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(date);
// Keeps a public endpoint from filling the database with made-up keys.
const MAX_KEYS_PER_DAY = 300;

// Error text can quote what a person typed: drop addresses, long tokens and long numbers.
export const scrub = (text: string) => text
  .replace(/[^\s"'<>()]+@[^\s"'<>()]+/g, '[email]')
  .replace(/[A-Za-z0-9_-]{24,}/g, '[id]')
  .replace(/\d{5,}/g, '[number]')
  .replace(/\?\S*/g, '')
  .slice(0, 200);

export const cleanPath = (path: unknown) => (typeof path === 'string' && /^\/[a-z0-9/_-]{0,120}$/i.test(path) ? path : null);
export const cleanSource = (source: unknown) => {
  const s = typeof source === 'string' ? source.trim().toLowerCase() : '';
  return /^[a-z0-9._-]{1,60}$/.test(s) ? s : null;
};

// Broad groups only, worked out from the browser's own description and then thrown away.
export function describeAgent(ua: string) {
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'Phone' : 'Computer';
  const browser = /Instagram|FBAN|FBAV|WhatsApp|LinkedInApp/i.test(ua) ? 'Inside a social app' : /Edg/i.test(ua) ? 'Edge' : /SamsungBrowser/i.test(ua) ? 'Samsung Internet'
    : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Other';
  const system = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone or iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Other';
  return { device, browser, system };
}
export const isBot = (ua: string) => /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget/i.test(ua);
export const speedBucket = (ms: unknown) => (typeof ms !== 'number' || !(ms > 0) || ms > 120_000 ? null
  : ms < 1000 ? 'Under 1 second' : ms < 2500 ? '1 to 2.5 seconds' : ms < 4000 ? '2.5 to 4 seconds' : 'Over 4 seconds');
export const hourOf = (date = new Date()) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(date);

export async function bump(kind: 'view' | 'visit' | 'error' | 'hour' | 'entry' | 'device' | 'browser' | 'system' | 'speed', key: string): Promise<void> {
  const day = dayOf();
  const added = await Metric.updateOne({ day, kind, key }, { $inc: { count: 1 } });
  if (added.matchedCount) return;
  const full = await Metric.countDocuments({ day, kind }) >= MAX_KEYS_PER_DAY;
  await Metric.updateOne({ day, kind, key: full ? '(other)' : key }, { $inc: { count: 1 } }, { upsert: true });
}

// Never lets error recording cause a second error.
export async function recordError(where: string, message: string): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  await bump('error', scrub(`${where} | ${message}`)).catch(() => {});
}

// The signup source is remembered by the site in the cp_src cookie from the first visit.
export const signupSource = (req: Request) => cleanSource(req.cookies?.cp_src);

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Traffic, signups and conversion for the last `days` days, in Indian time. Staff accounts are left out. */
export async function buildReport(days: number, now = new Date()) {
  const dayList = (from: number) => Array.from({ length: days }, (_, i) => dayOf(new Date(now.getTime() - (from + i) * 86400000)));
  const list = dayList(0);
  const earlier = dayList(days);
  const since = new Date(`${list[days - 1]}T00:00:00+05:30`);
  const staff = (await User.find({ role: { $ne: 'USER' } }).select('_id').lean()).map((u) => u._id);
  const students = { userId: { $nin: staff } };
  const before = { role: 'USER' as const, createdAt: { $gte: new Date(`${earlier[days - 1]}T00:00:00+05:30`), $lt: since } };
  const [loans, plans, allUsers, allVerified, allLoans, allPlans, signupsBefore, older, metrics, users, feedback] = await Promise.all([
    Loan.find({ ...students, createdAt: { $gte: since } }).select('createdAt').lean(),
    Scenario.find({ ...students, createdAt: { $gte: since } }).select('createdAt').lean(),
    User.countDocuments({ role: 'USER' }),
    User.countDocuments({ role: 'USER', emailVerified: true }),
    Loan.countDocuments(students),
    Scenario.countDocuments(students),
    User.countDocuments(before),
    Metric.find({ day: { $in: earlier }, kind: { $in: ['visit', 'view', 'error'] } }).select('kind count').lean(),
    Metric.find({ day: { $in: list } }).select('day kind key count').lean(),
    User.find({ createdAt: { $gte: since }, role: 'USER' }).select('createdAt emailVerified signupSource razorpayOrders').lean(),
    Feedback.find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(100).select('rating message page createdAt').lean(),
  ]);
  const ids = users.map((u) => u._id);
  const [withLoan, withPlan] = await Promise.all([
    Loan.distinct('userId', { userId: { $in: ids } }),
    Scenario.distinct('userId', { userId: { $in: ids } }),
  ]);
  const loaned = new Set(withLoan.map(String));
  const paid = (u: { razorpayOrders?: string[] | null }) => !!u.razorpayOrders?.length;

  const total = (kind: string, day?: string) => metrics.filter((m) => m.kind === kind && (!day || m.day === day)).reduce((sum, m) => sum + m.count, 0);
  const top = (counts: Map<string, number>) => [...counts].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([key, count]) => ({ key, count }));
  const byKey = (kind: string) => top(metrics.filter((m) => m.kind === kind).reduce((map, m) => map.set(m.key, (map.get(m.key) ?? 0) + m.count), new Map<string, number>()));
  const signupSources = users.reduce((map, u) => { const k = (u as { signupSource?: string }).signupSource || 'direct'; return map.set(k, (map.get(k) ?? 0) + 1); }, new Map<string, number>());

  const visits = total('visit');
  const funnel = [
    { step: 'Visits', count: visits },
    { step: 'Signed up', count: users.length },
    { step: 'Verified email', count: users.filter((u) => u.emailVerified).length },
    { step: 'Added a loan', count: loaned.size },
    { step: 'Saved a plan', count: withPlan.length },
    { step: 'Paid', count: users.filter(paid).length },
  ];

  const past = (kind: string) => older.filter((m) => m.kind === kind).reduce((sum, m) => sum + m.count, 0);
  const on = (rows: { createdAt?: Date }[], day: string) => rows.filter((r) => r.createdAt && dayOf(r.createdAt) === day).length;
  const hourly = metrics.filter((m) => m.kind === 'hour');

  return {
    days,
    funnel,
    totals: { students: allUsers, verified: allVerified, loans: allLoans, plans: allPlans },
    previous: { visits: past('visit'), views: past('view'), signups: signupsBefore, errors: past('error') },
    hours: Array.from({ length: 24 }, (_, h) => hourly.filter((m) => Number(m.key) === h).reduce((sum, m) => sum + m.count, 0)),
    entryPages: byKey('entry'),
    devices: byKey('device'),
    browsers: byKey('browser'),
    systems: byKey('system'),
    speed: byKey('speed'),
    signupRate: percent(users.length, visits),
    paidRate: percent(funnel[5].count, users.length),
    daily: list.map((day) => {
      const joined = users.filter((u) => dayOf(u.createdAt) === day);
      return { day, visits: total('visit', day), views: total('view', day), signups: joined.length, verified: joined.filter((u) => u.emailVerified).length, addedLoan: joined.filter((u) => loaned.has(String(u._id))).length, paid: joined.filter(paid).length, errors: total('error', day), loans: on(loans, day), plans: on(plans, day) };
    }),
    pages: byKey('view'),
    visitSources: byKey('visit'),
    signupSources: top(signupSources),
    errors: byKey('error'),
    feedback,
    averageRating: feedback.length ? Math.round((feedback.reduce((s, f) => s + f.rating, 0) / feedback.length) * 10) / 10 : null,
  };
}

export type Report = Awaited<ReturnType<typeof buildReport>>;

/** Plain-text email for one day. No names or addresses of users. */
export function dailyText(report: Report): string {
  const d = report.daily[report.daily.length - 1];
  const lines = (rows: { key: string; count: number }[]) => rows.slice(0, 5).map((r) => `  ${r.key}: ${r.count}`).join('\n') || '  none';
  return `ClearPath report for ${d.day}

Visits: ${d.visits}
Page views: ${d.views}
Signups: ${d.signups}
Verified email: ${d.verified}
Added a loan: ${d.addedLoan}
Paid: ${d.paid}
Errors: ${d.errors}

Where visits came from (last ${report.days} days):
${lines(report.visitSources)}

Most frequent errors (last ${report.days} days):
${lines(report.errors)}

Feedback received (last ${report.days} days): ${report.feedback.length}${report.averageRating ? `, average ${report.averageRating} out of 5` : ''}

Full report: ${(process.env.FRONTEND_URL || '').replace(/\/+$/, '')}/admin/reports
`;
}
