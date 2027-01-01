// Starter lessons for India. They load as drafts and stay private until a person checks them against the sources.
const RBI = 'https://www.rbi.org.in/Scripts';
const SRC = {
  vidyalaxmi: 'PIB: Cabinet approval of PM Vidyalaxmi | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2071131&reg=48&lang=2',
  portal: 'PM Vidyalaxmi portal | https://pmvidyalaxmi.co.in/AboutScheme.aspx',
  prepay: `RBI: Pre-payment Charges on Loans Directions, 2025 | ${RBI}/NotificationUser.aspx?Id=12878`,
  kfs: 'RBI: Key Facts Statement for loans | https://rbidocs.rbi.org.in/rdocs/notification/PDFs/CIRCULARKFS1504242AE2500BAF494C2A82442B0B642705C1.PDF',
  report: `RBI: free annual credit report | ${RBI}/NotificationUser.aspx?Id=10590&Mode=0`,
  ombudsman: 'RBI complaint portal | https://cms.rbi.org.in',
  tax: 'Income Tax Department: section 129 | https://wm.incometaxindia.gov.in/web/guest/w/section-129-94',
};

type Parts = [what: string, why: string, how: string, example: string, mistakes: string[], tips: string[]];
type Lesson = { slug: string; title: string; summary: string; category: string; stage: number; order: number; takeaways: string; related: string; tool: string; sources: string; body: string };

const list = (items: string[]) => items.map((i) => `- ${i}`).join('\n');
function lesson(slug: string, stage: number, category: string, title: string, summary: string, [what, why, how, example, mistakes, tips]: Parts, takeaways: string[], related: string, sources: (keyof typeof SRC)[], tool = ''): Omit<Lesson, 'order'> {
  const body = [['What is it?', what], ['Why does it matter?', why], ['How does it work?', how], ['A simple example', example], ['Common mistakes', list(mistakes)], ['Practical tips', list(tips)]]
    .map(([heading, text]) => `## ${heading}\n\n${text}`).join('\n\n');
  return { slug, stage, category, title, summary, body, takeaways: takeaways.join('\n'), related, tool, sources: sources.map((s) => SRC[s]).join('\n') };
}

const LESSONS = [
  lesson('how-education-loans-work', 1, 'Student Loans 101', 'How an education loan works', 'Sanction, disbursement, moratorium and EMI.', [
    'An education loan is money a bank or NBFC lends for your course. You repay it with interest in monthly instalments called EMIs.',
    'The amount, rate and length you agree to now decide what leaves your account every month for years.',
    'The lender sanctions an amount, then usually pays your college in parts. EMIs normally begin after a moratorium: your course plus some months. A parent or other adult often signs as co-applicant and is normally equally responsible. Before you sign, the lender gives you a Key Facts Statement with the rate, fees and terms.',
    'At an example rate of 10.5% over 10 years, borrowing ₹10,00,000 means an EMI of about ₹13,493. Borrowing ₹15,00,000 means about ₹20,240. These figures ignore interest added before repayment starts.',
    ['Looking only at the sanctioned amount and not the EMI', 'Signing without reading the Key Facts Statement', 'Assuming your co-applicant carries no risk'],
    ['Compare offers from more than one lender', 'Borrow only what your course and living costs need', 'Keep your sanction letter safe'],
  ], ['Check the EMI before you borrow', 'Your co-applicant is usually responsible too'], 'interest-subsidy-schemes,moratorium-interest', ['kfs'], 'borrowing'),

  lesson('interest-subsidy-schemes', 1, 'Student Loans 101', 'PM Vidyalaxmi and CSIS', 'Two central schemes that can pay interest while you study.', [
    'PM Vidyalaxmi gives loans without collateral or a guarantor to students admitted to listed quality institutions. CSIS is an older scheme that pays moratorium interest for lower-income families.',
    'A subsidy can remove much of the interest that would otherwise build up before your first EMI.',
    'Under CSIS, students on approved technical or professional courses with family income up to ₹4.5 lakh a year can get the full moratorium interest paid on up to ₹10 lakh. Under PM Vidyalaxmi, family income up to ₹8 lakh can get a 3% interest subvention on up to ₹10 lakh during the moratorium, for up to one lakh students a year.',
    'On ₹10,00,000, a 3% subvention is worth about ₹30,000 for each full year that the whole amount is outstanding.',
    ['Assuming that qualifying guarantees the 3% subvention, which has a yearly limit', 'Applying without checking that your institution is listed', 'Missing the window to claim the subsidy'],
    ['Apply through the PM Vidyalaxmi portal', 'Keep your income certificate ready', 'Confirm the current rules on the portal before you plan around them'],
  ], ['Check eligibility before you take the loan', 'Rules and limits can change'], 'how-education-loans-work,moratorium-interest', ['vidyalaxmi', 'portal']),

  lesson('moratorium-interest', 2, 'Understanding Interest & Debt', 'Interest during the moratorium', 'Your loan can grow before your first EMI.', [
    'The moratorium is the break before EMIs start, usually your course plus some months. No EMI is due, but interest is usually still charged.',
    'Interest you do not pay is added to what you owe, so your EMI is worked out on a bigger amount.',
    'Interest is normally charged on each part of the loan from the day it is paid out. Lenders differ on whether it is simple or compounded during the moratorium, so ask yours. Many let you pay it as you go.',
    'Suppose ₹5,00,000 is paid out at once at 10% and simple interest runs for two and a half years. That is about ₹1,25,000 of interest before the first EMI, or about ₹4,167 a month if you paid it as you went.',
    ['Thinking no EMI means no interest', 'Not asking how moratorium interest is charged'],
    ['Pay some or all of the interest while studying if your family can', 'Ask whether your lender gives a rate discount for paying it', 'Check the balance before repayment starts'],
  ], ['Interest builds while you study', 'Small payments now reduce later EMIs'], 'interest-subsidy-schemes,prepaying-your-loan', ['kfs'], 'interest'),

  lesson('floating-and-fixed-rates', 2, 'Understanding Interest & Debt', 'Floating and fixed rates', 'Why your EMI or term can change.', [
    'A fixed rate stays the same for the period agreed. A floating rate moves with a benchmark, often the RBI repo rate, plus a margin.',
    'When a floating rate rises, either your EMI goes up or your loan takes longer to finish.',
    'Your sanction letter or Key Facts Statement says which kind you have, the benchmark and how often the rate resets. After a change, ask your lender whether it will change your EMI or your term.',
    'On ₹10,00,000 over 10 years, moving from 10.5% to 11% takes the EMI from about ₹13,493 to about ₹13,775, around ₹282 more a month.',
    ['Assuming your starting rate is permanent', 'Not noticing that the term has grown while the EMI stayed the same'],
    ['Check your rate after RBI policy announcements', 'Keep some room in your monthly budget', 'Update your rate in ClearPath when it changes'],
  ], ['Know your rate type and reset date', 'A longer term costs more in total'], 'moratorium-interest,prepaying-your-loan', ['kfs']),

  lesson('cibil-score', 3, 'Credit Scores & Credit Cards', 'Your CIBIL score and your loan', 'Your EMI history follows you.', [
    'A credit score is a number based on how you have handled borrowing. In India people often call it the CIBIL score, after one of the credit information companies.',
    'Lenders look at it for your next loan or card, and a co-applicant’s record is affected too.',
    'Your education loan appears on your credit report. Paying on time helps your record. Late or missed EMIs can lower the score for both borrower and co-applicant. You can get one free full credit report a year from each credit information company.',
    'Two people owe the same amount. The one with three years of on-time EMIs will usually have the stronger score.',
    ['Missing an EMI because the account was short of money', 'Never checking the report for mistakes'],
    ['Set up auto-debit and keep money in the account before the date', 'Check your free report once a year', 'Dispute errors with the credit information company'],
  ], ['Pay every EMI on time', 'Check your report yearly'], 'emi-trouble', ['report']),

  lesson('education-loan-tax-deduction', 4, 'Repayment & Loan Management', 'Tax deduction on loan interest', 'Section 80E is now section 129.', [
    'You may be able to deduct the interest you pay on an education loan from your taxable income. The Income-tax Act, 2025 puts this in section 129; it was section 80E before.',
    'It can lower your tax in the years when your interest is highest.',
    'It covers interest only, on a loan from a financial institution or approved charitable institution, for higher education of yourself or a relative as the Act defines it. It runs for up to 8 tax years from when you start paying the interest. It is generally not available under the new tax regime.',
    'If you pay ₹60,000 of interest in a year and qualify, your taxable income under the old regime is reduced by ₹60,000. The tax saved depends on your slab.',
    ['Claiming the principal as well', 'Choosing a tax regime without comparing both', 'Losing the interest certificate'],
    ['Ask your lender for a yearly interest certificate', 'Compare both regimes before you file', 'Ask a tax adviser how it applies to you'],
  ], ['Only interest counts', 'Compare tax regimes first'], 'prepaying-your-loan', ['tax']),

  lesson('prepaying-your-loan', 4, 'Repayment & Loan Management', 'Paying your loan off early', 'Extra payments cut interest.', [
    'Prepayment means paying more than your EMI: a part payment, or closing the whole loan early.',
    'Every extra rupee that reduces the principal stops earning interest for the lender.',
    'For floating rate loans to individuals for non-business purposes, sanctioned or renewed on or after 1 January 2026, lenders may not charge for prepayment. Older and fixed rate loans follow their own terms. Ask whether a part payment will cut your term or your EMI.',
    'On ₹10,00,000 at 10.5% over 10 years, paying ₹2,000 extra every month finishes in about 8 years and saves about ₹1.4 lakh of interest.',
    ['Prepaying before keeping any emergency savings', 'Not checking how the lender applied the payment', 'Forgetting the closure letter and collateral papers'],
    ['Confirm any charge in writing first', 'Put part of a bonus or gift towards principal', 'Get a no-dues certificate when you close'],
  ], ['Check your prepayment terms', 'Cutting the term usually saves more'], 'floating-and-fixed-rates,emi-trouble', ['prepay'], 'strategy'),

  lesson('emi-trouble', 4, 'Financial Mistakes to Avoid', 'If you cannot pay an EMI', 'Speak to your lender before the due date.', [
    'Trouble paying can come from a late job offer, a pay cut or an emergency. There are steps to take before it becomes a default.',
    'Missed EMIs can bring extra charges, lower your credit score and your co-applicant’s, and lead to recovery action.',
    'Tell your lender early and ask in writing about options such as more time, a longer term or a lower EMI. The lender does not have to agree, and a longer term costs more interest. If a complaint is not answered within 30 days, or the answer does not satisfy you, you can take it to the RBI Ombudsman.',
    'Your joining date moves from July to October. Writing to the lender in July leaves time to discuss options before anything is missed.',
    ['Ignoring calls and letters', 'Paying an agent who promises to remove your loan record', 'Borrowing on a credit card to cover an EMI without a plan'],
    ['Write to the branch and keep a copy', 'Note who you spoke to and what was agreed'],
  ], ['Ask before you miss a payment', 'Keep everything in writing'], 'cibil-score', ['ombudsman']),
];

export const STARTER_LESSONS: Lesson[] = LESSONS.map((l, order) => ({ ...l, order }));

// The earlier US lessons. Their records are kept, but the site stops showing them once every lesson above is published.
export const RETIRED_SLUGS = [
  'what-college-costs', 'paying-for-college', 'how-student-loan-interest-works', 'federal-vs-private-loans', 'how-much-to-borrow',
  'subsidized-and-unsubsidized', 'student-budget', 'needs-and-wants', 'credit-cards-in-college', 'grace-period-and-servicer',
  'repayment-plans', 'avalanche-and-snowball', 'when-you-cannot-pay', 'refinancing-and-consolidation', 'emergency-fund',
  'credit-scores', 'investing-basics', 'taxes-and-paychecks', 'money-mistakes',
];
