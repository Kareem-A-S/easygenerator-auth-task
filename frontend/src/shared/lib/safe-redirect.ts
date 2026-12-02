/** Paths a post-login redirect may never point to (would loop back into auth). */
const AUTH_PATHS = ['/signin', '/signup'];

/**
 * Open-redirect guard: only same-app, absolute paths are allowed.
 * Rejects `//evil.com`, `/\evil.com`, `https://…`, `javascript:…`, and auth pages.
 */
export function safeRedirectPath(candidate: unknown, fallback = '/app'): string {
  if (typeof candidate !== 'string') return fallback;
  if (!candidate.startsWith('/')) return fallback;
  if (candidate.startsWith('//') || candidate.startsWith('/\\')) return fallback;
  // Whitespace / control characters can be normalised by browsers into a host.
  if (/\s/.test(candidate) || [...candidate].some((ch) => ch.charCodeAt(0) < 0x20)) {
    return fallback;
  }

  const pathname = candidate.split(/[?#]/)[0] ?? '';
  if (AUTH_PATHS.includes(pathname)) return fallback;

  return candidate;
}
