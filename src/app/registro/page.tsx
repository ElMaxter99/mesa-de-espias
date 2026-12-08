"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { registerAccount } from "@/lib/client/api";
import { Field, Page, TopBar, useMe } from "@/components/shell";

export default function Registro() {
  const router = useRouter();
  const { signupsOpen } = useMe();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const short = password.length > 0 && password.length < 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await registerAccount(email, name, password);
      router.push("/panel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
      setCode((err as { code?: string }).code ?? null);
      setBusy(false);
    }
  }

  const closed = !signupsOpen || code === "registro_cerrado";
  return (
    <Page width={460}>
      <TopBar right={<Link href="/">← Inicio</Link>} />
      <main className="flex flex-col gap-5">
        <div>
          <h1 className="display text-5xl">{closed ? "Registro cerrado" : "Crear cuenta"}</h1>
          <p className="mt-2 text-muted">{closed ? "Ahora mismo solo se entra con invitación." : "Para crear y dirigir tus propias salas."}</p>
        </div>
        {closed && <p className="text-muted">El administrador ha cerrado las altas abiertas. Si te han invitado, usa el <b>mismo correo</b> de la invitación.</p>}
        {error && code !== "registro_cerrado" && <div role="alert" className="card-panel" style={{ borderColor: "var(--red)" }}>{error}</div>}
        {code === "registro_cerrado" && <div role="alert" className="card-panel" style={{ borderColor: "var(--red)" }}>{error}</div>}
        <form onSubmit={submit} className="card-panel flex flex-col gap-4" aria-busy={busy}>
          <Field label="Nombre de Game Master"><input className="input" required maxLength={40} autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ana" /></Field>
          <Field label={closed ? "Correo invitado" : "Correo"}><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></Field>
          <Field label="Contraseña" error={short ? "Mínimo 8 caracteres." : null}><input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" aria-invalid={short} /></Field>
          <button className="btn btn-3d" disabled={busy || short}>{busy ? "Creando cuenta…" : closed ? "Crear cuenta con invitación" : "Crear cuenta"}</button>
        </form>
        {closed
          ? <p className="text-sm text-muted">Si jugarás con amigos no necesitas cuenta: entra con el código de la sala.</p>
          : <p className="text-sm text-muted">Al crear la cuenta aceptas que guardemos tu correo y tu nombre solo para gestionar tus salas.</p>}
        <p className="text-muted">¿Ya tienes cuenta? <Link href="/acceso" className="font-bold underline">Entrar</Link></p>
      </main>
    </Page>
  );
}
