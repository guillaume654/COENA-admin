/** Auth configuration, read from environment variables. Edge-safe (used by middleware). */

export function apiBaseUrl(): string | undefined {
  const url = process.env.COENA_API_URL?.trim();
  return url ? url.replace(/\/+$/, "") : undefined;
}

export const SESSION_COOKIE = "coena-import-session";
/** Signed in for 12 hours: the app only needs to know who is importing, not to call the backend later. */
export const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;
