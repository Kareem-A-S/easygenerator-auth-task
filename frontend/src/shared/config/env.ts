/**
 * Typed access to build-time configuration.
 * Only `VITE_*` variables reach the browser — never put secrets here.
 */
export const env = {
  /** Relative by default: the API is served from the same origin (Vite proxy / nginx). */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  isDev: import.meta.env.DEV,
} as const;
