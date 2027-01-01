import { CmsPage, RichText } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

const TITLE = 'Education loan rules and updates';
const INTRO = 'Interest subsidies, tax and prepayment rules for education loans in India, in short.';

export const generateMetadata = () => contentMetadata('page', 'loan-rules', TITLE, INTRO);

// An editor can replace this by publishing a page with the address "loan-rules". Change the checked date only after rereading the sources.
const RULES = `Last checked: 1 January 2027. Rules change, so confirm with your bank or the official source before you act. Each section says how firm our source is.

## Interest subsidy: full (PM-USP CSIS)
- For technical and professional courses at approved institutions, with yearly family income up to ₹4.5 lakh.
- The government pays 100% of the interest during the moratorium (your course plus one year), on up to ₹10 lakh of the loan.
- There is no limit on the number of students.

## Interest subsidy: 3% (PM Vidyalaxmi)
- For degree and diploma courses at listed institutions, with yearly family income up to ₹8 lakh.
- 3 percentage points of interest are covered during the moratorium, on up to ₹10 lakh of the loan.
- Limited to one lakh students a year. Management and NRI quota admissions do not qualify.
- You cannot combine it with another government scholarship, interest subsidy or fee reimbursement.
- The claim window for the 2025-26 financial year closed on 31 December 2026. Check the portal for the next one.

## PM Vidyalaxmi loans
- No collateral and no guarantor for students admitted on merit to a listed institution.
- The government guarantees 75% of loans up to ₹7.5 lakh.
- The interest rate is capped at the bank's external benchmark rate plus 0.5%.
- Repayment can run up to 15 years after the moratorium.

Source, official: [Press Information Bureau, 29 July 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc2026729937501.pdf). Apply and check claim dates on the [PM Vidyalaxmi portal](https://pmvidyalaxmi.co.in/AboutScheme.aspx).

## Tax on education loan interest
- The interest you pay can be deducted from taxable income. The principal cannot.
- The loan must be from a financial institution or an approved charitable institution.
- It is reported that section 80E is now section 129 of the Income-tax Act, 2025, that it runs for up to eight years, and that it is not available in the new tax regime.

How firm: the official PIB note above confirms a tax benefit on interest, under the old name section 80E. The other details come from [tax guides such as this one](https://bharattax.co/income-tax/act-2025/section/129). We could not open the official text, so check with a tax adviser before you count on it.

## Paying your loan off early
- RBI's 2025 Directions bar prepayment charges on floating-rate loans to individuals for non-business purposes, whether you repay part or all of it.
- They are reported to apply to loans sanctioned or renewed from 1 January 2026.
- Older loans and fixed-rate loans can still carry a charge. Read your loan agreement and Key Facts Statement.

How firm: [Akashvani News, the public broadcaster, 3 July 2025](https://www.newsonair.gov.in/rbi-bars-pre-payment-charges-on-transfer-of-floating-rate-loans-for-individual-borrowers/) reports the rule. The start date comes from legal commentary. We could not open the [RBI text](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12878) ourselves.

## Before you sign: the Key Facts Statement
- Your lender gives you a one-page summary with the yearly cost of the loan (APR), including fees, and the repayment schedule.
- A fee that is not in it cannot be charged later without your consent.

Source, official: [RBI circular of 15 April 2024](https://rbidocs.rbi.org.in/rdocs/notification/PDFs/CIRCULARKFS1504242AE2500BAF494C2A82442B0B642705C1.PDF). RBI has since withdrawn the circular and moved these rules into its [2025 Directions](https://rbidocs.rbi.org.in/rdocs/notification/PDFs/362MD26CA543937BA439A97E1BCFC08CF5808.PDF), which we have not read line by line.

## Work out your own figures
- [Education loan EMI calculator](/calculator)
- [Should you pay interest during the moratorium?](/blog/pay-interest-during-moratorium)
- [How to repay your education loan faster](/blog/how-to-repay-education-loan-faster)

## Found a mistake?
Email feedback@clearpath.cv or use [Contact Us](/contact).`;

export default async function LoanRulesPage() {
  // `?? undefined`: if the server is asleep, show the built-in rules instead of a load error.
  return <CmsPage page={(await getContent('page', 'loan-rules')) ?? undefined} title={TITLE} intro={INTRO} fallback={<RichText source={RULES} />} />;
}
