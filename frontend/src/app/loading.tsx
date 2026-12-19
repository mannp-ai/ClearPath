import { LoaderCard } from '@/components/route-loader';

// Shown on route transitions while the next page loads or streams.
export default function Loading() {
  return (
    <div role="status" className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <LoaderCard />
    </div>
  );
}
