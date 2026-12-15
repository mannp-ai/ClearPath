import type { IProgram } from '../../models/Programs';

export interface MatchProfile {
  state?: string;
  employerType?: string;
  occupation?: string;
  publicServiceJob?: 'yes' | 'no' | 'unsure';
  yearsOfService?: number;
  loanTypes?: string[];
}

// 'potential' never means confirmed eligibility: only the program administrator can confirm that.
export type MatchStatus = 'potential' | 'needs-information' | 'not-yet' | 'excluded';

export interface ProgramMatch {
  programId: string;
  slug: string;
  name: string;
  category: IProgram['category'];
  status: MatchStatus;
  reasons: string[]; // why this program matched, from what the person entered
  missing: string[]; // information that would settle it
  toConfirm: string[]; // criteria this tool cannot check
  limitations: string[];
  benefit: string;
  description: string;
  requirements: string[];
  deadline?: { date: string; note: string };
  applyUrl?: string;
  sourceUrl: string;
  lastVerified: string;
  verificationNotice?: string;
}

type Check = { kind: 'pass'; reason: string } | { kind: 'fail'; reason: string } | { kind: 'unknown'; need: string } | { kind: 'short'; reason: string };

export function matchProgram(program: Pick<IProgram, 'eligibility' | 'name' | 'slug' | 'category' | 'benefit' | 'description' | 'requirements' | 'limitations' | 'deadline' | 'applyUrl' | 'sourceUrl' | 'lastVerified' | 'status'> & { _id: unknown }, profile: MatchProfile): ProgramMatch {
  const e = program.eligibility;
  const checks: Check[] = [];

  if (e.states.length) {
    checks.push(!profile.state ? { kind: 'unknown', need: 'The state you live or work in' } : e.states.includes(profile.state) ? { kind: 'pass', reason: `Available in ${profile.state}` } : { kind: 'fail', reason: `Only available in ${e.states.join(', ')}` });
  }
  if (e.employerTypes.length) {
    checks.push(!profile.employerType ? { kind: 'unknown', need: 'Your type of employer' } : e.employerTypes.includes(profile.employerType) ? { kind: 'pass', reason: `Your employer type (${profile.employerType}) is one the program lists` } : { kind: 'fail', reason: `Employer must be one of: ${e.employerTypes.join(', ')}` });
  }
  if (e.occupationKeywords.length) {
    const text = (profile.occupation ?? '').toLowerCase();
    checks.push(!text ? { kind: 'unknown', need: 'Your occupation' } : e.occupationKeywords.some((k) => text.includes(k)) ? { kind: 'pass', reason: `Your occupation (${profile.occupation}) fits the program` } : { kind: 'fail', reason: `For occupations such as: ${e.occupationKeywords.join(', ')}` });
  }
  if (e.requiresPublicServiceJob) {
    checks.push(profile.publicServiceJob === 'yes' ? { kind: 'pass', reason: 'You said your job is in public service' } : profile.publicServiceJob === 'no' ? { kind: 'fail', reason: 'The program is for public service employment' } : { kind: 'unknown', need: 'Whether your job counts as public service' });
  }
  if (e.loanTypes.length) {
    const have = profile.loanTypes ?? [];
    checks.push(!have.length ? { kind: 'unknown', need: 'The types of loans you have' } : have.some((t) => e.loanTypes.includes(t)) ? { kind: 'pass', reason: 'You have a loan type the program covers' } : { kind: 'fail', reason: `Covers these loan types: ${e.loanTypes.join(', ')}` });
  }
  if (e.minYearsService !== undefined) {
    const years = profile.yearsOfService;
    checks.push(years === undefined ? { kind: 'unknown', need: 'Your years of service so far' } : years >= e.minYearsService ? { kind: 'pass', reason: `You have ${years} years of service; the program asks for ${e.minYearsService}` } : { kind: 'short', reason: `The program asks for ${e.minYearsService} years of service; you have ${years}` });
  }

  const failed = checks.filter((c): c is Extract<Check, { kind: 'fail' }> => c.kind === 'fail');
  const short = checks.filter((c): c is Extract<Check, { kind: 'short' }> => c.kind === 'short');
  const unknown = checks.filter((c): c is Extract<Check, { kind: 'unknown' }> => c.kind === 'unknown');
  const passed = checks.filter((c): c is Extract<Check, { kind: 'pass' }> => c.kind === 'pass');

  const status: MatchStatus = failed.length ? 'excluded' : short.length ? 'not-yet' : unknown.length ? 'needs-information' : 'potential';
  return {
    programId: String(program._id),
    slug: program.slug,
    name: program.name,
    category: program.category,
    status,
    reasons: status === 'excluded' ? failed.map((c) => c.reason) : [...passed.map((c) => c.reason), ...short.map((c) => c.reason)],
    missing: unknown.map((c) => c.need),
    toConfirm: e.other,
    limitations: program.limitations,
    benefit: program.benefit,
    description: program.description,
    requirements: program.requirements,
    deadline: program.deadline?.date ? { date: program.deadline.date.toISOString().slice(0, 10), note: program.deadline.note } : undefined,
    applyUrl: program.applyUrl,
    sourceUrl: program.sourceUrl,
    lastVerified: program.lastVerified.toISOString().slice(0, 10),
    verificationNotice: program.status === 'review' ? 'Some details of this program have not been fully verified against the official source. Check the source before relying on it.' : undefined,
  };
}

export function matchPrograms(programs: Array<Parameters<typeof matchProgram>[0]>, profile: MatchProfile): ProgramMatch[] {
  const order: Record<MatchStatus, number> = { potential: 0, 'needs-information': 1, 'not-yet': 2, excluded: 3 };
  return programs.filter((p) => p.status !== 'retired').map((p) => matchProgram(p, profile)).sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
}
