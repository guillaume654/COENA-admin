import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/auth/config";
import { openSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/actions/auth";
import { Importer } from "@/components/Importer";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await openSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Image src="/brand/coena-logo.png" alt="COENA" width={400} height={131} className="h-7 w-auto mix-blend-multiply dark:hidden" />
            <Image src="/brand/coena-logo-white.png" alt="COENA" width={2369} height={659} className="hidden h-7 w-auto dark:block" />
            <span className="text-[11px] uppercase tracking-[0.18em] text-muted">Import</span>
          </div>
          <form action={logoutAction} className="flex items-center gap-3 text-sm">
            <span className="text-muted">{session.name ?? session.login}</span>
            <button className="rounded-md border border-border px-3 py-1.5 hover:bg-surface-muted">Se déconnecter</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Importer votre carte des vins</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Déposez votre carte ou votre inventaire tel quel (Excel, Numbers, CSV, PDF, photo). Nous la remettons au format
          d’import COENA : pays, région, appellation, domaine, millésime, formats, prix et stocks. Vérifiez, corrigez si
          besoin, puis téléchargez le fichier.
        </p>
        <Importer defaultName={session.name ?? session.login} />
      </main>
    </div>
  );
}
