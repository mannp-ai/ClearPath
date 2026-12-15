// Programs whose key facts were read on 2026-12-15. Only the verified parts are stored; everything else is left
// out or listed under `limitations` / `other` so the person is told to confirm it. Application URLs are not
// stored because the official StudentAid.gov pages could not be read during the review.
// State and employer programs are not seeded: they need a verified official source each, entered by an administrator.
export interface ProgramSeed {
  slug: string;
  name: string;
  category: 'federal';
  description: string;
  eligibility: { states: string[]; employerTypes: string[]; occupationKeywords: string[]; requiresPublicServiceJob: boolean; loanTypes: string[]; minYearsService?: number; other: string[] };
  benefit: string;
  requirements: string[];
  limitations: string[];
  sourceUrl: string;
  lastVerified: Date;
  status: 'active' | 'review';
}

const VERIFIED = new Date('2026-12-15T00:00:00Z');

export const PROGRAM_SEEDS: ProgramSeed[] = [
  {
    slug: 'teacher-loan-forgiveness',
    name: 'Teacher Loan Forgiveness',
    category: 'federal',
    description: 'Forgives part of certain federal loans for full-time teachers after five consecutive complete school years.',
    eligibility: {
      states: [],
      employerTypes: [],
      occupationKeywords: ['teacher', 'teaching', 'educator'],
      requiresPublicServiceJob: false,
      loanTypes: [],
      minYearsService: 5,
      other: ['The school you teach at must meet the program\'s requirements.', 'Which loans qualify depends on the loan type and when you borrowed.', 'You cannot receive this and Public Service Loan Forgiveness for the same period of service.'],
    },
    benefit: 'Up to $5,000 in general, and up to $17,500 for full-time teaching of mathematics or science, or as a special education teacher with that primary responsibility.',
    requirements: ['Employment as a full-time teacher for 5 consecutive complete school years.'],
    limitations: ['Amounts and years were read in the statute text (20 U.S.C. 1078-10). School and loan-type requirements were not verified here.'],
    sourceUrl: 'https://www.law.cornell.edu/uscode/text/20/1078-10',
    lastVerified: VERIFIED,
    status: 'active',
  },
  {
    slug: 'public-service-loan-forgiveness',
    name: 'Public Service Loan Forgiveness (PSLF)',
    category: 'federal',
    description: 'Forgives the remaining balance of eligible federal Direct Loans after qualifying payments while working for a qualifying public service employer.',
    eligibility: {
      states: [],
      employerTypes: [],
      occupationKeywords: [],
      requiresPublicServiceJob: true,
      loanTypes: ['Direct'],
      other: ['Employer and full-time requirements must be confirmed with the official PSLF resources.', 'Only qualifying payments on eligible loans under eligible plans count.'],
    },
    benefit: 'Forgiveness of the remaining balance after the qualifying payments the program requires (120 monthly payments, from a summary of the statute).',
    requirements: ['Qualifying employment, as the program defines it.', 'Eligible loans and an eligible repayment plan.'],
    limitations: [
      'Payments under the Repayment Assistance Plan count toward PSLF if all other requirements are met (Department of Education letter, 18 July 2025).',
      'The payment count, employer definition and eligible plans were read only through a summary of the statute, not verbatim, so check them at the official source.',
    ],
    sourceUrl: 'https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2025-07-18/federal-student-loan-program-provisions-effective-upon-enactment-under-one-big-beautiful-bill-act',
    lastVerified: VERIFIED,
    status: 'review',
  },
];
