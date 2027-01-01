export type BlogArticle = {
  slug: string;
  title: string;
  summary: string;
  description?: string;
  category: string;
  authorName: string;
  publishedAt: string;
  body: string;
};

export const BLOG_CATEGORIES = [
  'Articles',
  'Industry updates',
  'Knowledge sharing',
  'Company news',
] as const;

// Shown alongside (or until) CMS posts are published, so /blog always has content on deployment.
export const STARTER_POSTS: BlogArticle[] = [
  {
    slug: 'how-education-loans-work-in-india',
    description: 'How an education loan works in India: sanction, disbursement, moratorium and EMI, the words you will see and what to check before you sign.',
    title: 'How an education loan works in India',
    summary: 'Sanction, disbursement, moratorium and EMI in plain words.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `An education loan is approved once, usually paid to your college in parts, and repaid in monthly instalments (EMIs) that begin after a break called the moratorium.

## The four stages
- Sanction: the lender approves an amount and gives you a sanction letter with the rate and terms.
- Disbursement: money is released, often term by term. Interest normally starts on each amount from the day it is released.
- Moratorium: usually your course plus some months. EMIs are not due yet, but interest usually keeps building.
- Repayment: you pay EMIs until the loan is closed.

## Words you will see
- Co-applicant: a parent or other adult who signs with you and is normally equally responsible.
- Collateral: property or a deposit pledged against the loan. Smaller loans often need none.
- Floating rate: the rate can change with a benchmark such as the repo rate. A fixed rate does not.

## Before you sign
Read the Key Facts Statement. Check the rate, how moratorium interest is charged, any fees and the prepayment terms.

Try your figures in the [loan calculator](/calculator). Terms differ between lenders, so your sanction letter is the final word.`,
  },
  {
    slug: 'pay-interest-during-moratorium',
    description: 'Should you pay interest during your education loan moratorium? A rupee example shows the EMI and total cost both ways, and when not to.',
    title: 'Should you pay interest during the moratorium?',
    summary: 'Paying while you study can lower every EMI that follows.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `If you can afford it, paying interest during the moratorium usually makes the loan cheaper. It stops that interest being added to the amount your EMIs are worked out on.

## An example
Take ₹10,00,000 at 11% with 30 months before repayment, then 10 years of EMIs. This assumes the whole loan is released on day one and interest is simple.

- Pay nothing until then: ₹12,75,000 is owed, the EMI is about ₹17,563, and you pay about ₹21.08 lakh in all.
- Pay about ₹9,167 interest a month: ₹10,00,000 is owed, the EMI is about ₹13,775, and you pay about ₹19.28 lakh in all.

The difference is about ₹1.8 lakh. A real loan released in parts will build less interest.

## If you cannot pay it all
Part payments still help. Ask your lender how they are applied, and whether any rate concession applies when you pay during study.

## When not to
Do not borrow on a card or skip essentials to do it. Keep some money for emergencies.

Use the months field in the [loan calculator](/calculator) to see your own figures.`,
  },
  {
    slug: 'pm-vidyalaxmi-csis-interest-subsidy',
    description: 'Who can get an education loan interest subsidy from PM Vidyalaxmi or CSIS: income limits, courses, loan cap, what rules you out and how to apply.',
    title: 'PM Vidyalaxmi and CSIS: who can get an interest subsidy',
    summary: 'Two central schemes can reduce moratorium interest. Check the conditions.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `Two central government schemes can pay some or all of the interest during your moratorium, if you qualify. The [PM Vidyalaxmi guidelines](https://education.gov.in/sites/upload_files/mhrd/files/document-reports/PM_Vidyalaxmi_Scheme_Guidelines.pdf) set out the rules.

## Full interest subsidy (PM-USP CSIS)
- Family income up to ₹4.5 lakh a year.
- Technical or professional courses at approved institutions.
- Covers moratorium interest on loans up to ₹10 lakh.

## 3% subvention (PM Vidyalaxmi)
- Family income up to ₹8 lakh a year.
- Admission to a listed quality institution.
- Applies during the moratorium, on up to ₹10 lakh of the loan.
- Limited to one lakh students a year, so qualifying does not guarantee it.

## What rules you out
Students already getting another government scholarship, interest subvention or fee reimbursement are not eligible. Later years also depend on satisfactory academic results.

## How to apply
Apply through the PM Vidyalaxmi portal and check that your college is on the list. Keep your income certificate ready.

Rules and limits can change. Confirm them on the official portal before you plan around a subsidy.`,
  },
  {
    slug: 'how-to-repay-education-loan-faster',
    description: 'Repay your education loan faster: what to do first, what a small extra payment saves in rupees and what to ask your lender before prepaying.',
    title: 'How to repay your education loan faster',
    summary: 'A small extra payment each month can take years off the loan.',
    category: 'Articles',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `Pay more than the EMI whenever you safely can, and make sure the extra reduces your principal.

## Do these in order
- Pay every EMI on time.
- Keep a small emergency fund.
- Clear costlier debt, such as credit card balances, first.
- Then add a fixed extra amount to your loan each month.

## An example
₹10,00,000 at 11% over 10 years has an EMI of about ₹13,775. Paying ₹2,000 more each month closes it in about 8 years and saves about ₹1.49 lakh in interest. This assumes the rate stays the same.

## Check with your lender
- Is there a charge for paying early?
- Will the extra shorten the term or lower the EMI? Shortening the term saves more.
- How do you send it so that it is not treated as an advance EMI?

With more than one loan, see [avalanche vs. snowball](/blog/avalanche-vs-snowball-which-saves-more).`,
  },
  {
    slug: 'education-loan-prepayment-charges',
    description: 'Can your lender charge you for paying an education loan early? What the RBI 2025 Directions say and what to ask before you prepay or foreclose.',
    title: 'Prepayment and foreclosure charges: what to ask your lender',
    summary: 'New RBI rules remove these charges for many floating rate loans.',
    category: 'Industry updates',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `Under the [RBI Pre-payment Charges Directions, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12878), lenders may not charge individuals for prepaying floating rate loans taken for non-business purposes, where the loan was sanctioned or renewed on or after 1 January 2026.

## If your loan is older or fixed rate
Charges may apply. Your sanction letter or Key Facts Statement should say.

## Ask these before you pay early
- Is my rate floating or fixed?
- Is there any charge to part pay or close the loan?
- Is there a minimum amount?
- Will my term or my EMI change?
- How do I get a closure letter and my collateral documents back?

## A message you can send
"Please confirm in writing whether any prepayment or foreclosure charge applies to my education loan, and how a part payment will be applied."

Check the current RBI text if your lender's answer differs.`,
  },
  {
    slug: 'first-emi-checklist',
    description: 'A 30 day checklist before your first education loan EMI: confirm the date and amount, set up auto debit, check subsidies and avoid a late payment.',
    title: 'Your first EMI: a 30 day checklist',
    summary: 'What to do in the month before repayment starts.',
    category: 'Articles',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `A month before repayment starts, confirm the date and amount, and set up the payment.

## Four weeks before
- Ask your lender for the first EMI date and the amount now owed.
- Check that the rate matches your sanction letter.

## Three weeks before
- Set up auto debit from an account that will have money in it.
- Fit the EMI into your monthly budget.

## Two weeks before
- Check whether you qualify for any [interest subsidy](/blog/pm-vidyalaxmi-csis-interest-subsidy).
- Save your loan statement and note [the five numbers](/blog/five-numbers-to-find-before-planning).

## The week of payment
- Keep the balance ready two days early.
- Confirm that the payment went through.

If you cannot pay, contact your lender before the due date. Asking early gives you more choices.`,
  },
  {
    slug: 'missed-emi-credit-score',
    description: 'What a missed education loan EMI can do to your CIBIL score, how long it can stay on your report and what to do before and after you miss one.',
    title: 'What a missed EMI can do to your credit score',
    summary: 'Act early. A late payment can stay on your record for years.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `A missed EMI can be reported to credit bureaus such as CIBIL and lower your score. There is no fixed number of points; it depends on how late you are and on your wider history.

## Why it lasts
A late payment can stay on your credit report for several years and can affect later loans or cards. A co-applicant may be affected too, so ask your lender how the loan is reported.

## If you have missed one
- Pay it as soon as you can, with any charge.
- Ask the lender what has been reported.
- Set up auto debit and a reminder.

## If you are about to miss one
Call the lender before the date and ask what options they offer.

## If the report is wrong
Raise a dispute with the credit bureau and keep your payment proof.`,
  },
  {
    slug: 'study-abroad-loan-weak-rupee',
    title: 'Studying abroad on a loan when the rupee moves',
    summary: 'A weaker rupee raises your costs. Plan a buffer before you borrow.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-20',
    body: `If your fees are in a foreign currency and your loan is in rupees, a weaker rupee means you need more rupees for the same bill.

## An example
Suppose fees are $20,000. At ₹85 to the dollar that is ₹17,00,000. At ₹90 it is ₹18,00,000, so you need ₹1,00,000 more. These rates are only for illustration.

## Plan for it
- Ask how the lender releases money and at which exchange rate.
- Ask whether the limit can be increased, and what that costs.
- Keep a buffer in your budget for living costs.
- Compare the EMI at a higher amount in the [loan calculator](/calculator).

Earning abroad later can help, but do not count on a job or a rate that nobody can promise.`,
  },
  {
    slug: 'rbi-repo-rate-6-percent-education-loan-emi',
    title: 'The repo rate is now 6%. What that can do to your education loan EMI',
    summary: 'RBI raised its policy rate by half a point on 4 December 2026. Here is who is affected and what to check.',
    category: 'Industry updates',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-19',
    body: `On 4 December 2026, the Reserve Bank of India raised the policy repo rate by 0.50 percentage points to 6.00%, according to the [RBI's policy statement](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=64116). The next policy meeting is scheduled for 3 to 5 February 2027.

## Does it change your loan?
If your education loan has a floating rate linked to the repo rate, your rate can rise at its next reset date. A fixed-rate loan does not change. Your sanction letter or loan statement says which you have.

## An example
Take ₹10,00,000 repaid over 10 years. These figures assume the whole increase is passed on and the term stays the same.
- At 10.5%, the EMI is about ₹13,493.
- At 11.0%, it is about ₹13,775.
- That is about ₹282 more each month, or about ₹33,800 over 10 years.

Some lenders keep your EMI the same and make the term longer instead. Ask which one applies to you.

## What to do this week
- Find your current rate and next reset date.
- Ask your lender whether your EMI or your term will change.
- Enter the new rate in the [loan calculator](/calculator) and compare.

This is general information, not advice about your loan.`,
  },
  {
    slug: 'gen-z-first-credit-card-before-first-emi',
    title: 'Your first credit card can arrive before your first EMI. Protect your score',
    summary: 'Half of new credit card customers in India are now Gen Z, according to TransUnion CIBIL data.',
    category: 'Industry updates',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-19',
    body: `As of March 2026, half of people getting a credit card for the first time were aged 30 or below. The figure comes from TransUnion CIBIL research [reported by Outlook Business](https://www.outlookbusiness.com/industry/credit-cards-bnpl-unsecured-loans-how-gen-z-is-rewriting-indias-borrowing-habit), which also reports that many new card holders already had other credit open.

## Why it matters with an education loan
Your education loan is part of your credit history. Missed payments on a card, a pay-later plan or a phone EMI can affect that same history, and lenders look at it when you apply for a car or home loan.

## Four habits that help
- Pay every bill and EMI on time. Set a reminder a few days early.
- Pay the full card bill, not only the minimum amount due.
- Count pay-later plans as debt. Add them up before taking another.
- Check your credit report once in a while and dispute anything that is not yours.

## Before your grace period ends
List every payment you will owe each month, including the education loan EMI that is about to start. If the total does not fit your expected pay, speak to your lender before the first due date, not after it.`,
  },
  {
    slug: 'moratorium-interest-what-studying-costs',
    description: 'See how an education loan grows during the moratorium: a worked rupee example of the interest, the higher EMI and what paying early saves.',
    title: 'Your loan can grow while you study. Here is by how much',
    summary: 'A worked example of interest during the moratorium, and what paying it early can save.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-19',
    body: `Many education loans give you a break from EMIs while you study and for a short time after. The break from payments is not always a break from interest.

## A worked example
Take ₹10,00,000 at 11% with a 30-month break, then 10 years of repayment. We assume simple interest during the break, added to the loan when repayment starts.
- Interest during the break: about ₹2,75,000.
- If you pay nothing until the break ends, the EMI is about ₹17,563.
- If you pay the interest each month, about ₹9,167, the EMI later is about ₹13,775.
- Paying as you go costs about ₹1.8 lakh less in total in this example.

## If you cannot pay all of it
Pay what you can. Any amount that reduces the interest before it is added to the loan helps. Ask your lender how part payments are applied, and keep the receipts.

## Check your own terms
Lenders differ on when interest is added and whether it compounds. Read your sanction letter, then test your numbers in the [loan calculator](/calculator).`,
  },
  {
    slug: 'education-loan-interest-tax-deduction',
    title: 'Education loan interest and income tax: what to check before you file',
    summary: 'The interest part of your EMI may be deductible. The conditions matter.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-19',
    body: `Indian tax law has allowed a deduction for interest paid on an education loan, long known as Section 80E. [BankBazaar's education loan guide](https://www.bankbazaar.com/education-loan.html) describes it as covering interest only, with no upper limit, for up to 8 years.

## What counts
- Only the interest part of your payment. Repaying principal does not count.
- Keep the interest certificate from your lender as proof.

## Check these before you rely on it
- A new Income-tax Act took effect on 1 April 2026. From tax year 2026-27 this deduction is in [section 129](https://www.incometaxindia.gov.in/w/section-129-94), for up to 8 tax years starting when you begin repaying interest.
- Deductions like this are generally not available if you file under the new tax regime. Compare both regimes before you choose.
- Who can claim depends on whose name the loan is in and who it was taken for.

A tax adviser or the income tax department can confirm how this applies to you. ClearPath does not give tax advice.`,
  },
  {
    slug: 'avalanche-vs-snowball-which-saves-more',
    title: 'Avalanche vs. Snowball: which repayment method actually saves more?',
    summary: 'A plain-English breakdown of how both strategies work, when each makes sense, and how much interest they save on typical education loans.',
    category: 'Articles',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-10',
    body: `When you have more than one student loan, deciding where to put an extra monthly payment can feel like guesswork. Two well-known methods take different approaches.

## The Avalanche method
With Avalanche, you pay the minimum on every loan and send every extra rupee to the loan with the highest interest rate first. Mathematically, this always minimizes the total interest you pay and usually gets you debt-free fastest.

## The Snowball method
With Snowball, you target the loan with the smallest remaining balance first. Clearing a whole loan early frees up its minimum payment and gives you a quick psychological win.

## Which one should you pick?
- Pick Avalanche if your highest-rate loan is significantly costlier than the rest and you want maximum savings.
- Pick Snowball if seeing a loan hit zero quickly will help you stay consistent.
- Use the ClearPath repayment planner to test both side by side with your own numbers before deciding.`,
  },
  {
    slug: 'five-numbers-to-find-before-planning',
    title: '5 numbers to pull from your loan statement before you build a payoff plan',
    summary: 'No spreadsheets or bank logins needed. Five figures from your loan statement are enough.',
    category: 'Knowledge sharing',
    authorName: 'ClearPath Team',
    publishedAt: '2026-11-25',
    body: `Most borrowers delay planning because their loan portal feels overwhelming. Before you open any calculator, grab these five numbers for each loan:

## Your 5-number checklist
- Current principal balance (plus any unpaid accrued interest)
- Annual interest rate (APR) and whether it is fixed or floating
- Minimum monthly payment
- Remaining loan term in months
- Grace-period end date, if you have not graduated yet

Once you have those five numbers, enter them into ClearPath to see your debt-free date and test how small extra payments change the outcome.`,
  },
  {
    slug: 'clearpath-launches-public-reviews-and-india-pilot',
    title: 'ClearPath opens public reviews and student pricing in India',
    summary: 'You can now leave a review, and students in India can buy a one-time Pro pass.',
    category: 'Company news',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-18',
    body: `ClearPath has added two things this month.

## Public reviews
You can read and submit reviews on the [Reviews](/reviews) page. A person checks each one, with your permission, before it is published.

## Student pricing in India
ClearPath is free to start, with no card needed. Pro adds saved plans, reminders and PDF reports. It is a one-time pass of ₹100 for 30 days or ₹799 for a year, it does not renew by itself, and you can ask for a full refund within 7 days. See [Pricing](/pricing).`,
  },
];
