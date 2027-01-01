// Fixed structure of the learning centre. The lessons themselves come from the CMS.
import type { Content } from './cms';

export const TOPICS = ['Student Loans 101', 'Understanding Interest & Debt', 'Federal vs Private Loans', 'Repayment & Loan Management', 'Refinancing & Consolidation', 'College Money Management', 'Budgeting & Saving', 'Credit Scores & Credit Cards', 'Building Financial Independence', 'Financial Mistakes to Avoid'];
export const MONEY_TOPICS = TOPICS.slice(5);

export const STAGES = [
  { title: 'Before college', intro: 'How the loan works and which subsidies to check before you borrow.', next: 'Once your loan is sanctioned, learn what happens while you study.' },
  { title: 'During college', intro: 'Keep an eye on interest and your rate while the course runs.', next: 'In your final year, get ready for your first EMI.' },
  { title: 'Graduation', intro: 'The moratorium is the time to get organised.', next: 'Before the first EMI, learn how to repay well.' },
  { title: 'Repayment', intro: 'Pay on time, save where you can and know what to do if money is tight.', next: 'Revisit any stage whenever your situation changes.' },
];

export const TOOL_NAMES: Record<string, string> = {
  interest: 'Loan interest explainer', borrowing: 'Cost of borrowing', budget: 'Monthly budget planner', 'needs-wants': 'Needs or wants exercise',
  'credit-card': 'Credit card interest', 'emergency-fund': 'Emergency fund calculator', strategy: 'Repayment strategy explainer',
};

// ClearPath tools that go with a topic (they need a free account).
export const TOPIC_LINKS: Record<string, [string, string][]> = {
  'Understanding Interest & Debt': [['/loans', 'Add your loans'], ['/repayment', 'Repayment planner']],
  'Federal vs Private Loans': [['/federal', 'Federal plan comparison']],
  'Repayment & Loan Management': [['/repayment', 'Repayment planner']],
  'Refinancing & Consolidation': [['/refinancing', 'Refinancing check']],
  'Student Loans 101': [['/loans', 'Add your loans']],
};

export const readingMinutes = (l: Pick<Content, 'minutes' | 'body'>) => l.minutes || Math.max(1, Math.round(l.body.split(/\s+/).length / 200));
export const lines = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);
// "Label | https://address" per line; anything that is not https is shown without a link.
export const parseSources = (text: string) => lines(text).map((line) => {
  const [label, url = ''] = line.split('|').map((s) => s.trim());
  return { label, url: url.startsWith('https://') ? url : '' };
});
