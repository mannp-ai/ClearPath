'use client';

import { useState } from 'react';
import type { Question } from '@/lib/learnQuestions';

export function LessonCheck({ question }: { question: Question }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <section aria-labelledby="check" className="rounded-2xl bg-[#0f3d32] p-6 text-white">
      <h2 id="check" className="text-sm font-semibold text-[#d8f2a7]">Quick check</h2>
      <p className="font-head mt-2 text-xl font-semibold">{question.q}</p>
      <div className="mt-4 grid gap-2">
        {question.options.map((option, i) => (
          <button key={option} type="button" aria-pressed={picked === i} onClick={() => setPicked(i)}
            className={`min-h-11 rounded-lg border px-4 py-2 text-left font-medium ${picked === i ? (i === question.answer ? 'border-[#d8f2a7] bg-[#d8f2a7] text-[#0a2e25]' : 'border-white bg-white text-[#0a2e25]') : 'border-white/40 hover:bg-white/10'}`}>
            {option}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm">{picked === null ? '' : picked === question.answer ? `Correct. ${question.why}` : `Not quite. Try another answer.`}</p>
    </section>
  );
}
