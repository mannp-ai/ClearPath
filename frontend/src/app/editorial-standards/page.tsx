import type { Metadata } from 'next';
import { RichText, SitePage } from '@/components/site';

export const metadata: Metadata = {
  title: 'How we write and check our content | ClearPath',
  description: 'Who writes ClearPath articles and lessons, which sources we use, how figures are calculated and how to report a mistake.',
};

// Describes only what is actually done. Add reviewers or qualifications here when they exist.
const TEXT = `## Who writes this
ClearPath articles and lessons are written by the ClearPath team. We are not chartered accountants, registered investment advisers or lawyers, and our content has not been certified by one.

## Sources
For rules, rates and schemes we look first at official sources such as the [Reserve Bank of India](https://www.rbi.org.in/), government scheme portals and lender documents, and for US loans [StudentAid.gov](https://studentaid.gov/). Where we rely on a news or industry report, we name it.

## Figures and examples
Examples use stated loan amounts, rates and terms. They are illustrations, not quotes. Your lender may calculate interest differently.

## Dates and updates
Loan rules, rates and tax provisions change. Check the date on the page, and confirm anything important with your lender or the official source before acting.

## Education, not advice
Our content explains how loans work. It is not personal financial, tax or legal advice.

## Report a mistake
Email feedback@clearpath.cv or use [Contact Us](/contact). Tell us the page and what looks wrong.`;

export default function EditorialStandardsPage() {
  return (
    <SitePage title="How we write and check our content">
      <RichText source={TEXT} />
    </SitePage>
  );
}
