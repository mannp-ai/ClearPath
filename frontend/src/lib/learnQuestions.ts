// One check per starter lesson, written from that lesson's own text. A lesson without an entry simply has no question.
export type Question = { q: string; options: string[]; answer: number; why: string };

const q = (text: string, options: string[], answer: number, why: string): Question => ({ q: text, options, answer, why });

export const QUESTIONS: Record<string, Question> = {
  'how-education-loans-work': q('Who is normally also responsible for repaying the loan?', ['Your college', 'Your co-applicant', 'Nobody else'], 1, 'A co-applicant is usually equally responsible.'),
  'interest-subsidy-schemes': q('Up to what family income can a student get the 3% PM Vidyalaxmi subvention?', ['₹4.5 lakh', '₹8 lakh', 'Any income'], 1, 'It is limited to one lakh students a year.'),
  'moratorium-interest': q('No EMI is due while you study. What about interest?', ['It stops', 'It is usually still charged', 'The college pays it'], 1, 'Unpaid interest is added to what you owe.'),
  'floating-and-fixed-rates': q('A floating rate rises. What can happen?', ['Your EMI or term goes up', 'Nothing', 'The loan shrinks'], 0, 'Ask your lender which of the two changes.'),
  'cibil-score': q('What helps your credit record most?', ['Paying every EMI on time', 'Taking more cards', 'Never checking your report'], 0, 'Late EMIs affect the co-applicant too.'),
  'education-loan-tax-deduction': q('Which part of your EMI can be deducted, if you qualify?', ['Principal', 'Interest', 'The whole EMI'], 1, 'Only interest counts, and generally only under the old regime.'),
  'prepaying-your-loan': q('A floating rate loan sanctioned in 2026: what is the charge for prepaying it?', ['2%', 'None for an individual non-business loan', 'One EMI'], 1, 'Older and fixed rate loans follow their own terms.'),
  'emi-trouble': q('You may miss next month’s EMI. What first?', ['Wait', 'Write to your lender before the due date', 'Pay an agent'], 1, 'Early contact leaves time to discuss options.'),
  'what-college-costs': q('A year costs $28,000 and you get $10,000 in grants. What is your net price?', ['$28,000', '$18,000', '$38,000'], 1, 'Net price is the cost after money you do not repay.'),
  'paying-for-college': q('Which of these do you usually not have to repay?', ['A federal loan', 'A grant', 'A private loan'], 1, 'Grants and scholarships are usually yours to keep.'),
  'how-student-loan-interest-works': q('What does each federal loan payment cover first?', ['Interest', 'The amount you borrowed', 'A servicer fee'], 0, 'Interest is paid first, and the rest reduces what you owe.'),
  'federal-vs-private-loans': q('Which kind of loan offers repayment based on income by law?', ['Private', 'Federal', 'Both'], 1, 'Private loans offer only what the contract says.'),
  'how-much-to-borrow': q('What should you weigh before borrowing?', ['The most you are offered', 'The monthly payment you will owe later', 'What your friends borrow'], 1, 'Add up all your years and check the payment.'),
  'subsidized-and-unsubsidized': q('On which loan does interest build while you study?', ['Subsidized', 'Unsubsidized', 'Neither'], 1, 'Unsubsidized interest starts when the money is paid out.'),
  'student-budget': q('Spending is higher than income. What do you change first?', ['Rent', 'Flexible costs', 'Nothing, borrow the gap'], 1, 'Flexible costs such as going out are the quickest to change.'),
  'needs-and-wants': q('Which is mostly a want?', ['Groceries', 'A basic phone plan', 'Ordering delivery three times a week'], 2, 'You need food, but delivery is a choice.'),
  'credit-cards-in-college': q('How do you usually avoid interest on card purchases?', ['Pay the minimum', 'Pay the full statement balance by the due date', 'Stay under the limit'], 1, 'Paying only the minimum lets interest build on the rest.'),
  'grace-period-and-servicer': q('Who sends your bills and helps you change plan?', ['Your loan servicer', 'Your college', 'A credit bureau'], 0, 'You can find your servicer in your StudentAid.gov account.'),
  'repayment-plans': q('A lower monthly payment over more years usually means what?', ['Less interest in total', 'More interest in total', 'No difference'], 1, 'Compare the total cost, not only the payment.'),
  'avalanche-and-snowball': q('Where does avalanche put extra money?', ['The smallest balance', 'The highest interest rate', 'The newest loan'], 1, 'Snowball is the one that targets the smallest balance.'),
  'when-you-cannot-pay': q('You will struggle to pay next month. What is the best first step?', ['Wait for a letter', 'Contact your servicer before the due date', 'Pay a company to fix it'], 1, 'Help from your servicer is free.'),
  'refinancing-and-consolidation': q('Which one permanently gives up federal protections?', ['Federal consolidation', 'Refinancing federal loans with a private lender', 'Both'], 1, 'Consolidation keeps loans federal.'),
  'emergency-fund': q('What is an emergency fund for?', ['A planned holiday', 'Urgent, unplanned costs or lost income', 'Extra loan payments'], 1, 'Keep it separate so it is there when something breaks.'),
  'credit-scores': q('What usually matters most in a credit score?', ['Payment history', 'Your salary', 'Checking your own report'], 0, 'Checking your own report does not lower your score.'),
  'investing-basics': q('Where does money you need soon usually belong?', ['Investments', 'Savings', 'A credit card'], 1, 'Investments can lose value just when you need the money.'),
  'taxes-and-paychecks': q('Which figure should your budget use?', ['Gross pay', 'Net pay', 'Your yearly salary'], 1, 'Net pay is what reaches your account.'),
  'money-mistakes': q('A forgotten $15 monthly subscription costs how much a year?', ['$15', '$150', '$180'], 2, '$15 a month for 12 months is $180.'),
};
