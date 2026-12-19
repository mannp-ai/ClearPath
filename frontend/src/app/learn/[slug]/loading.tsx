import { SitePage } from '@/components/site';

// Shown the moment a lesson is clicked, while the server builds the page.
export default function Loading() {
  return (
    <SitePage title="Loading lesson">
      <div role="status" className="cp-card animate-pulse space-y-3 p-6">
        <span className="sr-only">Loading</span>
        {['w-1/3', 'w-full', 'w-full', 'w-2/3'].map((w, i) => <div key={i} className={`h-4 rounded bg-[#eef0ec] ${w}`} />)}
      </div>
    </SitePage>
  );
}
