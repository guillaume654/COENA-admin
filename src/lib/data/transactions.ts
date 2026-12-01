import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { authMode } from "@/lib/auth/config";
import { backendGet, BackendError } from "@/lib/auth/backend";
import { requireSession } from "@/lib/auth/server";
import {
  fromDocument,
  isSale,
  summarizeSales,
  type CoenaTransaction,
  type DataSource,
  type SalesGroup,
  type SalesSummary,
} from "./coena";
import { demoTransactions } from "./fixtures";

/**
 * Wine list transactions, read through the COENA backend (GET /transaction).
 *
 * Venue isolation is enforced here, not trusted to the backend:
 * - the venue always comes from the encrypted session (never from the browser),
 * - the `iCloudAccountName` filter is always sent,
 * - any returned row that belongs to another venue is dropped.
 */
export function dataSource(): DataSource {
  const mode = authMode();
  return mode === "backend" ? "api" : mode === "demo" ? "demo" : "none";
}

/**
 * Why venue data could not be loaded. "slow": the backend took too long (large history, no paging yet).
 * "denied": the backend refused this venue's data (e.g. a linked venue it doesn't allow for this account).
 */
export type DataError = "slow" | "unavailable" | "denied";

/**
 * The backend answers 401 both for an expired session and for a venue it refuses. The middleware
 * refreshes tokens before they expire, so on a venue the user switched to, a 401 means "refused":
 * show it instead of logging the user out. On their own venue, it means the session is no longer valid.
 */
export function onUnauthorized(switched: boolean): DataError {
  if (!switched) redirect("/login?expired=1");
  return "denied";
}

type VenueLoad = { rows: CoenaTransaction[]; error?: DataError };

/** All transactions of the active venue. The backend has no paging or date filter yet. Cached per request. */
const loadVenueTransactions = cache(async (login: string, accessToken: string, switched: boolean): Promise<VenueLoad> => {
  let rows: unknown;
  try {
    rows = await backendGet<unknown>(`/transaction?iCloudAccountName=${encodeURIComponent(login)}`, accessToken);
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) return { rows: [], error: onUnauthorized(switched) };
    const status = e instanceof BackendError ? e.status : 0;
    console.error(`Transactions for ${login} failed:`, e instanceof Error ? e.message : e);
    return { rows: [], error: status === 504 ? "slow" : "unavailable" };
  }
  // Accept both the current plain array and a paged envelope ({ results: [...] }), so a backend
  // change to the response shape doesn't break the page. Full use of paging comes once its
  // parameters are documented.
  const list = Array.isArray(rows)
    ? rows
    : rows && typeof rows === "object" && Array.isArray((rows as { results?: unknown }).results)
      ? (rows as { results: unknown[] }).results
      : undefined;
  if (!list) return { rows: [], error: "unavailable" };
  return {
    rows: list
      .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
      .filter((r) => r.iCloudAccountName === login)
      .map((r) => fromDocument(r))
      .sort((a, b) => b.date.getTime() - a.date.getTime()),
  };
});

async function venueTransactions(): Promise<VenueLoad> {
  if (dataSource() === "demo") return { rows: demoTransactions };
  const session = await requireSession();
  return loadVenueTransactions(session.activeLogin, session.accessToken, session.activeLogin !== session.login);
}

export async function getTransactions({
  limit = 50,
  salesOnly = false,
}: { limit?: number; salesOnly?: boolean } = {}): Promise<{ items: CoenaTransaction[]; error?: DataError }> {
  if (dataSource() === "none") return { items: [] };
  const { rows, error } = await venueTransactions();
  return { items: rows.filter((t) => !salesOnly || isSale(t)).slice(0, limit), error };
}

/** Sales over the last `days` days, grouped by container (bottle / glass). */
export async function getSalesSummary(days = 7): Promise<{ summary?: SalesSummary; error?: DataError }> {
  const source = dataSource();
  if (source === "none") return {};

  const { rows, error } = await venueTransactions();
  if (error) return { error };
  // Demo data dates from 2019, so the time window is ignored there.
  const since = source === "demo" ? 0 : Date.now() - days * 24 * 60 * 60 * 1000;
  const groups = new Map<string, SalesGroup>();
  for (const t of rows) {
    if (!isSale(t) || t.date.getTime() < since) continue;
    const key = t.containerType ?? "";
    const g = groups.get(key) ?? { containerType: t.containerType, quantity: 0, revenue: 0 };
    g.quantity += t.quantity;
    g.revenue += t.totalPrice ?? 0;
    groups.set(key, g);
  }
  return { summary: summarizeSales([...groups.values()]) };
}
