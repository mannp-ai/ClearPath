// Versioned federal student-loan repayment rules. Nothing here is hard-coded in the engine or the frontend:
// every calculation records the rule version it used, so an old saved result can always be traced and a rule
// change becomes a new version rather than an edit.
//
// Each rule group says how far it was checked on 2026-12-15:
//   verified    read verbatim on an official page (statute text on govinfo.gov, ED Dear Colleague Letter)
//   partly      some figures verbatim, others only through a summary of the statute or not read
//   unverified  not read on any official page during this review; shown to users with a warning
// If a rule cannot be verified, its formula is not invented: it is left out and listed under `unresolved`.

export type Verification = 'verified' | 'partly' | 'unverified';

export interface RuleSource {
  label: string;
  url: string;
  publisher: string;
  date?: string;
  official: boolean;
}

export interface RuleVersion {
  id: string;
  label: string;
  effectiveFrom: string; // ISO date the rules start to apply
  lastReviewed: string; // ISO date a person last checked the sources
  sources: Record<string, RuleSource>;
  rap: {
    verification: Verification;
    note: string;
    sourceIds: string[];
    // Annual base payment by adjusted gross income. `annualAmount` is a flat amount; `rate` is a share of the whole AGI.
    baseBands: Array<{ upTo: number | null; annualAmount?: number; rate?: number }>;
    minMonthly: number;
    perDependent: number;
    principalMatchMax: number;
    forgivenessPayments: number;
  };
  tieredStandard: { verification: Verification; note: string; sourceIds: string[]; bands: Array<{ below: number | null; years: number }> };
  standardTenYear: { verification: Verification; note: string; sourceIds: string[]; years: number };
  ibr: { verification: Verification; note: string; sourceIds: string[]; rate: number; forgivenessPayments: number; povertyMultiple: number };
  poverty: { year: number; verification: Verification; note: string; sourceIds: string[]; household1: number; additionalPerPerson: number };
  grace: { verification: Verification; note: string; sourceIds: string[]; months: number };
  unresolved: string[];
}

const SOURCES: Record<string, RuleSource> = {
  law: {
    label: 'Public Law 119-21, sections 81001 and 82001 (statute text)',
    url: 'https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm',
    publisher: 'U.S. Government Publishing Office',
    date: '2025-07-04',
    official: true,
  },
  dcl: {
    label: 'Dear Colleague Letter GEN-25-04: provisions effective upon enactment',
    url: 'https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2025-07-18/federal-student-loan-program-provisions-effective-upon-enactment-under-one-big-beautiful-bill-act',
    publisher: 'U.S. Department of Education, Federal Student Aid',
    date: '2025-07-18',
    official: true,
  },
  poverty: {
    label: '2026 HHS poverty guidelines',
    url: 'https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines',
    publisher: 'U.S. Department of Health and Human Services, ASPE',
    date: '2026-01-15',
    official: true,
  },
  code: {
    label: '20 U.S.C. 1087e and 1078 (U.S. Code text)',
    url: 'https://www.law.cornell.edu/uscode/text/20/1087e',
    publisher: 'Legal Information Institute, Cornell Law School (not a government site)',
    official: false,
  },
};

export const RULE_VERSIONS: RuleVersion[] = [
  {
    id: 'us-federal-2026-07-01',
    label: 'Federal repayment rules from 1 July 2026 (Public Law 119-21)',
    effectiveFrom: '2026-07-01',
    lastReviewed: '2026-12-15',
    sources: SOURCES,
    rap: {
      verification: 'partly',
      note: 'Formula structure, $50 per dependent, interest waiver, principal match and 360 payments were read in the statute. The income bands and the $10 minimum were read only through a summary of the statute and agree with each other.',
      sourceIds: ['law', 'dcl'],
      baseBands: [
        { upTo: 10000, annualAmount: 120 },
        { upTo: 20000, rate: 0.01 },
        { upTo: 30000, rate: 0.02 },
        { upTo: 40000, rate: 0.03 },
        { upTo: 50000, rate: 0.04 },
        { upTo: 60000, rate: 0.05 },
        { upTo: 70000, rate: 0.06 },
        { upTo: 80000, rate: 0.07 },
        { upTo: 90000, rate: 0.08 },
        { upTo: 100000, rate: 0.09 },
        { upTo: null, rate: 0.1 },
      ],
      minMonthly: 10,
      perDependent: 50,
      principalMatchMax: 50,
      forgivenessPayments: 360,
    },
    tieredStandard: {
      verification: 'verified',
      note: 'Term by total principal when repayment starts, for loans made on or after 1 July 2026. The statute does not state a minimum payment, so none is applied.',
      sourceIds: ['law'],
      bands: [
        { below: 25000, years: 10 },
        { below: 50000, years: 15 },
        { below: 100000, years: 20 },
        { below: null, years: 25 },
      ],
    },
    standardTenYear: {
      verification: 'unverified',
      note: 'The ten-year standard plan for loans made before 1 July 2026 was not read on an official page in this review. It is modelled as a fixed payment over ten years.',
      sourceIds: ['code'],
      years: 10,
    },
    ibr: {
      verification: 'partly',
      note: 'The 10 percent rate and 20-year term for loans made from 1 July 2014 to 30 June 2026 come from the Department of Education letter. The definition of discretionary income (income above 150 percent of the poverty guideline) was not read on an official page.',
      sourceIds: ['dcl'],
      rate: 0.1,
      forgivenessPayments: 240,
      povertyMultiple: 1.5,
    },
    poverty: {
      year: 2026,
      verification: 'partly',
      note: 'The 2026 guideline for one person and the increment above eight people were read. The increment for households of two to eight is assumed to be the same.',
      sourceIds: ['poverty'],
      household1: 15960,
      additionalPerPerson: 5680,
    },
    grace: {
      verification: 'partly',
      note: 'Six months, and interest accruing from disbursement on unsubsidized loans, were read through a summary of the statute. No interest on subsidized loans before repayment, and capitalization when repayment starts, were not read on an official page.',
      sourceIds: ['code'],
      months: 6,
    },
    unresolved: [
      'Regulatory text for how interest accrues daily and when it capitalizes (34 CFR 685.202) could not be read.',
      'The ten-year standard plan, and the rule that caps IBR at the standard payment, were not read on an official page.',
      'IBR for loans made before 1 July 2014 (different percentage and term) is not modelled.',
      'Parent PLUS loans are excluded from RAP by statute; consolidated Parent PLUS loans are not modelled.',
      'How a servicer allocates a payment across loans is not specified in the text read; the model pays interest first, then the highest rate.',
      'StudentAid.gov could not be read, so no application URL or form name is stored.',
    ],
  },
];

export const CURRENT_RULE_VERSION_ID = RULE_VERSIONS[RULE_VERSIONS.length - 1].id;

export function getRuleVersion(id: string = CURRENT_RULE_VERSION_ID): RuleVersion | undefined {
  return RULE_VERSIONS.find((version) => version.id === id);
}
