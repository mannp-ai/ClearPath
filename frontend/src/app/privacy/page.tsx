import { CmsPage, Notice } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

export const generateMetadata = () => contentMetadata('page', 'privacy', 'Privacy Policy', 'ClearPath Privacy Policy');

export default async function PrivacyPage() {
  return <CmsPage page={await getContent('page', 'privacy')} title="Privacy Policy" fallback={<Notice>This document is being prepared and is awaiting legal review. It has not been published yet.</Notice>} />;
}
