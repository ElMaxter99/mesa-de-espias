"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LegalNote, Page, TopBar, useRequireMe } from "@/components/shell";
import { Skeleton } from "@/components/ui";
import { linkPairing, myRooms, type RoomRow } from "@/lib/client/api";

/** Móvil del Game Master: liga una tele (por su QR o su código) con una de sus salas. */
export default function Vincular() {
  const me = useRequireMe();
  const [code, setCode] = useState("");
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) setCode(c.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4));
  }, []);
  useEffect(() => {
    if (!me) return;
    myRooms().then((r) => { setRooms(r.rooms); setPick((p) => p ?? r.rooms[0]?.code ?? null); }).catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar tus salas."));
  }, [me]);

  async function link(e: React.FormEvent) {
    e.preventDefault();
    if (!pick) return;
    setBusy(true);
    setError(null);
    try {
      await linkPairing(code, pick);
      setDone(pick);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo vincular.");
    }
    setBusy(false);
  }

  if (!me) return <Page width={460}><div className="pt-24"><Skeleton h={200} /></div></Page>;
  return (
    <Page width={460}>
      <TopBar right={<Link href="/panel" className="font-semibold">Mis salas</Link>} />
      <main className="flex flex-col gap-5">
        <h1 className="display text-5xl">Vincular tele</h1>
        {done ? (
          <div className="pop card-panel flex flex-col gap-3" style={{ borderColor: "var(--ok)" }} role="status">
            <p className="display text-3xl" style={{ color: "var(--ok)" }}>✓ Tele vinculada</p>
            <p className="text-muted">La pantalla ya muestra la sala {done}.</p>
            <Link className="btn btn-primary" href={`/mando/${done}`}>Ir a mi mando</Link>
          </div>
        ) : (
          <form className="grid gap-4" onSubmit={link}>
            <p className="text-muted">Escanea el QR de la tele con la cámara (te trae aquí con el código puesto) o escribe el código que ves en ella.</p>
            <div>
              <label htmlFor="c" className="text-sm font-bold tracking-widest text-muted">CÓDIGO DE LA TELE</label>
              <input id="c" className="input display mt-1 text-center tracking-[0.4em]" style={{ fontSize: 28 }} value={code} maxLength={4} autoCapitalize="characters" autoComplete="off" placeholder="ABCD"
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
            </div>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-bold tracking-widest text-muted">¿QUÉ SALA MOSTRAR?</legend>
              {!rooms ? <Skeleton h={60} /> : rooms.length === 0 ? (
                <p className="card-panel text-muted">Todavía no tienes salas. <Link href="/panel/nueva" className="font-semibold underline">Crea una</Link>.</p>
              ) : rooms.map((r) => (
                <label key={r.code} className="card-panel flex cursor-pointer items-center gap-3" style={{ borderColor: pick === r.code ? "var(--ok)" : undefined, borderWidth: pick === r.code ? 2 : 1 }}>
                  <input type="radio" name="room" className="sr-only" checked={pick === r.code} onChange={() => setPick(r.code)} />
                  <span className="display text-3xl tracking-[0.15em]">{r.code}</span>
                  <span className="text-sm text-muted">{r.players} jugadores</span>
                  {pick === r.code && <span className="ml-auto" style={{ color: "var(--ok)" }} aria-hidden>●</span>}
                </label>
              ))}
            </fieldset>
            {error && <p role="alert" className="field-error">{error}</p>}
            <button className="btn btn-primary" disabled={code.length !== 4 || !pick || busy}>{busy ? "Vinculando…" : pick ? `Mostrar ${pick} en la tele` : "Mostrar en la tele"}</button>
          </form>
        )}
      </main>
      <LegalNote />
    </Page>
  );
}
