import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';

// Visible trail plus matching structured data. The last entry is the current page.
export function Breadcrumbs({ trail }: { trail: [string, string][] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[#55606e]">
        <ol className="flex flex-wrap items-center gap-x-2">
          {trail.map(([name, href], i) => (
            <li key={href} className="flex items-center gap-x-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {i < trail.length - 1 ? <Link href={href} className="inline-flex min-h-6 items-center underline underline-offset-4">{name}</Link> : <span aria-current="page">{name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://www.clearpath.cv${href}` })) }} />
    </>
  );
}
