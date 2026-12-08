"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createRoom, saveToken } from "@/lib/client/api";
import { LegalNote, Logo } from "@/components/ui";

export default function Home() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");

  async function openTele() {
    setBusy(true);
    setError(null);
    try {
      const r = await createRoom();
      saveToken("tele", r.code, r.screenToken);
      router.push(`/tele/${r.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear la sala.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-5 py-10">
      <header className="text-center">
        <Logo size={44} />
        <p className="mx-auto mt-4 max-w-lg text-lg text-muted">
          Pon el tablero en la tele y deja que los jefes de espías lleven la clave en el móvil. Sin cartas, sin cuenta.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card-panel flex flex-col gap-3">
          <h2 className="display text-2xl">En la tele</h2>
          <p className="text-muted">Abre esta página en la tele u ordenador grande y crea la sala. Verás un código para que los demás entren.</p>
          <button className="btn btn-primary mt-auto" onClick={openTele} disabled={busy}>
            {busy ? "Creando sala…" : "Crear sala en esta pantalla"}
          </button>
          {error && <p role="alert" className="text-sm text-red">{error}</p>}
        </div>

        <form
          className="card-panel flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === 4) router.push(`/mando/${code}`);
          }}
        >
          <h2 className="display text-2xl">En tu móvil</h2>
          <label className="text-muted" htmlFor="code">Código de la sala (4 letras)</label>
          <input
            id="code"
            className="input display text-center tracking-[0.4em]"
            style={{ fontSize: 28 }}
            value={code}
            maxLength={4}
            autoCapitalize="characters"
            autoComplete="off"
            inputMode="text"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="ABCD"
          />
          <button className="btn btn-blue mt-auto" disabled={code.length !== 4}>Entrar</button>
        </form>
      </section>

      <LegalNote />
    </main>
  );
}
