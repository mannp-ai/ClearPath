export type BlogArticle = {
  slug: string;
  title: string;
  summary: string;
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
- A new Income-tax Act took effect on 1 April 2026, so section numbers have changed. Use the current form's wording.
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
