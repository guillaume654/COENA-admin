import Image from "next/image";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-start justify-center bg-background px-4 pb-16 pt-16 sm:items-center sm:pt-0">
      <div className="w-full max-w-sm">
        <Image src="/brand/coena-logo.png" alt="COENA" width={400} height={131} priority
          className="mx-auto h-12 w-auto mix-blend-multiply dark:hidden" />
        <Image src="/brand/coena-logo-white.png" alt="COENA" width={2369} height={659} priority
          className="mx-auto hidden h-12 w-auto dark:block" />
        <p className="mt-3 text-center text-[11px] uppercase tracking-[0.18em] text-muted">Import de carte des vins</p>
        <div className="mt-8 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <h1 className="font-serif text-3xl font-semibold">Connexion</h1>
          <p className="mt-1 text-sm text-muted">Connectez-vous avec votre compte COENA.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
