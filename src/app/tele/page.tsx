"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Qr } from "@/components/Qr";
import { Logo, Skeleton } from "@/components/ui";
import { ApiError, createPairing, pollPairing, saveToken, screenByCode } from "@/lib/client/api";

type Pair = { code: string; secret: string; expiresAt: number };

/** «Soy la tele»: muestra un QR y un código de vinculación; el Game Master la liga a su sala desde el móvil. */
export default function SoyLaTele() {
  const router = useRouter();
  const [pair, setPair] = useState<Pair | null>(null);
  const [origin, setOrigin] = useState("");
  const [linked, setLinked] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [room, setRoom] = useState("");
  const [busy, setBusy] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const gone = useRef(false);

  const fresh = useCallback(async () => {
    setError(null);
    try {
      setPair(await createPairing());
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo preparar la vinculación.");
    }
  }, []);

  useEffect(() => {
    setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin);
    void fresh();
    return () => { gone.current = true; };
  }, [fresh]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Sondeo cada 2 s; si caduca, genera otro código sin que nadie toque nada.
  useEffect(() => {
    if (!pair || linked) return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await pollPairing(pair.code, pair.secret);
        if (stop || r.status !== "linked") return;
        saveToken("tele", r.room, r.screenToken);
        setLinked(r.room);
        setTimeout(() => router.push(`/tele/${r.room}`), 1800);
      } catch (e) {
        if (stop) return;
        if (e instanceof ApiError && (e.code === "vinculo_caducado" || e.code === "vinculo_no_existe")) {
          setExpired(true);
          void fresh();
        }
      }
    };
    const id = setInterval(tick, 2000);
    return () => { stop = true; clearInterval(id); };
  }, [pair, linked, router, fresh]);

  useEffect(() => { if (expired && pair) { const t = setTimeout(() => setExpired(false), 6000); return () => clearTimeout(t); } }, [expired, pair]);

  async function byCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setRoomError(null);
    try {
      const r = await screenByCode(room);
      saveToken("tele", room, r.screenToken);
      router.push(`/tele/${room}`);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : "No se pudo abrir la sala.");
      setBusy(false);
    }
  }

  const left = pair ? Math.max(0, Math.floor((pair.expiresAt - now) / 1000)) : 0;
  const url = pair && origin ? `${origin}/vincular?c=${pair.code}` : "";

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 p-6 lg:p-10">
      <header className="flex items-center justify-between"><Logo /><Link href="/" className="font-semibold">← Inicio</Link></header>
      <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="flex flex-col gap-5" aria-live="polite">
          <h1 className="display" style={{ fontSize: "clamp(40px, 6vw, 72px)", lineHeight: 1 }}>Vincula esta tele</h1>
          {linked ? (
            <div className="pop card-panel flex flex-col gap-3" style={{ borderColor: "var(--ok)" }} role="status">
              <p className="display text-4xl" style={{ color: "var(--ok)" }}>✓ Sala {linked} vinculada</p>
              <p className="text-muted">Entrando a la pantalla de la partida…</p>
              <Link className="btn btn-primary w-fit" href={`/tele/${linked}`}>Entrar ahora</Link>
            </div>
          ) : !pair ? (
            error ? (
              <div className="card-panel flex flex-col gap-3" role="alert">
                <p className="text-red">{error}</p>
                <button className="btn w-fit" onClick={() => void fresh()}>Reintentar</button>
              </div>
            ) : <div className="flex gap-6" aria-busy="true" aria-label="Preparando la vinculación"><Skeleton h={190} className="w-48" /><Skeleton h={190} className="flex-1" /></div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-6">
                {url && <Qr text={url} size={220} />}
                <ol className="grid max-w-sm gap-2 text-lg">
                  <li>1. En tu móvil, entra como Game Master.</li>
                  <li>2. Escanea este QR con la cámara.</li>
                  <li>3. Elige tu sala. Esta pantalla cambia sola.</li>
                </ol>
              </div>
              {expired && <p role="status" className="rounded-lg border border-line p-3 text-muted">El código anterior ha caducado. Se ha creado uno nuevo.</p>}
              <p className="text-muted">
                ¿No puedes escanear? En «Vincular tele» escribe <b className="tracking-[0.2em]" style={{ color: "var(--ink)" }}>{pair.code}</b> · caduca en {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
              </p>
            </>
          )}
        </section>
        <form className="card-panel grid gap-3" onSubmit={byCode}>
          <label htmlFor="sala" className="text-sm font-bold tracking-widest text-muted">O ESCRIBE EL CÓDIGO DE LA SALA</label>
          <input id="sala" className="input display text-center tracking-[0.4em]" style={{ fontSize: 28 }} value={room} maxLength={4} autoCapitalize="characters" autoComplete="off" placeholder="ABCD"
            onChange={(e) => setRoom(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
          {roomError && <p role="alert" className="field-error">{roomError}</p>}
          <button className="btn btn-primary" disabled={room.length !== 4 || busy}>{busy ? "Abriendo…" : "Mostrar la sala"}</button>
          <p className="text-sm text-muted">Solo muestra el tablero público; la clave nunca llega a la tele. Quien conoce el código ya podría unirse como jugador.</p>
        </form>
      </div>
    </main>
  );
}
