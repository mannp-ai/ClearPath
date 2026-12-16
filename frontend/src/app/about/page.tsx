import { CmsPage, Notice } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

const INTRO = 'ClearPath helps people repaying student loans see what their choices could cost before they make them.';
export const generateMetadata = () => contentMetadata('page', 'about', 'About', INTRO);

export default async function AboutPage() {
  return <CmsPage page={await getContent('page', 'about')} title="About ClearPath" intro={INTRO} fallback={<Notice>Our company background and team details have not been published yet.</Notice>} />;
}
