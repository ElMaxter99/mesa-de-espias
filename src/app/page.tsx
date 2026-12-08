"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LegalNote, Page, TopBar, useMe } from "@/components/shell";

export default function Home() {
  const router = useRouter();
  const { me } = useMe();
  const [code, setCode] = useState("");

  const join = (
    <form
      className="card-panel flex flex-col gap-3"
      onSubmit={(e) => { e.preventDefault(); if (code.length === 4) router.push(`/mando/${code}`); }}
    >
      <label htmlFor="code" className="text-lg font-bold">Soy jugador: entro con el código</label>
      <p className="text-sm text-muted">Lo ves en la tele. No necesitas cuenta.</p>
      <div className="flex gap-3">
        <input
          id="code" className="input display text-center tracking-[0.4em]" style={{ fontSize: 26 }} value={code} maxLength={4}
          autoCapitalize="characters" autoComplete="off" placeholder="ABCD"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        />
        <button className="btn btn-3d blue" disabled={code.length !== 4}>Unirme</button>
      </div>
    </form>
  );

  return (
    <Page width={1100}>
      <TopBar right={me ? <Link href="/panel" className="font-semibold">Mis salas</Link> : <Link href="/acceso" className="font-semibold">Iniciar sesión</Link>} />
      <main className="grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
        <section className="flex flex-col gap-5">
          <span className="chip w-fit">Tablero para noches de espías</span>
          <h1 className="display" style={{ fontSize: "clamp(52px, 8vw, 96px)", lineHeight: 0.95 }}>
            Da la pista.<br />Encuentra <span style={{ color: "var(--red)" }}>a tus</span> <span style={{ color: "var(--blue)" }}>agentes.</span>
          </h1>
          <p className="max-w-lg text-lg text-muted">
            La tele muestra el tablero y cada jefe de espías lleva la clave en su móvil. Sin cartas y sin cuentas para jugar: solo quien dirige la sala necesita una.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href={me ? "/panel/nueva" : "/acceso"} className="btn btn-3d" style={{ padding: "0 28px", fontSize: 18 }}>Crear sala</Link>
            <span className="text-sm text-muted">Hace falta una cuenta de Game Master</span>
          </div>
          <div className="grid max-w-md gap-4">
            {join}
            <div className="card-panel flex flex-col gap-2">
              <h2 className="text-lg font-bold">Soy la tele</h2>
              <p className="text-sm text-muted">Abre esta web en la pantalla grande. Se vincula sola cuando el Game Master escanea su QR, o escribes el código de la sala.</p>
              <Link href="/tele" className="btn btn-3d" style={{ width: "fit-content", padding: "0 22px" }}>Vincular esta tele</Link>
            </div>
          </div>
        </section>
        <section aria-hidden="true" className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/personajes/comandante-lupa.webp" alt="" className="lupa" style={{ maxHeight: 520, width: "auto" }} />
        </section>
      </main>
      <LegalNote />
    </Page>
  );
}
