import Link from 'next/link';
import { Calculator, GraduationCap, ShieldCheck } from 'lucide-react';
import { StagePicker } from '@/components/engage';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent, listContent, mediaUrl } from '@/lib/cms';

const INTRO = 'ClearPath helps people repaying student loans see what their choices could cost before they make them.';
export const generateMetadata = () => contentMetadata('page', 'about', 'About', INTRO);

const PRINCIPLES = [
  [Calculator, 'Numbers before decisions', 'Compare payments, payoff dates and total interest side by side, from the figures you enter.'],
  [GraduationCap, 'Plain words', 'Lessons written for someone meeting these ideas for the first time.'],
  [ShieldCheck, 'Straight about limits', 'We are not a lender or a servicer. Estimates are estimates, and we say what they assume.'],
] as const;

const TEAM = [
  ['Patel Mann Nishantbhai', 'Senior Developer Engineer'],
  ['Vihol Divyarajsinh Vijenderasinh', 'Senior Developer Engineer'],
  ['Sumit R Vishwakarma', 'Marketing'],
  ['Radhika T', 'Human Resources'],
] as const;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default async function AboutPage() {
  // Shown until an editor publishes the About page.
  const story = (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3 text-lg text-[#2b3140]">
        <p>A student loan is often the first big money decision someone makes, usually before anyone has explained how it works.</p>
        <p>ClearPath is free to start for students and graduates. It shows what each choice could cost, so you can pick with your eyes open.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {PRINCIPLES.map(([Icon, title, text]) => (
          <li key={title} className="cp-card p-5">
            <span className="inline-flex rounded-lg bg-[#d8f2a7] p-2 text-[#0a2e25]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <h2 className="font-head mt-3 text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-[#4a5361]">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
  // People published in the admin panel replace the built-in list.
  const published = await listContent('team');
  const team = published?.length
    ? published.map((p) => ({ name: p.title, role: p.summary, image: p.image }))
    : TEAM.map(([name, role]) => ({ name: name as string, role: role as string, image: '' }));
  return (
    <CmsPage page={await getContent('page', 'about')} title="About ClearPath" intro={INTRO} fallback={story}>
      <section aria-labelledby="team" className="mt-12 rounded-2xl border border-[#e3ddd0] bg-[#f3efe7] p-6 sm:p-8">
        <h2 id="team" className="font-head text-2xl font-semibold text-[#0b0f1a]">Our team</h2>
        <p className="mt-1 text-sm text-[#4a5361]">The people building and supporting ClearPath.</p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {team.map(({ name, role, image }) => (
            <li key={name} className="cp-card flex items-center gap-4 border-[#d5ded9] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- files are served by our API, already size-limited on upload
                <img src={mediaUrl(image)} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0f3d32] font-head text-sm font-semibold text-[#d8f2a7]">
                  {initials(name)}
                </span>
              )}
              <div className="min-w-0">
                <h3 className="font-head text-base font-semibold text-[#0b0f1a]">{name}</h3>
                <span className="mt-1.5 inline-block rounded-full bg-[#d8f2a7] px-2.5 py-0.5 text-xs font-semibold text-[#0a2e25]">{role}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-10"><StagePicker /></div>
      <p className="mt-8 text-sm">Questions? <Link href="/contact" className="font-semibold underline">Contact Us</Link>.</p>
    </CmsPage>
  );
}
