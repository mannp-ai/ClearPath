import { api } from '@/lib/api';

const V1 = '/api/v1';

export type Verification = 'verified' | 'partly' | 'unverified';
export type Era = 'before-2014' | '2014-to-2026' | 'on-or-after-2026';
export type Filing = 'single' | 'married-joint' | 'married-separate' | 'head-of-household';

export type Borrower = { agi: number; householdSize: number; dependents: number; filingStatus: Filing; incomeGrowthPct?: number };

export type PlanResult = {
  plan: 'standard' | 'tieredStandard' | 'rap' | 'ibr';
  name: string;
  verification: Verification;
  eligible: boolean;
  eligibility: string;
  loansCovered: string[];
  loansExcluded: Array<{ id: string; reason: string }>;
  initialMonthlyPayment: number | null;
  finalMonthlyPayment: number | null;
  payoffMonths: number | null;
  payoffDate: string | null;
  totalPaid: number | null;
  totalInterest: number | null;
  interestWaived: number;
  principalMatched: number;
  forgiven: number;
  forgivenAfterMonths: number | null;
  remainingBalance: number;
  assumptions: string[];
  explanation: string;
  officialDetermination: string;
};

export type RulesInfo = {
  id: string;
  label: string;
  effectiveFrom: string;
  lastReviewed: string;
  current: boolean;
  sources: Array<{ label: string; url: string }>;
  unresolved: string[];
};

export type FederalResult = { ruleVersionId: string; plans: PlanResult[]; differences: string[]; rules: RulesInfo };
export type SavedRow = { _id: string; name: string; ruleVersionId: string; createdAt: string; usesCurrentRules?: boolean };

export type GraceLoanInput = { name: string; principal: number; rate: number; subsidized: boolean; disbursedOn: string };
export type PlannerInput = { graceMonths?: number;
  graduationDate: string;
  loans: GraceLoanInput[];
  futureBorrowing: GraceLoanInput[];
  salary: { startingAnnual: number; growthPct?: number };
  monthlyExpenses?: number;
  household: { householdSize: number; dependents: number; filingStatus: Filing };
};
export type PlannerResult = {
  ruleVersionId: string;
  rules: RulesInfo;
  grace: { graceEnd: string; repaymentStart: string; totalPrincipal: number; totalInterest: number; totalAtRepayment: number; loans: Array<{ id: string; name: string; principal: number; interestAccrued: number; balanceAtRepayment: number }>; timeline: Array<{ date: string; owed: number }>; assumptions: string[] };
  plans: PlanResult[];
  differences: string[];
  affordability: Array<{ plan: string; monthlyPayment: number; shareOfGrossIncome: number; leftAfterExpenses: number | null }>;
  assumptions: string[];
};
export type SavedPlan = SavedRow & { inputs: PlannerInput; results: PlannerResult };

export type WindfallInput = { amount: number; receivedInMonths: number; recurring?: { monthlyIncrease: number }; custom?: Record<string, number>; loanIds?: string[] };
export type WindfallOption = {
  strategy: string;
  label: string;
  applied: Array<{ loanId: string; name: string; amount: number }>;
  cashRetained: number;
  payoffMonths: number | null;
  payoffDate: string | null;
  totalInterest: number | null;
  interestSavedVsBaseline: number | null;
  monthsSavedVsBaseline: number | null;
  warning?: string;
};
export type WindfallResult = { baseline: { payoffMonths: number | null; payoffDate: string | null; totalInterest: number | null }; options: WindfallOption[]; assumptions: string[]; currency: string };
export type SavedScenario = { _id: string; name: string; createdAt: string; inputs: WindfallInput; results: WindfallResult };

export type ProgramMatch = {
  programId: string;
  slug: string;
  name: string;
  category: string;
  status: 'potential' | 'needs-information' | 'not-yet' | 'excluded';
  reasons: string[];
  missing: string[];
  toConfirm: string[];
  limitations: string[];
  benefit: string;
  description: string;
  requirements: string[];
  deadline?: { date: string; note: string };
  applyUrl?: string;
  sourceUrl: string;
  lastVerified: string;
  verificationNotice?: string;
};
export type Profile = { state?: string; employerType?: string; occupation?: string; publicServiceJob?: 'yes' | 'no' | 'unsure'; yearsOfService?: number };

export type ActionItem = { _id: string; title: string; explanation: string; reason: string; priority: 'high' | 'medium' | 'low'; dueDate?: string; dueSource?: 'user' | 'verified' | 'estimated'; sourceUrl?: string; source: string; status: 'open' | 'done' };
export type Reminder = { _id: string; title: string; note: string; remindAt: string; repeat: 'none' | 'monthly' | 'yearly'; enabled: boolean };
export type AppNotification = { _id: string; kind: 'reminder' | 'rule-change'; title: string; body: string; link?: string; sourceUrl?: string; readAt?: string; createdAt: string; delivery: { email: string } };
export type NotifPrefs = { inApp: boolean; email: boolean; timezone: string };

const get = async <T>(path: string) => (await api.get<T>(`${V1}${path}`)).data;
const post = async <T>(path: string, body?: unknown) => (await api.post<T>(`${V1}${path}`, body)).data;
const put = async <T>(path: string, body: unknown) => (await api.put<T>(`${V1}${path}`, body)).data;
const patch = async <T>(path: string, body: unknown) => (await api.patch<T>(`${V1}${path}`, body)).data;
const del = async (path: string) => { await api.delete(`${V1}${path}`); };

export type FederalRequest = { loans: Array<{ loanId: string; era: Era; parentPlus?: boolean }>; borrower: Borrower };

export const federal = {
  rules: () => get<{ current: RulesInfo }>('/federal/rules'),
  compare: (r: FederalRequest) => post<FederalResult>('/federal/compare', r),
  save: (name: string, r: FederalRequest) => post<{ analysis: { _id: string } }>('/federal/analyses', { name, ...r }),
  list: () => get<{ analyses: SavedRow[] }>('/federal/analyses').then((d) => d.analyses),
  open: (id: string) => get<{ analysis: { inputs: FederalRequest & { loanSnapshot: unknown }; results: FederalResult }; usesCurrentRules: boolean }>(`/federal/analyses/${id}`),
  remove: (id: string) => del(`/federal/analyses/${id}`),
};

export const planner = {
  run: (i: PlannerInput) => post<PlannerResult>('/planner/graduation', i),
  save: (name: string, i: PlannerInput) => post<{ plan: { _id: string } }>('/planner/plans', { name, ...i }),
  list: () => get<{ plans: SavedPlan[] }>('/planner/plans').then((d) => d.plans),
  remove: (id: string) => del(`/planner/plans/${id}`),
};

export const windfall = {
  run: (i: WindfallInput) => post<WindfallResult>('/windfall/compare', i),
  save: (name: string, i: WindfallInput) => post<{ scenario: { _id: string } }>('/windfall/scenarios', { name, ...i }),
  list: () => get<{ scenarios: SavedScenario[] }>('/windfall/scenarios').then((d) => d.scenarios),
  remove: (id: string) => del(`/windfall/scenarios/${id}`),
};

export const programs = {
  profile: () => get<{ profile: Profile | null }>('/programs/profile').then((d) => d.profile),
  saveProfile: (p: Profile) => put<{ profile: Profile }>('/programs/profile', p),
  match: () => get<{ hasProfile: boolean; matches: ProgramMatch[] }>('/programs/match'),
};

export const actions = {
  list: () => get<{ actions: ActionItem[]; open: number }>('/actions'),
  generate: () => post<{ created: number; actions: ActionItem[] }>('/actions/generate'),
  create: (a: { title: string; explanation?: string; priority?: string; dueDate?: string }) => post<{ action: ActionItem }>('/actions', a),
  update: (id: string, a: Partial<{ status: 'open' | 'done'; title: string }>) => patch<{ action: ActionItem }>(`/actions/${id}`, a),
  remove: (id: string) => del(`/actions/${id}`),
};

export const reminders = {
  list: () => get<{ reminders: Reminder[] }>('/reminders').then((d) => d.reminders),
  create: (r: { title: string; note?: string; remindAt: string; repeat?: string; type?: string }) => post<{ reminder: Reminder }>('/reminders', r),
  update: (id: string, r: Partial<{ enabled: boolean }>) => patch<{ reminder: Reminder }>(`/reminders/${id}`, r),
  remove: (id: string) => del(`/reminders/${id}`),
};

export const notifications = {
  list: () => get<{ notifications: AppNotification[]; unread: number }>('/notifications'),
  read: (id: string) => post<unknown>(`/notifications/${id}/read`),
  readAll: () => post<unknown>('/notifications/read-all'),
  remove: (id: string) => del(`/notifications/${id}`),
  prefs: () => get<{ preferences: NotifPrefs }>('/notifications/preferences').then((d) => d.preferences),
  savePrefs: (p: Partial<NotifPrefs>) => put<{ preferences: NotifPrefs }>('/notifications/preferences', p),
};

export type CompareRow = {
  id: string; name: string; strategy: string; extraPayment: number; savedOn: string; loans: number; totalDebt: number | null;
  amortizing: boolean; payoffMonths: number | null; debtFreeDate: string | null; totalInterest: number | null; totalRepaid: number | null; interestSavedVsMinimums: number | null;
};
export const savedPlans = {
  compare: (ids: string[]) => post<{ rows: CompareRow[]; notice: string | null }>('/scenarios/compare', { ids }),
  // Reports are built by the server from the signed-in person's saved data; this saves the file the server returns.
  download: async (kind: 'scenarios' | 'federal', id: string) => {
    const res = await api.get<Blob>(`${V1}/reports/${kind}/${id}`, { responseType: 'blob' });
    const name = /filename="([^"]+)"/.exec(String(res.headers['content-disposition'] ?? ''))?.[1] ?? 'clearpath-report.pdf';
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
