// Starter lessons. They load as drafts and stay private until a person checks them against the sources.
const SA = 'https://studentaid.gov';
const CFPB = 'https://www.consumerfinance.gov';
const SRC = {
  types: `Federal Student Aid: subsidized and unsubsidized loans | ${SA}/understand-aid/types/loans/subsidized-unsubsidized`,
  rates: `Federal Student Aid: interest rates | ${SA}/understand-aid/types/loans/interest-rates`,
  repay: `Federal Student Aid: repayment | ${SA}/manage-loans/repayment`,
  def: `Federal Student Aid: default | ${SA}/manage-loans/default`,
  consol: `Federal Student Aid: consolidation | ${SA}/manage-loans/consolidation`,
  fafsa: `Federal Student Aid: FAFSA | ${SA}/h/apply-for-aid/fafsa`,
  estimator: `Federal Student Aid: aid estimator | ${SA}/aid-estimator`,
  scorecard: 'U.S. Department of Education: College Scorecard | https://collegescorecard.ed.gov',
  cfpbLoans: `CFPB: student loans | ${CFPB}/consumer-tools/student-loans/`,
  budget: `CFPB: budgeting | ${CFPB}/consumer-tools/budgeting/`,
  emergency: `CFPB: emergency funds | ${CFPB}/an-essential-guide-to-building-an-emergency-fund/`,
  cards: `CFPB: credit cards | ${CFPB}/consumer-tools/credit-cards/`,
  scores: `CFPB: credit reports and scores | ${CFPB}/consumer-tools/credit-reports-and-scores/`,
  report: 'Free credit reports | https://www.annualcreditreport.com',
  compound: 'SEC Investor.gov: compound interest calculator | https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator',
  irs: 'IRS: tax withholding estimator | https://www.irs.gov/individuals/tax-withholding-estimator',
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
  lesson('what-college-costs', 1, 'College Money Management', 'What college really costs', 'Tuition is only part of the bill.', [
    'The full cost of a year at college is called the cost of attendance. It covers tuition and fees, housing and food, books and supplies, transport and personal costs.',
    'If you plan only for tuition, the other costs often end up borrowed or put on a credit card.',
    'Each school publishes its cost of attendance. Subtract grants and scholarships to get your net price: the amount you must cover from savings, work, family help or loans.',
    'Suppose a year costs $28,000 in total and you receive $10,000 in grants and scholarships. Your net price is $18,000. These are made-up figures to show the sum.',
    ['Comparing schools by tuition alone', 'Forgetting that costs repeat every year and often rise', 'Assuming the advertised price is what you will pay'],
    ['Compare the net price of each school, not the sticker price', 'Ask whether each grant or scholarship renews, and on what conditions'],
  ], ['Plan for the whole cost, not just tuition', 'Net price is the cost after free money'], 'paying-for-college,how-much-to-borrow', ['scorecard', 'estimator']),

  lesson('paying-for-college', 1, 'Student Loans 101', 'Grants, scholarships, work-study and loans', 'Know which money you keep and which you pay back.', [
    'Grants and scholarships are money you usually do not repay. Work-study is a part-time job arranged through your school. A loan is money you borrow and repay with interest.',
    'Using free money and earnings first means borrowing less, and every dollar you do not borrow also saves interest.',
    'The FAFSA form is how you apply for federal grants, work-study and federal loans, and many states and colleges use it too. Submit it every year you study.',
    'A school offers $6,000 in grants, $2,500 in work-study and $5,500 in loans. You can accept the grants and work-study and still decide to borrow less than $5,500.',
    ['Skipping the FAFSA because you think you will not qualify', 'Accepting every loan offered without checking what you need', 'Missing a state or college deadline'],
    ['Apply early', 'Accept free money first, then work-study, then federal loans', 'Be wary of anyone charging a fee to file the FAFSA, which is free'],
  ], ['The FAFSA is free and yearly', 'You can accept less loan than you are offered'], 'how-much-to-borrow,federal-vs-private-loans', ['fafsa']),

  lesson('how-student-loan-interest-works', 1, 'Understanding Interest & Debt', 'What is student loan interest?', 'Interest is the price of borrowing, and it adds up daily.', [
    'Interest is what a lender charges you for using their money. The yearly price is the interest rate. The amount you borrowed is the principal.',
    'Interest decides how much more than the amount borrowed you will pay back. A longer repayment usually means more interest.',
    'Federal student loan interest builds up daily on your balance. Each payment covers the interest first and the rest reduces what you owe. Sometimes unpaid interest is added to the principal, which is called capitalization, and then interest is charged on a larger amount. For federal Direct Loans this can happen after a deferment on an unsubsidized loan, or when you leave income-based repayment. Ending your grace period does not capitalize it.',
    'Borrow $10,000 at an example rate of 6% and repay it over 10 years: the payment is about $111 a month and you pay about $13,322 in total, so about $3,322 is interest.',
    ['Looking only at the monthly payment', 'Believing no interest builds while you are not paying', 'Assuming every loan has the same rate'],
    ['Check the rate on each loan', 'Paying a little extra reduces principal sooner and lowers total interest', 'Ask your servicer how to direct extra payments'],
  ], ['Interest is charged on what you still owe', 'Time matters as much as the rate'], 'subsidized-and-unsubsidized,avalanche-and-snowball', ['rates', 'repay'], 'interest'),

  lesson('federal-vs-private-loans', 1, 'Federal vs Private Loans', 'Federal and private student loans', 'Two kinds of loan with very different safety nets.', [
    'Federal loans come from the U.S. Department of Education. Private loans come from banks, credit unions and other lenders.',
    'Federal loans come with options such as income-based repayment, certain forgiveness programs, deferment and forbearance. Private loans offer only what the lender’s contract says.',
    'Federal loan terms are set by law. Private lenders set rates using your credit, or a co-signer’s, and the rate may be fixed or variable.',
    'Two students each borrow $8,000. One loses a job after graduating. The federal borrower can ask for a payment based on income; the private borrower depends on what the lender is willing to offer.',
    ['Taking a private loan before using federal options', 'Not realising a co-signer is fully responsible for the debt', 'Choosing a variable rate without asking how high it can go'],
    ['Use federal options first', 'Read the whole contract before signing a private loan'],
  ], ['Federal loans carry protections private loans may not', 'A co-signer takes on real risk'], 'how-much-to-borrow,refinancing-and-consolidation', ['types', 'cfpbLoans']),

  lesson('how-much-to-borrow', 1, 'Student Loans 101', 'How much should you borrow?', 'Borrow for what you need, with the repayment in view.', [
    'Deciding how much to borrow means weighing what you need now against the monthly payment you will owe later.',
    'You repay what you borrow plus interest, often for ten years or more, alongside rent and everything else.',
    'Work out your net price, subtract savings and expected earnings, and borrow no more than the gap. Then estimate the monthly payment on the total for all your years of study.',
    'At an example rate of 6% over 10 years, borrowing $20,000 costs about $222 a month. Borrowing $30,000 costs about $333 a month.',
    ['Deciding one year at a time and never adding it up', 'Borrowing the maximum because it is offered', 'Not looking at what graduates of the programme typically earn'],
    ['Ask: what will the monthly payment be?', 'Ask: what happens if I take longer to finish?', 'Return money you do not need; your school can explain how'],
  ], ['Add up all years before you commit', 'Compare the payment with realistic earnings'], 'what-college-costs,how-student-loan-interest-works', ['scorecard', 'repay'], 'borrowing'),

  lesson('subsidized-and-unsubsidized', 2, 'Student Loans 101', 'Subsidized and unsubsidized loans', 'Who pays the interest while you study.', [
    'These are two kinds of federal Direct Loan. Subsidized loans are for undergraduates with financial need. Unsubsidized loans do not require need.',
    'It changes how much you owe on the day repayment starts.',
    'On a subsidized loan the government pays the interest while you study at least half-time, during the grace period and during deferment. On an unsubsidized loan interest builds up from the day the money is paid out.',
    'A $5,500 unsubsidized loan at an example rate of 6% builds about $330 of interest a year. Over four years of study and a six-month grace period that is about $1,485.',
    ['Thinking no payment due means no interest building', 'Not knowing which type each loan is'],
    ['If you can, pay some interest while studying', 'Accept subsidized loans before unsubsidized ones'],
  ], ['Unsubsidized interest starts at once', 'Small interest payments in college can help'], 'how-student-loan-interest-works,grace-period-and-servicer', ['types']),

  lesson('student-budget', 2, 'College Money Management', 'Your first student budget', 'A simple plan for money in and money out.', [
    'A budget is a plan that lists what comes in each month and what you expect to spend.',
    'Without one, it is easy to run short before term ends and borrow to fill the gap.',
    'List income, then fixed costs such as rent, then flexible costs such as food and going out. Compare the two. If spending is higher, change the flexible costs first.',
    'You have $1,200 a month from work and aid. Rent is $650, food $250, transport $80 and phone $40. That leaves $180 for everything else and savings.',
    ['Forgetting costs that come once a term', 'Treating a loan refund as spare money', 'Making a budget once and never looking again'],
    ['Check your spending weekly', 'Set aside money for books before the term starts', 'Keep a small cushion for surprises'],
  ], ['Know your monthly income and fixed costs', 'Review it often'], 'needs-and-wants,emergency-fund', ['budget'], 'budget'),

  lesson('needs-and-wants', 2, 'Budgeting & Saving', 'Needs and wants', 'A quick way to decide what comes first.', [
    'A need is something you must pay for to live and study. A want makes life nicer but can wait.',
    'When money is tight, knowing the difference protects the things that matter.',
    'Cover needs first, then savings, then wants. Some items are mixed: a phone plan is a need, the most expensive one is a want.',
    'Groceries are a need. Ordering delivery three times a week is mostly a want.',
    ['Calling every habit a need', 'Cutting all enjoyment and then giving up on the budget'],
    ['Wait a day before an unplanned purchase', 'Give yourself a small, fixed amount for fun'],
  ], ['Needs first', 'Planned enjoyment is fine'], 'student-budget', ['budget'], 'needs-wants'),

  lesson('credit-cards-in-college', 2, 'Credit Scores & Credit Cards', 'Credit cards and minimum payments', 'Useful if paid in full, expensive if not.', [
    'A credit card lets you borrow up to a limit and repay later. The APR is the yearly price of borrowing on it.',
    'Card interest rates are usually much higher than student loan rates.',
    'If you pay the full statement balance by the due date you usually pay no interest on purchases. If you pay only the minimum, interest is charged on the rest and the debt can last for years.',
    'On $1,000 at an example APR of 24%, paying $30 a month takes about 56 months and costs roughly $660 in interest. Paying $100 a month takes about 12 months and costs roughly $130.',
    ['Treating the limit as extra income', 'Paying only the minimum', 'Missing the due date'],
    ['Pay the full balance each month', 'Set up an automatic payment', 'Keep the balance well below the limit'],
  ], ['Pay in full whenever you can', 'The minimum payment is the expensive route'], 'credit-scores,student-budget', ['cards'], 'credit-card'),

  lesson('grace-period-and-servicer', 3, 'Repayment & Loan Management', 'Your grace period and loan servicer', 'Get organised before the first bill.', [
    'A grace period is the time after you leave school, or drop below half-time, before payments are due. Your loan servicer is the company that manages your loan and takes payments.',
    'The servicer sends your bills and is who you contact for help or to change plan.',
    'Most federal Direct Loans have a six-month grace period. Some loans, including many PLUS and private loans, work differently: parent PLUS loans have no grace period, and graduate PLUS loans made before that program ended on July 1, 2026 have a six-month deferment instead. Find your federal loans and servicer in your StudentAid.gov account.',
    'You graduate in May. With a six-month grace period, your first payment is due around December. Unsubsidized interest keeps building in between.',
    ['Waiting for a bill before checking who your servicer is', 'Not updating your address and email', 'Losing track of private loans'],
    ['List every loan with balance, rate and due date', 'Check your credit report for loans you forgot', 'Ask about automatic payments'],
  ], ['Know your servicer and first due date', 'Grace does not always mean interest-free'], 'repayment-plans,subsidized-and-unsubsidized', ['repay', 'report']),

  lesson('repayment-plans', 3, 'Repayment & Loan Management', 'Federal repayment options', 'Fixed payments or payments tied to income.', [
    'A repayment plan sets how much you pay each month and for how long.',
    'The plan changes both your monthly payment and the total you pay.',
    'If any of your federal Direct Loans was first paid out on or after July 1, 2026, including a new consolidation loan, all your Direct Loans are repaid under one of two plans: the Tiered Standard Plan, with fixed payments over 10 to 25 years depending on the balance, or the Repayment Assistance Plan (RAP), which is based on income. Parent PLUS loans can use only the Tiered Standard Plan. If all your loans are older, you may have other options. The SAVE plan has ended, and PAYE and ICR end no later than July 1, 2028. If you do not choose, your servicer places you in a plan.',
    'On $30,000 at an example rate of 6%, paying over 10 years is about $333 a month and $39,967 in total. Over 20 years it is about $215 a month but $51,583 in total. This shows the effect of time, not a particular federal plan.',
    ['Choosing by the monthly payment alone', 'Ignoring letters about plan changes'],
    ['Check which plans your loans qualify for on StudentAid.gov', 'Review your choice when your income changes'],
  ], ['The date of your loans affects your options', 'Compare total cost, not only the payment'], 'avalanche-and-snowball,when-you-cannot-pay', ['repay']),

  lesson('avalanche-and-snowball', 4, 'Repayment & Loan Management', 'Minimum payments, extra payments, avalanche and snowball', 'Where extra money does the most.', [
    'The minimum payment is the least you must pay on each loan. Avalanche and snowball are two ways to use anything extra.',
    'The order you choose changes how much interest you pay and when each loan disappears.',
    'Pay every minimum. With avalanche, extra goes to the highest interest rate. With snowball, it goes to the smallest balance. When a loan is gone, move its payment to the next one.',
    'You have a $3,000 loan at 4% and a $9,000 loan at 8%. Avalanche targets the 8% loan. Snowball targets the $3,000 loan.',
    ['Paying extra while missing another minimum', 'Not telling the servicer which loan the extra is for', 'Paying extra while working toward forgiveness without checking the effect'],
    ['Keep an emergency fund first', 'Pick the method you will stick with'],
  ], ['Avalanche usually costs less', 'Snowball gives quicker wins'], 'emergency-fund,refinancing-and-consolidation', ['repay', 'cfpbLoans'], 'strategy'),

  lesson('when-you-cannot-pay', 4, 'Financial Mistakes to Avoid', 'If you cannot afford a payment', 'Act early: there are options before default.', [
    'A loan is delinquent from the day after a missed payment. Default is a longer failure to pay; for most federal Direct Loans it happens after 270 days.',
    'Delinquency can damage your credit. Default can lead to the whole balance falling due, collection from wages or tax refunds, and loss of further federal aid.',
    'Contact your servicer before the due date. Ask about an income-based plan, deferment or forbearance. Interest may still build while payments are paused. Unemployment and economic hardship deferments are not available for loans made on or after July 1, 2027. A servicer reports a federal loan to the credit bureaus once it is 90 days late. Private loans follow the lender’s own rules and can default much sooner.',
    'Your hours are cut in March. Calling before the April due date gives you time to change plan before anything is missed.',
    ['Ignoring letters and calls', 'Paying a company to do what your servicer does for free', 'Pausing payments without asking about the interest'],
    ['Call your servicer first', 'Write down who you spoke to and what was agreed'],
  ], ['Ask for help before you miss a payment', 'Help from your servicer is free'], 'repayment-plans,money-mistakes', ['def', 'repay']),

  lesson('refinancing-and-consolidation', 4, 'Refinancing & Consolidation', 'Refinancing and consolidation', 'They sound alike and are very different.', [
    'A federal Direct Consolidation Loan combines federal loans into one federal loan. Refinancing replaces loans with a new private loan.',
    'Refinancing federal loans permanently gives up federal protections. Consolidation keeps them federal but can change benefits.',
    'Consolidation sets a fixed rate from the weighted average of your old rates, rounded up to the next one-eighth of a percent, so it does not lower them. Unpaid interest becomes part of the new balance. A consolidation loan taken out on or after July 1, 2026 can only use the Tiered Standard Plan or RAP. Refinancing offers a new rate based on your credit and income.',
    'Refinancing might cut a rate from 8% to 6%, but if you later lose your job you can no longer use federal income-based plans.',
    ['Refinancing federal loans without reading what is lost', 'Choosing a much longer term for a smaller payment', 'Consolidating during the grace period without checking the effect'],
    ['Compare total cost as well as the payment', 'Refinancing only private loans is an option'],
  ], ['Refinancing federal loans cannot be undone', 'Consolidation does not lower your rate'], 'federal-vs-private-loans', ['consol', 'cfpbLoans']),

  lesson('emergency-fund', 5, 'Budgeting & Saving', 'Building an emergency fund', 'A cushion that keeps surprises off your credit card.', [
    'An emergency fund is money set aside only for urgent, unplanned costs or a loss of income.',
    'Without it, a car repair or medical bill can become expensive debt or a missed loan payment.',
    'Start with a small target, save automatically, and grow it toward several months of essential costs.',
    'Essential costs of $1,800 a month mean three months is $5,400. Saving $150 a month reaches it in 36 months, before any interest.',
    ['Waiting until debts are gone to save anything', 'Keeping the money where you will spend it', 'Using it for planned purchases'],
    ['Use a separate savings account', 'Refill it after you use it'],
  ], ['Small and regular beats waiting', 'Keep it separate and easy to reach'], 'student-budget,avalanche-and-snowball', ['emergency'], 'emergency-fund'),

  lesson('credit-scores', 5, 'Credit Scores & Credit Cards', 'How credit scores work', 'A number built from how you have handled borrowing.', [
    'A credit score is a number lenders use to judge how likely you are to repay. It is based on your credit report.',
    'It affects loan approval and rates, and can matter when renting a home.',
    'Scoring models commonly weigh paying on time, how much of your limits you use, how long you have had credit, new applications and the mix of accounts. Payment history usually matters most. Student loans appear on your report.',
    'Two people owe the same amount. The one who has paid on time for three years will usually have the stronger score.',
    ['Missing payments', 'Using most of a card limit', 'Applying for several cards at once', 'Paying someone to "fix" accurate information'],
    ['Check your reports at AnnualCreditReport.com, which is free', 'Dispute errors with the credit bureau', 'Checking your own report does not lower your score'],
  ], ['Pay on time', 'Keep card balances low'], 'credit-cards-in-college', ['scores', 'report']),

  lesson('investing-basics', 5, 'Building Financial Independence', 'Compound interest and investing basics', 'Growth on top of growth, with risk.', [
    'Compound interest means earning a return on your money and on earlier returns. Investing means buying assets that may grow but can also lose value.',
    'Time lets small amounts grow, which is why starting matters.',
    'Returns are never guaranteed. Money needed soon usually belongs in savings. A workplace retirement plan may add an employer match.',
    'As a calculation only: $1,000 growing at 7% a year becomes about $7,600 after 30 years and about $15,000 after 40. Real returns vary and can be negative.',
    ['Investing money you will need soon', 'Chasing tips or promises of guaranteed returns', 'Ignoring fees'],
    ['Learn what an employer match offers', 'Spread money across many investments rather than one', 'This is education, not advice about what to buy'],
  ], ['Starting early helps', 'Higher possible returns mean more risk'], 'emergency-fund,taxes-and-paychecks', ['compound']),

  lesson('taxes-and-paychecks', 5, 'Building Financial Independence', 'Taxes and your paycheck', 'Why take-home pay is less than your salary.', [
    'Gross pay is what you earn before deductions. Net pay is what reaches your account.',
    'A budget built on gross pay will run short.',
    'Employers usually withhold federal income tax, Social Security and Medicare, and often state tax, plus any benefits you choose. You may owe more or get a refund when you file your return.',
    'A $3,000 monthly salary does not mean $3,000 to spend. Check your first pay stub for the real figure.',
    ['Budgeting before seeing a pay stub', 'Never reviewing your W-4 form after a life change'],
    ['Read each line of your pay stub', 'Use the IRS withholding estimator'],
  ], ['Budget from net pay', 'Check withholding when life changes'], 'student-budget', ['irs']),

  lesson('money-mistakes', 5, 'Financial Mistakes to Avoid', 'Common money mistakes in your twenties', 'Easy to make, and all fixable.', [
    'These are habits that quietly cost money or limit choices.',
    'Small problems are far easier to fix early.',
    'Most come from not looking: at balances, rates, due dates or spending.',
    'A $15 monthly subscription you forgot costs $180 a year.',
    ['Missing loan or card payments', 'Carrying a card balance', 'Having no emergency savings', 'Refinancing federal loans without understanding the loss', 'Paying for loan "forgiveness" services'],
    ['Put due dates in a calendar', 'Review accounts once a month', 'Ask for help without embarrassment'],
  ], ['Look at your money regularly', 'Ask early when something is wrong'], 'when-you-cannot-pay,emergency-fund', ['cfpbLoans', 'budget']),
];

export const STARTER_LESSONS: Lesson[] = LESSONS.map((l, order) => ({ ...l, order }));
