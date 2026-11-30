/** @type {import('next').NextConfig} */

// Where the Django backend runs. Change in .env.local if you use another host/port.
const DJANGO_URL = (process.env.DJANGO_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

const nextConfig = {
  reactStrictMode: true,
  // Django URLs end with a slash (/api/auth/login/). Keep them untouched when proxying.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    // The browser only ever talks to http://localhost:3000. Next.js forwards these paths to
    // Django, so session cookies + CSRF work exactly like a normal same-origin Django site
    // (no CORS configuration needed).
    return [
      // Django's API URLs end with "/". Next.js drops a trailing slash from `:path*` when it
      // proxies, so the slash is matched and re-added explicitly (this rule must come first).
      { source: '/api/:path*/', destination: `${DJANGO_URL}/api/:path*/` },
      { source: '/api/:path*', destination: `${DJANGO_URL}/api/:path*` },
      { source: '/media/:path*', destination: `${DJANGO_URL}/media/:path*` },
    ];
  },
};

export default nextConfig;
