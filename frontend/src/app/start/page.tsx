import type { Metadata } from 'next';
import { Journey } from './journey';

export const metadata: Metadata = {
  title: 'When will your last education loan EMI be? | ClearPath',
  description: 'Pick a rough loan amount and when your course ends to see your likely last EMI month. No account needed.',
};

export default function StartPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:py-12">
      <Journey />
    </main>
  );
}
