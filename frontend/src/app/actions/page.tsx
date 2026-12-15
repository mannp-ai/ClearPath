'use client';

import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { actions, type ActionItem } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice, PageHeader, day } from '@/components/module-ui';

const PRIORITY: Record<ActionItem['priority'], string> = { high: 'bg-[#fde4e0] text-[#8a2a1b]', medium: 'bg-[#fff3d6] text-[#6b4300]', low: 'bg-[#eef0ec] text-[#2b3140]' };
const DUE_LABEL: Record<string, string> = { verified: 'Due', estimated: 'Estimated', user: 'Your date' };

export default function ActionsPage() {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');

  useEffect(() => {
    let active = true;
    actions.list().then((d) => active && setItems(d.actions)).catch((e: unknown) => active && setError(getApiErrorMessage(e))).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const guarded = async (fn: () => Promise<void>) => { setBusy(true); setError(''); setMessage(''); try { await fn(); } catch (e) { setError(getApiErrorMessage(e)); } finally { setBusy(false); } };

  const generate = () => guarded(async () => {
    const r = await actions.generate();
    setItems((await actions.list()).actions);
    setMessage(r.created ? `Added ${r.created} suggested ${r.created === 1 ? 'step' : 'steps'} from your loans and answers.` : 'No new suggestions right now. Add loans or fill in the program finder to get more.');
  });
  const add = (e: React.FormEvent) => { e.preventDefault(); if (!title.trim()) return; void guarded(async () => { await actions.create({ title: title.trim(), dueDate: due || undefined }); setTitle(''); setDue(''); setItems((await actions.list()).actions); }); };
  const toggle = (a: ActionItem) => guarded(async () => { await actions.update(a._id, { status: a.status === 'open' ? 'done' : 'open' }); setItems((await actions.list()).actions); });
  const remove = (a: ActionItem) => guarded(async () => { await actions.remove(a._id); setItems((await actions.list()).actions); });

  const open = items.filter((i) => i.status === 'open');
  const done = items.filter((i) => i.status === 'done');

  const row = (a: ActionItem) => (
    <li key={a._id} className="flex gap-3 py-4">
      <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={a.status === 'done'} onChange={() => toggle(a)} disabled={busy} aria-label={`${a.status === 'done' ? 'Reopen' : 'Mark done'}: ${a.title}`} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`text-sm font-semibold ${a.status === 'done' ? 'text-[#55606e] line-through' : ''}`}>{a.title}</p>
          {a.status === 'open' && <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY[a.priority]}`}>{a.priority} priority</span>}
        </div>
        {a.explanation && <p className="text-sm text-[#2b3140]">{a.explanation}</p>}
        {a.reason && <p className="text-xs text-[#55606e]">Why: {a.reason}</p>}
        {a.dueDate && a.dueSource && <p className="text-xs text-[#55606e]">{DUE_LABEL[a.dueSource]}: {day(a.dueDate)}{a.dueSource === 'estimated' ? ' (an estimate from the dates you entered, not an official deadline)' : ''}</p>}
        {a.sourceUrl && <p className="text-xs"><a className="underline" href={a.sourceUrl} target="_blank" rel="noopener noreferrer">Official reference</a></p>}
      </div>
      <button type="button" className="cp-btn-secondary self-start" onClick={() => remove(a)} disabled={busy} aria-label={`Delete ${a.title}`}>Delete</button>
    </li>
  );

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Your next steps">A short checklist built from your loans and your answers. Each step says why it is there, and you can add your own.</PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}
      {loading ? <Loading label="Loading your steps…" /> : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <button type="button" className="cp-btn-primary" onClick={generate} disabled={busy}>{busy ? 'Working…' : 'Suggest steps for me'}</button>
            <form onSubmit={add} className="flex min-w-[16rem] flex-1 flex-wrap items-end gap-3" aria-label="Add your own step">
              <div className="min-w-[10rem] flex-1"><Field id="act-title" label="Add your own step"><input id="act-title" className="cp-input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Call my servicer" /></Field></div>
              <Field id="act-due" label="Due (optional)"><input id="act-due" className="cp-input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
              <button type="submit" className="cp-btn-secondary" disabled={busy || !title.trim()}>Add</button>
            </form>
          </div>

          {items.length === 0 ? (
            <EmptyState id="actions-empty" title="No steps yet"><p>Select “Suggest steps for me” and ClearPath will look at your loans and any program answers you have given. It will not make up deadlines: a date appears only when it comes from a verified source or from you.</p></EmptyState>
          ) : (
            <>
              <section className="cp-card px-5" aria-labelledby="open-h"><h2 id="open-h" className="pt-5 font-head text-base font-semibold">To do ({open.length})</h2>{open.length ? <ul className="divide-y divide-[#eef0ec]">{open.map(row)}</ul> : <p className="py-4 text-sm text-[#55606e]">Everything on your list is done.</p>}</section>
              {done.length > 0 && <section className="cp-card px-5" aria-labelledby="done-h"><h2 id="done-h" className="pt-5 font-head text-base font-semibold">Done ({done.length})</h2><ul className="divide-y divide-[#eef0ec]">{done.map(row)}</ul></section>}
            </>
          )}
        </>
      )}
    </main>
  );
}
