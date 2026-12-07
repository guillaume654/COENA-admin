import { EncryptJWT, jwtDecrypt } from "jose";
import { SESSION_MAX_AGE_SECONDS } from "./config";

/** Who is signed in, stored encrypted (AES-256-GCM) in an httpOnly cookie. No password, no backend token. */
export type Session = { login: string; name?: string };

async function key(): Promise<Uint8Array> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 random characters.");
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)));
}

export async function sealSession(session: Session): Promise<string> {
  return new EncryptJWT({ s: session })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .encrypt(await key());
}

export async function openSession(value: string | undefined): Promise<Session | null> {
  if (!value) return null;
  try {
    const { payload } = await jwtDecrypt(value, await key());
    const s = payload.s as Session | undefined;
    return s && typeof s.login === "string" ? s : null;
  } catch {
    return null; // tampered, expired, or encrypted with another secret
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
