'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { api, getApiErrorMessage } from '@/lib/api';

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block text-sm font-medium">{label}<span className="mt-1 block">{children}</span></label>;

function PublicForm({ send, done, submit, children }: { send: (form: FormData) => Promise<unknown>; done: string; submit: string; children: ReactNode }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState('busy'); setError('');
    try { await send(form); setState('done'); } catch (e) { setError(getApiErrorMessage(e)); setState('idle'); }
  };
  if (state === 'done') return <p role="status" className="cp-card p-6">{done}</p>;
  return (
    <form onSubmit={onSubmit} className="cp-card space-y-4 p-6">
      <Field label="Your name"><input name="name" className="cp-input w-full" autoComplete="name" required minLength={2} maxLength={100} /></Field>
      <Field label="Email"><input name="email" type="email" className="cp-input w-full" autoComplete="email" required maxLength={200} /></Field>
      {children}
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />
      {error && <p role="alert" className="text-sm text-[#b91c1c]">{error}</p>}
      <p className="text-xs text-[#55606e]">What you send is stored so our team can respond. See our <a className="underline" href="/privacy">privacy page</a>. Do not include Social Security or account numbers.</p>
      <button type="submit" className="cp-btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : submit}</button>
    </form>
  );
}

export function ContactForm() {
  return (
    <PublicForm submit="Send message" done="Thank you. Your message has been received." send={(form) => api.post('/api/v1/cms/public/contact', Object.fromEntries(form))}>
      <Field label="Subject"><input name="subject" className="cp-input w-full" required minLength={2} maxLength={150} /></Field>
      <Field label="Message"><textarea name="message" className="cp-input min-h-40 w-full" required minLength={10} maxLength={3000} /></Field>
    </PublicForm>
  );
}

export function ApplyForm({ jobSlug }: { jobSlug: string }) {
  const send = async (form: FormData) => {
    const file = form.get('resume') as File;
    if (file.size > 2_000_000) throw new Error('Your resume must be 2 MB or less.');
    form.delete('resume');
    return api.post('/api/v1/cms/uploads/application', { ...Object.fromEntries(form), jobSlug, resume: { filename: file.name, data: await readFile(file) } });
  };
  return (
    <PublicForm submit="Send application" done="Thank you. Your application has been received." send={send}>
      <Field label="Anything you want us to know (optional)"><textarea name="message" className="cp-input min-h-32 w-full" maxLength={3000} /></Field>
      <Field label="Resume (PDF, up to 2 MB)"><input name="resume" type="file" accept="application/pdf" required /></Field>
    </PublicForm>
  );
}
