import { CmsPage, Notice } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

export const generateMetadata = () => contentMetadata('page', 'terms', 'Terms of Use', 'ClearPath Terms of Use');

export default async function TermsPage() {
  return <CmsPage page={await getContent('page', 'terms')} title="Terms of Use" fallback={<Notice>This document is being prepared and is awaiting legal review. It has not been published yet.</Notice>} />;
}
