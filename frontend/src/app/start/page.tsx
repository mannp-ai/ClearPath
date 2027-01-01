import type { Metadata } from 'next';
import { Journey } from './journey';

export const metadata: Metadata = {
  title: 'Education loan EMI and how to pay less | ClearPath',
  description: 'Tap your loan range, lender and course end to see your likely EMI, last EMI month and three ways to pay less. No account needed.',
};

export default function StartPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:py-12">
      <Journey />
    </main>
  );
}
