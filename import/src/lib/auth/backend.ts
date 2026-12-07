import { apiBaseUrl } from "./config";

/**
 * Login check against the COENA backend (same calls as COENA Reserve, src/lib/auth/backend.ts).
 * Only POST /auth and GET /account/me are used; the tokens are not kept.
 */

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** The backend stores the password as lowercase hex SHA-256, like the iPad app. */
async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function url(path: string) {
  const base = apiBaseUrl();
  if (!base) throw new BackendError("COENA_API_URL is not set", 500);
  return `${base}${path}`;
}

export type Account = { login: string; name?: string };

/** Checks the credentials and returns the account. Throws BackendError(401) for wrong credentials. */
export async function checkLogin(login: string, password: string): Promise<Account> {
  const signal = AbortSignal.timeout(20_000);
  const res = await fetch(url("/auth"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login, password: await hashPassword(password) }),
    cache: "no-store",
    signal,
  });
  if (res.status === 400 || res.status === 401 || res.status === 404) throw new BackendError("Invalid credentials", 401);
  if (!res.ok) throw new BackendError(`Login failed (${res.status})`, res.status);
  const { token } = (await res.json().catch(() => ({}))) as { token?: unknown };
  if (typeof token !== "string") throw new BackendError("Unexpected response from the backend", 502);

  const me = await fetch(url("/account/me"), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal });
  if (!me.ok) throw new BackendError(`Account read failed (${me.status})`, me.status);
  const raw = (await me.json()) as Record<string, unknown>;
  const name = typeof raw.name === "string" && raw.name ? raw.name : undefined;
  return { login: String(raw.login ?? login), name };
}
