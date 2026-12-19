import { JsonLd } from '@/components/json-ld';
import type { Metadata } from 'next';
import { LOAD_FAILED, Notice, RichText, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';
import { MORE_QUESTIONS, QUESTIONS } from '@/lib/faq';

export const metadata: Metadata = { title: 'FAQs | ClearPath', description: 'Questions about ClearPath, student loans and repayment planning.' };

export default async function FaqsPage() {
  const items = await listContent('faq');
  const faqs = items?.length ? items.map((f) => ({ q: f.title, a: f.body, category: f.category })) : [
    ...QUESTIONS.map(([q, a]) => ({ q, a, category: 'About ClearPath' })),
    ...MORE_QUESTIONS.flatMap(([category, list]) => list.map(([q, a]) => ({ q, a, category }))),
  ];
  const groups = [...new Set(faqs.map((f) => f.category))];
  return (
    <SitePage title="Frequently asked questions">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      {items === null && <Notice>{LOAD_FAILED}</Notice>}
      {groups.map((group) => (
        <section key={group} className="mb-8">
          {group && <h2 className="font-head mb-3 text-2xl font-semibold">{group}</h2>}
          <div className="cp-card divide-y divide-[#eef0ec]">
            {faqs.filter((f) => f.category === group).map((f) => (
              <details key={f.q} className="p-5"><summary className="min-h-6 cursor-pointer font-semibold">{f.q}</summary><div className="mt-3"><RichText source={f.a} /></div></details>
            ))}
          </div>
        </section>
      ))}
    </SitePage>
  );
}
