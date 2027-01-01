'use client';
/* eslint-disable @next/next/no-img-element -- files are served by our own API, size-limited on upload */

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, getApiErrorMessage } from '@/lib/api';
import { mediaUrl, type Content, type ContentType } from '@/lib/cms';
import { RichText } from '@/components/site';
import { AdminNav } from '@/components/admin-nav';
import { STAGES, TOOL_NAMES, TOPICS } from '@/lib/learn';

const V = '/api/v1/cms';
type Summary = { role: string; can: { types: ContentType[]; media: boolean; enquiries: boolean; applications: boolean; activity: boolean }; content: { type: ContentType; status: string; count: number }[]; newEnquiries: number | null; newApplications: number | null };
type MediaItem = { _id: string; key: string; filename: string; mime: string; size: number };
type Row = { _id: string; name?: string; email?: string; subject?: string; message?: string; jobTitle?: string; status?: string; action?: string; target?: string; actorId?: { email?: string }; createdAt: string };

const LABELS: Record<ContentType, string> = { page: 'Pages', post: 'Articles', job: 'Jobs', partner: 'Partners', testimonial: 'Testimonials', faq: 'FAQs', lesson: 'Lessons', team: 'Team' };
// Which optional fields each kind of content uses.
const FIELDS: Record<ContentType, string[]> = {
  page: ['summary', 'body', 'image', 'seo'], post: ['summary', 'body', 'category', 'image', 'seo'], job: ['summary', 'body', 'location', 'employmentType', 'seo'],
  partner: ['summary', 'url', 'image', 'order', 'verified'], testimonial: ['body', 'authorName', 'rating', 'order', 'consent'], faq: ['body', 'category', 'order'], team: ['summary', 'image', 'order'],
  lesson: ['summary', 'body', 'category', 'image', 'order', 'lesson', 'verified', 'seo'],
};
const PAGE_SLUGS = 'Page addresses the website uses: home, about, product, pricing (headline and intro only), contact, refunds, privacy, terms. A YouTube link on its own line shows as a video.';
const EMPTY = { title: '', slug: '', summary: '', body: '', category: '', image: '', url: '', location: '', employmentType: '', authorName: '', rating: 0, consent: false, verified: false, order: 0, seoTitle: '', seoDescription: '', stage: 0, minutes: 0, takeaways: '', related: '', tool: '', sources: '', reviewedAt: '' };
// One line on what each section is for, shown when it is opened.
const HELP: Record<ContentType, string> = {
  lesson: 'Open a lesson, read it, check its sources, set the date, tick the fact check, then Publish.',
  post: 'Blog articles. Write, Preview, then Publish. Two useful posts a month is plenty.',
  page: PAGE_SLUGS,
  team: 'The summary is the person’s role. Once one person is published, only published people show on About, so add everyone.',
  testimonial: 'Reviews sent by people arrive here as drafts. Publish only real ones, with permission.',
  faq: 'Questions students ask. Lower order numbers show first.',
  job: 'Open roles. A published role accepts applications.',
  partner: 'Publish a partner only after the partnership is confirmed.',
};
type Draft = typeof EMPTY & { _id?: string; status: 'draft' | 'published' };

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
const day = (s: string) => new Date(s).toLocaleDateString('en-US', { dateStyle: 'medium' });
const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

export default function CmsAdminPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tab, setTab] = useState(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('tab')) || 'dashboard');
  const [query, setQuery] = useState('');
  const [draftsOnly, setDraftsOnly] = useState(false);
  const [items, setItems] = useState<Content[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const type = (summary?.can.types as string[] | undefined)?.includes(tab) ? (tab as ContentType) : null;

  const load = useCallback(async () => {
    const s = (await api.get<Summary>(`${V}/admin/summary`)).data;
    setSummary(s);
    if ((s.can.types as string[]).includes(tab)) {
      setItems((await api.get(`${V}/admin/content?type=${tab}`)).data.items);
      if (s.can.media) setMedia((await api.get(`${V}/admin/media`)).data.items);
    } else if (tab === 'media') setMedia((await api.get(`${V}/admin/media`)).data.items);
    else if (tab !== 'dashboard') setRows((await api.get(`${V}/admin/${tab}`)).data.items);
  }, [tab]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    load().catch((e: unknown) => setError(getApiErrorMessage(e)));
  }, [load]);

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true); setError(''); setMessage('');
    try { await fn(); await load(); setMessage(done); return true; } catch (e) { setError(getApiErrorMessage(e)); return false; } finally { setBusy(false); }
  };

  const open = (next: string) => { setQuery(''); setDraftsOnly(false); setTab(next); setDraft(null); setRows([]); setItems([]); setError(''); setMessage(''); };
  const saveDraft = async (status: Draft['status']) => {
    if (!draft || !type) return;
    const { _id, ...rest } = draft;
    const body = { ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, rest[k as keyof typeof EMPTY] ?? EMPTY[k as keyof typeof EMPTY]])), type, status, slug: draft.slug || slugify(draft.title) };
    const ok = await run(() => (_id ? api.put(`${V}/admin/content/${_id}`, body) : api.post(`${V}/admin/content`, body)), status === 'published' ? 'Published. It is live on the website now.' : 'Saved as a draft. It is not public.');
    if (ok) setDraft(null);
  };

  const upload = async (event: FormEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    await run(async () => api.post(`${V}/uploads/media`, { filename: file.name, data: await readFile(file) }), 'File uploaded.');
    input.value = '';
  };

  const downloadResume = (row: Row) => run(async () => {
    const res = await api.get<Blob>(`${V}/admin/applications/${row._id}/resume`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url; a.download = `resume-${slugify(row.name ?? 'applicant')}.pdf`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'Resume downloaded.');

  if (!summary) return <main className="mx-auto w-full max-w-5xl px-4 py-10"><p role={error ? 'alert' : 'status'}>{error || 'Loading…'}</p></main>;

  const tabs: [string, string][] = [
    ['dashboard', 'Overview'], ...summary.can.types.map((t) => [t, LABELS[t]] as [string, string]),
    ...(summary.can.media ? [['media', 'Media']] as [string, string][] : []),
    ...(summary.can.enquiries ? [['enquiries', 'Enquiries']] as [string, string][] : []),
    ...(summary.can.applications ? [['applications', 'Applications']] as [string, string][] : []),
    ...(summary.can.activity ? [['activity', 'Activity']] as [string, string][] : []),
  ];
  const field = (key: keyof typeof EMPTY, label: string, extra?: { area?: boolean; hint?: string; max?: number }) => (
    <label className="block text-sm font-medium" key={key}>{label}
      {extra?.area
        ? <textarea className="cp-input mt-1 min-h-48 w-full" value={String(draft![key])} onChange={(e) => setDraft({ ...draft!, [key]: e.target.value })} />
        : <input className="cp-input mt-1 w-full" maxLength={extra?.max} value={String(draft![key])} onChange={(e) => setDraft({ ...draft!, [key]: e.target.value })} />}
      {extra?.hint && <span className="mt-1 block text-xs font-normal text-[#55606e]">{extra.hint}</span>}
    </label>
  );
  const listed = items.filter((i) => (!draftsOnly || i.status === 'draft') && i.title.toLowerCase().includes(query.trim().toLowerCase()));
  const missing = draft && type === 'lesson' ? [!/https:\/\//.test(draft.sources) && 'a source link', !draft.reviewedAt && 'the date you checked it', !draft.verified && 'the fact-check tick'].filter(Boolean) : [];
  const has = (f: string) => type !== null && FIELDS[type].includes(f);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-8">
      <h1 className="font-head text-3xl font-semibold">Website content</h1>
      <AdminNav />
      <nav aria-label="Content sections" className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (<button key={id} type="button" onClick={() => open(id)} aria-current={tab === id ? 'page' : undefined} className={tab === id ? 'cp-btn-primary' : 'cp-btn-secondary'}>{label}</button>))}
      </nav>
      {error && <p role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-3 text-sm text-[#b91c1c]">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] p-3 text-sm text-[#0f6b53]">{message}</p>}

      {tab === 'dashboard' && (
        <ul className="grid gap-3 sm:grid-cols-3">
          {summary.can.types.map((t) => {
            const count = (status: string) => summary.content.find((c) => c.type === t && c.status === status)?.count ?? 0;
            return <li key={t}><button type="button" onClick={() => open(t)} className="cp-card cp-lift h-full w-full p-4 text-left"><span className="font-head block font-semibold">{LABELS[t]}</span><span className="mt-1 block text-sm">{count('published')} published, {count('draft')} drafts</span><span className="mt-2 block text-xs text-[#55606e]">{count('draft') ? 'Open to review the drafts' : 'Open'}</span></button></li>;
          })}
          {summary.newEnquiries !== null && <li className="cp-card p-4"><h2 className="font-head font-semibold">Enquiries</h2><p className="mt-1 text-sm">{summary.newEnquiries} new</p></li>}
          {summary.newApplications !== null && <li className="cp-card p-4"><h2 className="font-head font-semibold">Applications</h2><p className="mt-1 text-sm">{summary.newApplications} new</p></li>}
        </ul>
      )}

      {type && !draft && (
        <section className="space-y-4" aria-label={LABELS[type]}>
          <button type="button" className="cp-btn-primary" onClick={() => { setDraft({ ...EMPTY, status: 'draft' }); setPreview(false); setMessage(''); }}>New</button>
          {type === 'lesson' && <button type="button" className="cp-btn-secondary ml-2" disabled={busy} onClick={() => run(() => api.post(`${V}/admin/learn/starter`), 'Starter lessons added as drafts. Check each one before publishing.')}>Load starter lessons</button>}
          <p className="rounded-lg bg-[#eef8dc] p-3 text-sm">{HELP[type]}</p>
          <div className="flex flex-wrap items-center gap-3">
            <input type="search" aria-label="Search by title" placeholder="Search by title" className="cp-input w-64" value={query} onChange={(e) => setQuery(e.target.value)} />
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-6 w-6" checked={draftsOnly} onChange={(e) => setDraftsOnly(e.target.checked)} />Drafts only</label>
          </div>
          {listed.length === 0 ? <p className="cp-card p-6 text-sm">{items.length ? 'Nothing matches.' : 'Nothing here yet.'}</p> : (
            <ul className="cp-card divide-y divide-[#eef0ec]">
              {listed.map((item) => (
                <li key={item._id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{item.title}</p><p className="text-xs text-[#55606e]">{item.status === 'published' ? 'Published' : 'Draft'}{type === 'lesson' && !item.verified && ' · needs fact check'} · {item.slug} · updated {day(item.updatedAt)}</p></div>
                  <button type="button" className="cp-btn-secondary" onClick={() => { setDraft({ ...EMPTY, ...item }); setPreview(false); setMessage(''); }} aria-label={`Edit ${item.title}`}>Edit</button>
                  <button type="button" className="cp-btn-secondary" disabled={busy} aria-label={`Delete ${item.title}`} onClick={() => window.confirm(`Delete “${item.title}”? This cannot be undone.`) && run(() => api.delete(`${V}/admin/content/${item._id}`), 'Deleted.')}>Delete</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {type && draft && (
        <form className="cp-card space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); saveDraft(draft.status); }}>
          {field('title', type === 'faq' ? 'Question' : type === 'testimonial' ? 'Short headline' : type === 'partner' ? 'Organisation name' : type === 'team' ? 'Full name' : 'Title', { max: 200 })}
          {field('slug', 'Web address', { hint: 'Lowercase words with hyphens. Left empty, it is made from the title.', max: 100 })}
          {has('authorName') && field('authorName', 'Person’s name', { max: 100 })}
          {has('rating') && (
            <label className="block text-sm font-medium">Rating
              <select className="cp-input mt-1 w-48" value={draft.rating} onChange={(e) => setDraft({ ...draft, rating: Number(e.target.value) })}>
                <option value={0}>No rating</option>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'star' : 'stars'}</option>)}
              </select>
            </label>
          )}
          {has('summary') && field('summary', 'Short summary', { max: 500 })}
          {has('body') && field('body', type === 'faq' ? 'Answer' : type === 'testimonial' ? 'Their words' : 'Text', { area: true, hint: 'Leave a blank line between paragraphs. “## ” starts a heading and “- ” a list item.' })}
          {has('category') && field('category', 'Category', { max: 60, hint: type === 'lesson' ? `Use one of: ${TOPICS.join(', ')}. A new name creates a new category.` : undefined })}
          {has('lesson') && (<>
            <label className="block text-sm font-medium">Roadmap stage<select className="cp-input mt-1 w-full" value={draft.stage} onChange={(e) => setDraft({ ...draft, stage: Number(e.target.value) })}><option value={0}>Not on the roadmap</option>{STAGES.map((s, i) => <option key={s.title} value={i + 1}>{i + 1}. {s.title}</option>)}</select></label>
            <label className="block text-sm font-medium">Reading minutes (0 works it out)<input type="number" min={0} max={120} className="cp-input mt-1 w-32" value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })} /></label>
            {field('takeaways', 'Key takeaways', { area: true, hint: 'One per line.' })}
            <label className="block text-sm font-medium">Interactive tool<select className="cp-input mt-1 w-full" value={draft.tool} onChange={(e) => setDraft({ ...draft, tool: e.target.value })}><option value="">None</option>{Object.entries(TOOL_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
            {field('related', 'Related lessons', { hint: 'Web addresses, separated by commas.', max: 500 })}
            {field('sources', 'Sources', { area: true, hint: 'One per line: Name | https://address' })}
            <label className="block text-sm font-medium">Facts last checked on<input type="date" className="cp-input mt-1 w-48" value={draft.reviewedAt} onChange={(e) => setDraft({ ...draft, reviewedAt: e.target.value })} /></label>
          </>)}
          {has('location') && field('location', 'Location', { max: 100 })}
          {has('employmentType') && field('employmentType', 'Employment type', { max: 60 })}
          {has('url') && field('url', 'Website (https://)', { max: 500 })}
          {has('order') && <label className="block text-sm font-medium">Order (lower shows first)<input type="number" min={0} max={9999} className="cp-input mt-1 w-32" value={draft.order} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })} /></label>}
          {has('image') && summary.can.media && (
            <label className="block text-sm font-medium">Image
              <select className="cp-input mt-1 w-full" value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })}>
                <option value="">None</option>
                {media.filter((m) => m.mime.startsWith('image/')).map((m) => <option key={m._id} value={m.key}>{m.filename}</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal text-[#55606e]">Upload new images in Media.</span>
            </label>
          )}
          {has('consent') && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-6 w-6" checked={draft.consent} onChange={(e) => setDraft({ ...draft, consent: e.target.checked })} />This person gave permission to publish their words and name.</label>}
          {has('verified') && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-6 w-6" checked={draft.verified} onChange={(e) => setDraft({ ...draft, verified: e.target.checked })} />{type === 'lesson' ? 'I checked every fact, number and date against the sources.' : 'I have confirmed this partnership is real and approved.'}</label>}
          {has('seo') && (<fieldset className="space-y-4"><legend className="font-head font-semibold">Search and sharing</legend>{field('seoTitle', 'Page title for search engines', { max: 70 })}{field('seoDescription', 'Description', { max: 170 })}</fieldset>)}
          {preview && (<section aria-label="Preview" className="rounded-xl border border-dashed border-[#d5ded9] p-5"><p className="mb-3 text-xs font-semibold uppercase text-[#55606e]">Preview, not public</p><h2 className="font-head mb-4 text-3xl font-semibold">{draft.title}</h2>{draft.summary && <p className="mb-4 text-lg text-[#4a5361]">{draft.summary}</p>}{draft.image && <img src={mediaUrl(draft.image)} alt="" className="mb-4 w-full rounded-xl" />}<RichText source={draft.body} /></section>)}
          {missing.length > 0 && <p role="status" className="rounded-lg bg-[#fff3d6] p-3 text-sm text-[#6b4300]">Before you can publish, add {missing.join(', ')}.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="cp-btn-primary" disabled={busy || !draft.title} onClick={() => saveDraft('published')}>{draft.status === 'published' ? 'Update live page' : 'Publish'}</button>
            <button type="button" className="cp-btn-secondary" disabled={busy || !draft.title} onClick={() => saveDraft('draft')}>{draft.status === 'published' ? 'Unpublish' : 'Save draft'}</button>
            <button type="button" className="cp-btn-secondary" aria-pressed={preview} onClick={() => setPreview(!preview)}>Preview</button>
            <button type="button" className="cp-btn-secondary" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}

      {tab === 'media' && (
        <section className="space-y-4" aria-label="Media">
          <label className="block text-sm font-medium">Upload a PNG, JPEG, WebP or PDF (up to 3 MB)<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="mt-1 block" disabled={busy} onChange={upload} /></label>
          <p className="text-xs text-[#55606e]">Anything uploaded here can be opened by anyone who has its link. Do not upload private documents.</p>
          <ul className="grid gap-3 sm:grid-cols-3">
            {media.map((m) => (
              <li key={m._id} className="cp-card space-y-2 p-3 text-sm">
                {m.mime.startsWith('image/') && <img src={mediaUrl(m.key)} alt={m.filename} className="h-28 w-full rounded object-cover" />}
                <p className="break-all font-medium">{m.filename}</p><p className="text-xs text-[#55606e]">{Math.ceil(m.size / 1024)} KB</p>
                <div className="flex gap-2"><a className="cp-btn-secondary" href={mediaUrl(m.key)} target="_blank" rel="noreferrer">Open</a><button type="button" className="cp-btn-secondary" aria-label={`Delete ${m.filename}`} onClick={() => window.confirm(`Delete ${m.filename}?`) && run(() => api.delete(`${V}/admin/media/${m._id}`), 'File deleted.')}>Delete</button></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(tab === 'enquiries' || tab === 'applications') && (rows.length === 0 ? <p className="cp-card p-6 text-sm">Nothing yet.</p> : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row._id} className="cp-card space-y-2 p-4 text-sm">
              <p className="font-semibold">{row.subject || row.jobTitle}</p>
              <p className="text-[#55606e]">{row.name} · <a className="underline" href={`mailto:${row.email}`}>{row.email}</a> · {day(row.createdAt)}</p>
              {row.message && <p className="whitespace-pre-wrap">{row.message}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs">Status <select className="cp-input ml-1" value={row.status} onChange={(e) => run(() => api.patch(`${V}/admin/${tab}/${row._id}`, { status: e.target.value }), 'Status updated.')}>
                  {(tab === 'enquiries' ? ['new', 'read', 'closed'] : ['new', 'reviewing', 'closed']).map((s) => <option key={s}>{s}</option>)}
                </select></label>
                {tab === 'applications' && <button type="button" className="cp-btn-secondary" onClick={() => downloadResume(row)}>Download resume</button>}
                <button type="button" className="cp-btn-secondary" onClick={() => window.confirm('Delete this permanently?') && run(() => api.delete(`${V}/admin/${tab}/${row._id}`), 'Deleted.')}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      ))}

      {tab === 'activity' && (
        <ul className="cp-card divide-y divide-[#eef0ec] text-sm">
          {rows.length === 0 && <li className="p-4">No activity yet.</li>}
          {rows.map((row) => <li key={row._id} className="p-3"><span className="font-medium">{row.action?.replace('cms.', '')}</span> · {row.target} · {row.actorId?.email ?? 'unknown'} · {new Date(row.createdAt).toLocaleString('en-US')}</li>)}
        </ul>
      )}
    </main>
  );
}
