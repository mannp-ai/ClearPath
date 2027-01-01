'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const LINKS = [['/admin', 'Home'], ['/admin/users', 'Users'], ['/admin/cms', 'Content'], ['/admin/reports', 'Analytics']] as const;

export function AdminNav() {
  const path = usePathname();
  useEffect(() => { try { localStorage.setItem('cp-staff', '1'); } catch {} }, []);
  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-2">
      {LINKS.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined} className={path === href ? 'cp-btn-primary' : 'cp-btn-secondary'}>{label}</Link>)}
    </nav>
  );
}
