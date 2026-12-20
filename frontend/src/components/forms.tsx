'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { api, getApiErrorMessage } from '@/lib/api';
import { track } from '@/lib/track';

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

const Field = ({ label, required = true, children }: { label: string; required?: boolean; children: ReactNode }) => (
  <label className="block text-sm font-semibold text-[#0b0f1a]">
    {label}
    {required && <span aria-hidden="true" className="ml-0.5 text-[#dc2626]">*</span>}
    <span className="mt-1.5 block font-normal">{children}</span>
  </label>
);

function PublicForm({ send, done, submit, children }: { send: (form: FormData) => Promise<unknown>; done: string; submit: string; children: ReactNode }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState('busy'); setError('');
    try { await send(form); setState('done'); } catch (e) { setError(getApiErrorMessage(e)); setState('idle'); }
  };
  if (state === 'done') return <p role="status" className="cp-card border-[#a7f3d0] bg-[#ecfdf5] p-6 font-medium text-[#0f6b53] shadow-sm">{done}</p>;
  return (
    <form onSubmit={onSubmit} className="cp-card space-y-5 border-[#d5ded9] border-t-4 border-t-[#0f3d32] bg-white p-6 shadow-md sm:p-8">
      <p className="text-xs font-medium text-[#55606e]"><span aria-hidden="true" className="text-[#dc2626]">*</span> Required fields</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name"><input name="name" className="cp-input w-full" autoComplete="name" required minLength={2} maxLength={100} /></Field>
        <Field label="Email"><input name="email" type="email" className="cp-input w-full" autoComplete="email" required maxLength={200} /></Field>
      </div>
      {children}
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />
      {error && <p role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-3 text-sm text-[#b91c1c]">{error}</p>}
      <p className="rounded-lg bg-[#f3efe7] px-3.5 py-2.5 text-xs text-[#4a5361]">What you send is stored so our team can respond. See our <a className="font-medium underline" href="/privacy">privacy page</a>. Do not include Social Security or account numbers.</p>
      <button type="submit" className="cp-btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : submit}</button>
    </form>
  );
}

export function ContactForm() {
  return (
    <PublicForm submit="Send message" done="Thank you. Your message has been received." send={async (form) => { await api.post('/api/v1/cms/public/contact', Object.fromEntries(form)); track('generate_lead'); }}>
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
      <Field label="Anything you want us to know (optional)" required={false}><textarea name="message" className="cp-input min-h-32 w-full" maxLength={3000} /></Field>
      <Field label="Resume (PDF, up to 2 MB)"><input name="resume" type="file" accept="application/pdf" required /></Field>
    </PublicForm>
  );
}

export function ReviewForm() {
  const send = (form: FormData) => {
    const data = Object.fromEntries(form);
    return api.post('/api/v1/cms/public/review', { ...data, rating: Number(data.rating), consent: form.get('consent') === 'on' });
  };
  return (
    <PublicForm submit="Submit review" done="Thank you. Your review has been received and will appear after a quick check." send={send}>
      <Field label="Rating">
        <select name="rating" defaultValue="5" className="cp-input w-full" required>
          <option value="5">5 stars — Very helpful</option>
          <option value="4">4 stars — Helpful</option>
          <option value="3">3 stars — Okay</option>
          <option value="2">2 stars — Needs work</option>
          <option value="1">1 star — Not helpful</option>
        </select>
      </Field>
      <Field label="Headline"><input name="title" className="cp-input w-full" placeholder="A short summary of your experience" required minLength={2} maxLength={200} /></Field>
      <Field label="Your review"><textarea name="message" className="cp-input min-h-36 w-full" required minLength={10} maxLength={3000} /></Field>
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0" />
        <span>I give ClearPath permission to publish my review and name.<span aria-hidden="true" className="ml-0.5 text-[#dc2626]">*</span></span>
      </label>
    </PublicForm>
  );
}
