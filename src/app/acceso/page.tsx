"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { login } from "@/lib/client/api";
import { Field, Page, TopBar } from "@/components/shell";

export default function Acceso() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      // `volver` solo admite rutas internas (p. ej. /vincular?c=ABCD tras escanear el QR de una tele).
      const back = new URLSearchParams(window.location.search).get("volver") ?? "";
      router.push(/^\/[^/\\]/.test(back) ? back : "/panel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo entrar.");
      setBusy(false);
    }
  }

  return (
    <Page width={460}>
      <TopBar right={<Link href="/">← Inicio</Link>} />
      <main className="flex flex-col gap-5">
        <div>
          <h1 className="display text-5xl">Entrar</h1>
          <p className="mt-2 text-muted">Solo los Game Masters crean salas.</p>
        </div>
        {error && <div role="alert" className="card-panel" style={{ borderColor: "var(--red)" }}>{error} Revisa los datos e inténtalo de nuevo.</div>}
        <form onSubmit={submit} className="card-panel flex flex-col gap-4" aria-busy={busy}>
          <Field label="Correo"><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} /></Field>
          <Field label="Contraseña"><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} /></Field>
          <p className="text-sm text-muted">¿Olvidaste la contraseña? Pídele al administrador que la restablezca.</p>
          <button className="btn btn-3d" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
        </form>
        <p className="text-muted">¿Sin cuenta? <Link href="/registro" className="font-bold underline">Crear cuenta</Link></p>
        <p className="text-sm text-muted">Si solo vas a jugar, no la necesitas: usa el código de la tele.</p>
      </main>
    </Page>
  );
}
