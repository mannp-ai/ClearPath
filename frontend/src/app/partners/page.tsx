import type { Metadata } from 'next';
import { LOAD_FAILED, Notice, Picture, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Partners | ClearPath', description: 'Organisations working with ClearPath.' };

export default async function PartnersPage() {
  const partners = await listContent('partner');
  return (
    <SitePage title="Partners" intro="Organisations we have a confirmed relationship with.">
      {partners === null ? <Notice>{LOAD_FAILED}</Notice> : partners.length === 0 ? <Notice>We have not announced any partnerships yet.</Notice> : (
        <ul className="grid gap-5 sm:grid-cols-2">
          {partners.map((p) => (
            <li key={p._id} className="cp-card p-5">
              <Picture item={p} className="mb-3 h-16 w-auto object-contain" />
              <h2 className="font-head text-xl font-semibold">{p.title}</h2>
              <p className="mt-2 text-sm">{p.summary}</p>
              {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-6 text-sm font-semibold underline">Visit {p.title}</a>}
            </li>
          ))}
        </ul>
      )}
    </SitePage>
  );
}
