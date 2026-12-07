import { NextResponse, type NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { SESSION_COOKIE } from "@/lib/auth/config";
import { openSession } from "@/lib/auth/session";
import { structurer, StructurerError, type Piece } from "@/lib/structurer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Give up before Amplify's ~30 s request limit, so the browser gets a clean 504 and splits the piece. */
const DEADLINE_MS = 27_000;
const MAX_BODY_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  // The middleware already checks the session; checked again here because this route costs money.
  const session = await openSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "Extrait trop lourd." }, { status: 413 });
  let piece: Piece;
  try {
    piece = JSON.parse(raw) as Piece;
    if (piece.kind === "text" ? typeof piece.text !== "string" : typeof piece.data !== "string") throw new Error();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const started = Date.now();
  try {
    const result = await structurer(piece, AbortSignal.timeout(DEADLINE_MS));
    console.log(JSON.stringify({ event: "structurer", login: session.login, kind: piece.kind, wines: result.vins.length, ms: Date.now() - started }));
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof StructurerError) return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof Anthropic.APIUserAbortError || (e instanceof Error && e.name === "TimeoutError")) {
      return NextResponse.json({ error: "Trop long : l’extrait va être découpé." }, { status: 504 });
    }
    if (e instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Service très sollicité, réessayez dans une minute." }, { status: 429 });
    }
    console.error("structurer failed", { login: session.login, error: e instanceof Error ? e.message : e });
    return NextResponse.json({ error: "Erreur pendant la structuration." }, { status: 500 });
  }
}
