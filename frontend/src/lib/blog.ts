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
    slug: 'avalanche-vs-snowball-which-saves-more',
    title: 'Avalanche vs. Snowball: which repayment method actually saves more?',
    summary: 'A plain-English breakdown of how both strategies work, when each makes sense, and how much interest they save on typical education loans.',
    category: 'Articles',
    authorName: 'ClearPath Editorial',
    publishedAt: '2026-12-10',
    body: `When you have more than one student loan, deciding where to put an extra monthly payment can feel like guesswork. Two well-known methods take different approaches.

## The Avalanche method
With Avalanche, you pay the minimum on every loan and send every extra rupee or dollar to the loan with the highest interest rate first. Mathematically, this always minimizes the total interest you pay and usually gets you debt-free fastest.

## The Snowball method
With Snowball, you target the loan with the smallest remaining balance first. Clearing a whole loan early frees up its minimum payment and gives you a quick psychological win.

## Which one should you pick?
- Pick Avalanche if your highest-rate loan is significantly costlier than the rest and you want maximum savings.
- Pick Snowball if seeing a loan hit zero quickly will help you stay consistent.
- Use the ClearPath Repayment Planner to test both side by side with your own numbers before deciding.`,
  },
  {
    slug: 'education-loan-rate-trends-2026',
    title: '2026 education loan rate trends: what borrowers should watch',
    summary: 'Floating rates, moratorium interest accrual, and why checking your effective APR matters more than the headline rate.',
    category: 'Industry updates',
    authorName: 'ClearPath Research',
    publishedAt: '2026-12-04',
    body: `Interest rates on both domestic and international education loans shifted several times over the past year, leaving many graduates unsure whether their monthly payment is actually reducing principal.

## Watch how interest accrues during study
On many education loans, simple interest accrues while you are still in school and capitalizes—meaning it is added to your principal—when repayment begins. Paying even a small amount during the grace period can noticeably shrink your starting balance.

## Compare effective cost, not just the rate
- Check whether your loan has a fixed or floating rate and how often it resets.
- Factor in processing fees and forex spreads if your loan is in a foreign currency.
- If you have US federal loans, weigh any rate drop against the federal protections you would permanently give up by refinancing.`,
  },
  {
    slug: 'five-numbers-to-find-before-planning',
    title: '5 numbers to pull from your loan statement before you build a payoff plan',
    summary: 'You do not need spreadsheets or bank logins—just these five figures from your servicer statement.',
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
    title: 'ClearPath launches public community reviews and India pilot pricing',
    summary: 'Borrowers can now share verified feedback on our Reviews page, and students in India can access Pro tools with simple one-time passes.',
    category: 'Company news',
    authorName: 'ClearPath Team',
    publishedAt: '2026-12-18',
    body: `We built ClearPath to give students and graduates honest numbers without ads, credit checks, or upsells. This month we are rolling out two updates shaped by early user feedback.

## Public Reviews
You can now read experiences from other ClearPath users—and submit your own—on our Reviews page. Every submission is checked with your consent before it goes live.

## Simple one-time Pro passes
ClearPath remains free to start with no card required. For borrowers who want saved plan comparisons, PDF reports, and deadline reminders, our Pro passes are one-time purchases with zero auto-renewal.`,
  },
];
