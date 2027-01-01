import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Protected routes that strictly require authentication
const PROTECTED_PREFIXES = ['/overview', '/loans', '/repayment', '/refinancing', '/federal', '/plans', '/planner', '/settings', '/admin'];

// Modules set aside for now. Their code and any saved data are kept; they are just not reachable from the app.
const DEFERRED: Record<string, string> = { '/windfall': '/overview', '/programs': '/overview', '/actions': '/overview', '/reminders': '/plans', '/federal': '/repayment' };

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Calls proxied to the API carry a shared secret, so the API can tell them from direct ones.
  if (pathname.startsWith('/api/')) {
    const headers = new Headers(request.headers);
    headers.delete('x-clearpath-proxy');
    if (process.env.PROXY_SECRET) headers.set('x-clearpath-proxy', process.env.PROXY_SECRET);
    return NextResponse.next({ request: { headers } });
  }

  const deferred = Object.keys(DEFERRED).find((p) => pathname === p || pathname.startsWith(p + '/'));
  if (deferred) return NextResponse.redirect(new URL(DEFERRED[deferred], request.url));

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected) {
    const accessToken = request.cookies.get('access_token')?.value;
    const refreshToken = request.cookies.get('refresh_token')?.value;

    // If neither session token is present, redirect to login with safe return path
    if (!accessToken && !refreshToken) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/:path*',
    '/overview/:path*',
    '/loans/:path*',
    '/repayment/:path*',
    '/refinancing/:path*',
    '/federal/:path*',
    '/plans/:path*',
    '/planner/:path*',
    '/windfall/:path*',
    '/programs/:path*',
    '/actions/:path*',
    '/reminders/:path*',
    '/settings/:path*',
    '/admin/:path*',
  ],
};
