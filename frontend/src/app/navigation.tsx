'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Menu, X, ShieldCheck, LogOut, LayoutGrid, Layers, ChartColumn, RefreshCw, Settings, Landmark, BookmarkCheck, GraduationCap, CalendarClock } from 'lucide-react';
import { fetchCurrentUser, getApiErrorMessage, logout, type SessionUser } from '@/lib/api';
import { Logo } from '@/components/logo';

// Routes behind the route guard get the sidebar shell; everything else gets the public header.
const APP_ROUTES = ['/overview', '/loans', '/repayment', '/refinancing', '/federal', '/plans', '/planner', '/settings', '/admin'];

type AppLink = { href: string; label: string; icon: typeof LayoutGrid };
// The four things a borrower comes back for; everything else sits under "More tools".
const APP_LINKS: AppLink[] = [
  { href: '/overview', label: 'Home', icon: LayoutGrid },
  { href: '/loans', label: 'My loans', icon: Layers },
  { href: '/repayment', label: 'My plan', icon: ChartColumn },
  { href: '/learn', label: 'Learn', icon: GraduationCap },
];
const MORE_LINKS: AppLink[] = [
  { href: '/federal', label: 'Federal plans', icon: Landmark },
  { href: '/refinancing', label: 'Refinance check', icon: RefreshCw },
  { href: '/planner', label: 'Before you graduate', icon: CalendarClock },
  { href: '/plans', label: 'Saved and reminders', icon: BookmarkCheck },
];

// Account-level pages sit apart from the everyday tasks, next to who is signed in.
const SETTINGS_LINK = { href: '/settings', label: 'Settings', icon: Settings };
const ADMIN_LINK = { href: '/admin', label: 'Admin', icon: ShieldCheck };

const PUBLIC_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/product', label: 'Product' },
  { href: '/learn', label: 'Learn' },
  { href: '/calculator', label: 'Calculator' },
  { href: '/contact', label: 'Contact' },
];

export default function Navigation() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  // Remembering the path the menu was opened on closes it on every navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const open = openOn === pathname;
  const isApp = APP_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const signOut = async () => {
    try {
      await logout();
      setUser(null);
      setOpenOn(null);
      router.push('/');
    } catch (logoutError: unknown) {
      console.error(getApiErrorMessage(logoutError));
    }
  };

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  // Other staff roles manage website content only.
  const staffLink = isAdmin ? ADMIN_LINK : user && user.role !== 'USER' ? { ...ADMIN_LINK, href: '/admin/cms', label: 'Content' } : null;
  const accountLinks = staffLink ? [SETTINGS_LINK, staffLink] : [SETTINGS_LINK];

  const menuButton = (
    <button
      type="button"
      onClick={() => setOpenOn(open ? null : pathname)}
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-white/10"
      aria-expanded={open}
      aria-label="Toggle navigation menu"
    >
      {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </button>
  );

  const linkList = (links: ReadonlyArray<{ href: string; label: string; icon: typeof LayoutGrid }>) => (
    <ul className="space-y-0.5">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={() => setOpenOn(null)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm lg:min-h-10 ${
                active ? 'bg-[#d8f2a7] font-semibold text-[#0b0f1a]' : 'font-medium text-[#c9d8d1] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const mainLinks = (
    <>
      {linkList(APP_LINKS)}
      {/* Stays open while you are on one of these pages. */}
      <details key={pathname} open={MORE_LINKS.some((link) => pathname.startsWith(link.href))} className="group mt-4">
        <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium text-[#c9d8d1] hover:bg-white/10">More tools <span aria-hidden="true" className="ml-auto transition-transform group-open:rotate-90">&rsaquo;</span></summary>
        {linkList(MORE_LINKS)}
      </details>
    </>
  );

  const account = (
    <div className="space-y-3">
      {linkList(accountLinks)}
      <div className="flex items-center gap-2.5 border-t border-white/15 pl-1 pt-3">
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-[#d8f2a7]">
          {user?.email.charAt(0).toUpperCase()}
        </span>
        <p className="min-w-0 flex-1 leading-tight">
          <span className="block text-xs text-[#9fb5ab]">Signed in as</span>
          <span className="block truncate text-sm font-medium text-white" title={user?.email}>
            {user?.email.split('@')[0]}
          </span>
        </p>
        <button type="button" onClick={signOut} aria-label="Log out" title="Log out" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#c9d8d1] hover:bg-white/10 hover:text-white">
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  if (isApp) {
    return (
      <>
        <aside className="cp-sidebar fixed inset-y-0 left-0 z-40 hidden w-60 flex-col gap-6 overflow-y-auto bg-[#0f3d32] px-3 py-5 lg:flex">
          <Link href="/" aria-label="ClearPath home" className="px-3 text-white">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex-1">
            {mainLinks}
          </nav>
          {account}
        </aside>
        <header className="sticky top-0 z-40 bg-[#0f3d32] lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/" aria-label="ClearPath home" className="text-white">
              <Logo />
            </Link>
            {menuButton}
          </div>
          {open && (
            <div className="space-y-6 border-t border-white/15 px-3 pb-4 pt-3">
              <nav aria-label="Mobile">{mainLinks}</nav>
              {account}
            </div>
          )}
        </header>
      </>
    );
  }

  const signedIn = (
    <Link href="/overview" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#d8f2a7] px-4 text-sm font-semibold text-[#0b0f1a] hover:bg-[#e8f9c8]">
      Open ClearPath
    </Link>
  );
  const signedOut = (
    <>
      <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">
        Sign in
      </Link>
      <Link href="/register" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#d8f2a7] px-4 text-sm font-semibold text-[#0b0f1a] hover:bg-[#e8f9c8]">
        Get started
      </Link>
    </>
  );
  const publicLinks = PUBLIC_LINKS.map((link) => (
    <Link key={link.href} href={link.href} onClick={() => setOpenOn(null)} aria-current={(link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)) ? 'page' : undefined} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-[#d5ded9] underline-offset-8 hover:text-white aria-[current=page]:text-[#d8f2a7] aria-[current=page]:underline aria-[current=page]:decoration-2">
      {link.label}
    </Link>
  ));
  const auth = loading ? <span className="h-11 w-24" aria-hidden="true" /> : user ? signedIn : signedOut;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0f3d32]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-white">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center lg:flex">
          {publicLinks}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">{auth}</div>
        <div className="lg:hidden">{menuButton}</div>
      </div>
      {open && (
        <div className="flex flex-col border-t border-white/10 px-4 pb-4 pt-2 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {publicLinks}
          </nav>
          <div className="mt-2 flex flex-col gap-2">{auth}</div>
        </div>
      )}
    </header>
  );
}
