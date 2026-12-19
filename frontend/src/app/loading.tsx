// Shown immediately on route transitions while the next page loads or streams.
export default function Loading() {
  return (
    <div role="status" className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <div className="cp-card w-full max-w-sm p-8 text-center text-sm text-[#55606e]">
        <div className="mb-3 inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0f3d32] border-t-transparent" aria-hidden="true" />
        <p>Loading&hellip;</p>
      </div>
    </div>
  );
}
