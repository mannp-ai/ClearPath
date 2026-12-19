// A row that slides by itself. It stops on hover, keyboard focus or the pause button, and sits still
// (wrapped) for people who ask for reduced motion.
import { Pause, Play } from 'lucide-react';
import type { ReactNode } from 'react';

export function Slider({ label, items }: { label: string; items: { key: string; content: ReactNode }[] }) {
  return (
    <div className="cp-slider mt-6">
      <div className="cp-slider-window">
        <ul aria-label={label} className="cp-slider-track">
          {items.map((i) => <li key={i.key} className="cp-slider-item">{i.content}</li>)}
          {/* The second copy makes the loop seamless; it is hidden from screen readers and the keyboard. */}
          {items.map((i) => <li key={`copy-${i.key}`} className="cp-slider-item cp-slider-copy" aria-hidden="true" inert>{i.content}</li>)}
        </ul>
      </div>
      {/* Moving content needs a way to stop it (WCAG 2.2.2): a checkbox drawn as a small round button. */}
      <div className="mx-auto mt-4 flex w-full max-w-6xl justify-end px-4 motion-reduce:hidden sm:px-6">
        <label className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#d5ded9] bg-white text-[#0f3d32] hover:bg-[#eef8dc] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#0f3d32]">
          <input type="checkbox" className="cp-slider-pause peer sr-only" aria-label="Pause sliding" />
          <Pause className="h-4 w-4 peer-checked:hidden" aria-hidden="true" />
          <Play className="hidden h-4 w-4 peer-checked:block" aria-hidden="true" />
        </label>
      </div>
    </div>
  );
}
