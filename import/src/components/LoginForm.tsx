"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/actions/auth";

const field =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-base outline-none focus:border-brand";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error && (
        <p role="alert" className="rounded-md border border-brand/30 bg-brand-soft px-3 py-2 text-sm text-brand-fine">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="login" className="mb-1 block text-sm font-medium">Identifiant</label>
        <input id="login" name="login" defaultValue={state.login} autoComplete="username" autoCapitalize="none"
          spellCheck={false} required className={field} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Mot de passe</label>
        <input id="password" name="password" type="password" autoComplete="current-password"
          autoFocus={!!state.login} required className={field} />
      </div>
      <button type="submit" disabled={pending}
        className="w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-90 disabled:opacity-60">
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
