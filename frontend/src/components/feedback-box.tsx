'use client';

import { useState, type FormEvent } from 'react';
import { usePathname } from 'next/navigation';
import { api, getApiErrorMessage } from '@/lib/api';

/** A short rating on every page, kept closed until someone opens it. */
export function FeedbackBox() {
  const pathname = usePathname();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState('busy'); setError('');
    try {
      await api.post('/api/v1/feedback', { rating: Number(form.get('rating')), message: form.get('message'), page: pathname });
      setState('done');
    } catch (e) { setError(getApiErrorMessage(e)); setState('idle'); }
  };

  return (
    <details className="mt-8">
      <summary className="inline-flex min-h-9 cursor-pointer items-center text-sm font-semibold text-[#d8f2a7]">Give feedback</summary>
      {state === 'done' ? (
        <p role="status" className="mt-2 text-sm text-white">Thank you. We read every message.</p>
      ) : (
        <form onSubmit={submit} className="mt-3 max-w-md space-y-3 rounded-xl bg-white p-4 text-sm text-[#0b0f1a]">
          <label className="block font-semibold">How useful was ClearPath today?
            <select name="rating" required defaultValue="" className="cp-input mt-1 w-full font-normal">
              <option value="" disabled>Choose a rating</option>
              <option value="5">5: Very useful</option>
              <option value="4">4: Useful</option>
              <option value="3">3: Okay</option>
              <option value="2">2: Not much</option>
              <option value="1">1: Not at all</option>
            </select>
          </label>
          <label className="block font-semibold">What should we improve? (optional)
            <textarea name="message" maxLength={1000} className="cp-input mt-1 min-h-24 w-full font-normal" />
          </label>
          <p className="text-xs text-[#55606e]">Do not include loan account or ID numbers.</p>
          {error && <p role="alert" className="text-[#b91c1c]">{error}</p>}
          <button type="submit" className="cp-btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send feedback'}</button>
        </form>
      )}
    </details>
  );
}
