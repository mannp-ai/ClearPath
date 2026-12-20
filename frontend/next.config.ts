import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // Insights now lives in Learn; article addresses (/insights/<slug>) are unchanged.
      { source: '/insights', destination: '/learn#updates', permanent: false },
      // Each article has one address, under /blog.
      { source: '/insights/:slug', destination: '/blog/:slug', permanent: true }];
  },
  async headers() {
    const apiOrigin = (() => {
      try {
        return process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL).origin : '';
      } catch {
        return '';
      }
    })();
    const devApi = process.env.NODE_ENV !== 'production' ? ' http://localhost:4000' : '';
    // Google Analytics is allowed by the policy only when a measurement ID is configured.
    const ga = process.env.NEXT_PUBLIC_GA_ID;
    const gaConnect = ga ? ' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com' : '';
    const connectSrc = `'self'${apiOrigin ? ` ${apiOrigin}` : ''}${devApi} https://api.razorpay.com https://lumberjack.razorpay.com${gaConnect}`;
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${ga ? ' https://www.googletagmanager.com' : ''}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src ${connectSrc}`,
      "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.youtube-nocookie.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ');

    // Signed-in and account pages must never appear in search results.
    const noindex = ['overview', 'loans', 'repayment', 'refinancing', 'federal', 'plans', 'planner', 'settings', 'admin', 'login', 'register', 'verify-email', 'reset-password'];

    return [...noindex.map((path) => ({ source: `/${path}/:rest*`, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] })), {
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      ],
    }];
  },
  // Optional same-origin proxy: with BACKEND_URL set, the browser talks only to this site, so the session
  // cookies are first-party and the route guard in middleware.ts sees them (no custom domain needed).
  async rewrites() {
    const backend = process.env.BACKEND_URL?.replace(/\/+$/, '');
    return backend ? [{ source: '/api/:path*', destination: `${backend}/api/:path*` }] : [];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
