// A row that slides by itself. It stops on hover, keyboard focus or the pause box, and sits still
// (wrapped) for people who ask for reduced motion.
import type { ReactNode } from 'react';

export function Slider({ label, items }: { label: string; items: { key: string; content: ReactNode }[] }) {
  return (
    <div className="cp-slider">
      <label className="mx-auto mb-3 flex w-full max-w-6xl items-center justify-end gap-2 px-4 text-sm text-[#4a5361] motion-reduce:hidden sm:px-6">
        <input type="checkbox" className="cp-slider-pause h-6 w-6 accent-[#0f3d32]" /> Pause
      </label>
      <div className="cp-slider-window">
        <ul aria-label={label} className="cp-slider-track">
          {items.map((i) => <li key={i.key} className="cp-slider-item">{i.content}</li>)}
          {/* The second copy makes the loop seamless; it is hidden from screen readers and the keyboard. */}
          {items.map((i) => <li key={`copy-${i.key}`} className="cp-slider-item cp-slider-copy" aria-hidden="true" inert>{i.content}</li>)}
        </ul>
      </div>
    </div>
  );
}
