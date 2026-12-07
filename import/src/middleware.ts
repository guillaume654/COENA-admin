import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/config";
import { openSession } from "@/lib/auth/session";

/** Every page and API call needs a signed-in COENA account. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await openSession(req.cookies.get(SESSION_COOKIE)?.value).catch(() => null);

  if (pathname === "/login") {
    return session ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  }
  if (session) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  }
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = {
  matcher: ["/((?!_next/|brand/|icon\\.png|favicon\\.ico).*)"],
};
