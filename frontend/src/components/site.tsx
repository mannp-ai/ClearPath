import type { ReactNode } from 'react';
import { parseBlocks, splitLinks } from '@/lib/richtext';
import { mediaUrl, type Content } from '@/lib/cms';

const Inline = ({ text }: { text: string }) => splitLinks(text).map((part, i) =>
  typeof part === 'string' ? part : <a key={i} href={part.href} className="font-semibold text-[#0f3d32] underline underline-offset-4" {...(part.href.startsWith('https') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{part.label}</a>);

export function RichText({ source }: { source: string }) {
  return (
    <div className="space-y-4 text-[1.0625rem] leading-relaxed text-[#2b3140]">
      {parseBlocks(source).map((block, i) =>
        block.kind === 'h' ? <h2 key={i} className="font-head pt-4 text-2xl font-semibold text-[#0b0f1a]">{block.text}</h2>
        : block.kind === 'ul' ? <ul key={i} className="list-disc space-y-1 pl-6">{block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ul>
        : block.kind === 'video' ? <iframe key={i} src={`https://www.youtube-nocookie.com/embed/${block.id}`} title="Video" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy" className="aspect-video w-full rounded-xl" />
        : <p key={i}><Inline text={block.text} /></p>)}
    </div>
  );
}

export function SitePage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <main className="w-full flex-1">
      {/* One header band on every inner page, on the same edges as the content below it. */}
      <header className="cp-lines bg-[#0f3d32] text-white">
        <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
          <h1 className="font-head text-4xl font-semibold tracking-tight sm:text-6xl">{title}</h1>
          {intro && <p className="mt-5 max-w-2xl text-lg text-[#d5ded9] sm:text-xl">{intro}</p>}
        </div>
      </header>
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">{children}</div>
    </main>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="cp-card border-dashed p-6 text-[#4a5361]">{children}</p>;
}

export const LOAD_FAILED = 'This content could not be loaded just now. Please refresh in a minute.';

export function Picture({ item, className }: { item: Pick<Content, 'image' | 'title'>; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- files are served by our API, already size-limited on upload
  return item.image ? <img src={mediaUrl(item.image)} alt="" className={className} /> : null;
}

// A page an editor writes. `fallback` is what shows until it has been published.
export function CmsPage({ page, title, intro, fallback, children }: { page: Content | null | undefined; title: string; intro?: string; fallback?: ReactNode; children?: ReactNode }) {
  return (
    <SitePage title={page?.title || title} intro={page?.summary || intro}>
      {page ? (<><Picture item={page} className="mb-8 w-full rounded-xl" /><RichText source={page.body} /></>) : page === null ? <Notice>{LOAD_FAILED}</Notice> : fallback}
      {children}
    </SitePage>
  );
}
