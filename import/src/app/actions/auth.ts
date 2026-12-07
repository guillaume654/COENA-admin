"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiBaseUrl, SESSION_COOKIE } from "@/lib/auth/config";
import { BackendError, checkLogin } from "@/lib/auth/backend";
import { sealSession, sessionCookieOptions } from "@/lib/auth/session";

export type LoginState = { error?: string; login?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!apiBaseUrl()) return { error: "L’application n’est pas encore reliée au serveur COENA (COENA_API_URL)." };
  const login = String(form.get("login") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!login || !password || login.length > 200 || password.length > 500) {
    return { error: "Saisissez votre identifiant et votre mot de passe.", login };
  }
  try {
    const account = await checkLogin(login, password);
    (await cookies()).set(SESSION_COOKIE, await sealSession(account), sessionCookieOptions);
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) {
      await new Promise((r) => setTimeout(r, 800)); // slow down password guessing; the backend has no lockout
      return { error: "Identifiant ou mot de passe incorrect.", login };
    }
    console.error("Login failed:", e instanceof Error ? e.message : e);
    return { error: "Le service COENA ne répond pas. Réessayez dans un instant.", login };
  }
  redirect("/");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
