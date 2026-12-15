import type { ProgramMatch } from '../programs/matching';

export interface ActionCandidate {
  dedupeKey: string;
  title: string;
  explanation: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: Date;
  dueSource?: 'verified' | 'estimated';
  loanId?: string;
  programId?: string;
  sourceUrl?: string;
  source: 'analysis' | 'program' | 'planner';
}

export interface ActionContext {
  loans: Array<{ id: string; name: string; type: 'Federal' | 'Private' | 'Unknown' }>;
  hasFederalAnalysis: boolean;
  hasProfile: boolean;
  matches: ProgramMatch[];
  plans: Array<{ id: string; name: string; repaymentStart?: string }>;
  now?: Date;
}

// Suggestions come only from what the person has entered and from verified program data. No deadline is invented:
// a due date appears only when a program carries a verified one, or as a labelled estimate from the person's own dates.
export function generateActions(context: ActionContext): ActionCandidate[] {
  const out: ActionCandidate[] = [];
  const federal = context.loans.filter((l) => l.type === 'Federal');

  if (federal.length && !context.hasFederalAnalysis) {
    out.push({
      dedupeKey: 'compare-federal-plans',
      title: 'Compare federal repayment plans',
      explanation: 'See what your monthly payment could be under the repayment plans that may apply to your federal loans.',
      reason: `You have ${federal.length} federal ${federal.length === 1 ? 'loan' : 'loans'} and have not compared plans yet.`,
      priority: 'high',
      source: 'analysis',
    });
  }
  for (const loan of context.loans.filter((l) => l.type === 'Unknown')) {
    out.push({
      dedupeKey: `confirm-loan-type:${loan.id}`,
      title: `Confirm the type of "${loan.name}"`,
      explanation: 'Ask your servicer, or check your loan statement, whether this loan is federal or private. Federal and private loans follow different rules.',
      reason: `"${loan.name}" is marked Not sure, so ClearPath cannot apply federal rules to it.`,
      priority: 'medium',
      loanId: loan.id,
      source: 'analysis',
    });
  }
  if (!context.hasProfile && federal.length) {
    out.push({
      dedupeKey: 'complete-borrower-profile',
      title: 'Tell ClearPath about your work to find programs',
      explanation: 'Add your state, employer type and occupation so ClearPath can point out forgiveness and assistance programs you might qualify for.',
      reason: 'No work details have been entered, so no programs can be matched.',
      priority: 'low',
      source: 'program',
    });
  }
  for (const match of context.matches.filter((m) => m.status === 'potential' || m.status === 'needs-information')) {
    const deadline = match.deadline ? new Date(`${match.deadline.date}T00:00:00Z`) : undefined;
    out.push({
      dedupeKey: `program-eligibility:${match.slug}`,
      title: `Check eligibility for ${match.name}`,
      explanation: match.status === 'needs-information' ? `More information is needed: ${match.missing.join('; ')}. Then confirm the requirements at the official source.` : 'Confirm the requirements at the official source. ClearPath can only say this is a potential match.',
      reason: match.reasons.length ? match.reasons.join('. ') : 'It matched what you entered.',
      priority: deadline && deadline.getTime() - (context.now ?? new Date()).getTime() < 90 * 86_400_000 ? 'high' : 'medium',
      dueDate: deadline,
      dueSource: deadline ? 'verified' : undefined,
      programId: match.programId,
      sourceUrl: match.sourceUrl,
      source: 'program',
    });
    if (match.requirements.length) {
      out.push({
        dedupeKey: `program-documents:${match.slug}`,
        title: `Prepare what ${match.name} asks for`,
        explanation: `Gather what the program requires: ${match.requirements.join(' ')}`,
        reason: `You may qualify for ${match.name}.`,
        priority: 'low',
        programId: match.programId,
        sourceUrl: match.sourceUrl,
        source: 'program',
      });
    }
  }
  for (const plan of context.plans.filter((p) => p.repaymentStart)) {
    out.push({
      dedupeKey: `first-payment:${plan.id}`,
      title: `Get ready for your first loan payment (${plan.name})`,
      explanation: 'Review your repayment plan options and confirm your servicer and payment details before payments start.',
      reason: 'Estimated from the graduation date and grace period you entered; your servicer sets the actual date.',
      priority: 'medium',
      dueDate: new Date(`${plan.repaymentStart}T00:00:00Z`),
      dueSource: 'estimated',
      source: 'planner',
    });
  }
  return out;
}
