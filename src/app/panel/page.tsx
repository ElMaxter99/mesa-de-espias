"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { deleteRoom, myRooms, saveToken, teleToken, type RoomRow } from "@/lib/client/api";
import { AppNav, Page, PHASE_CHIP, PHASE_LABEL, ago, useRequireMe } from "@/components/shell";
import { ErrorBox, Skeleton } from "@/components/ui";

export default function Panel() {
  const router = useRouter();
  const me = useRequireMe();
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [max, setMax] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    myRooms().then((r) => { setRooms(r.rooms); setMax(r.max); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (me) load(); }, [me, load]);

  async function openTele(code: string) {
    setBusy(code);
    try {
      const t = await teleToken(code);
      saveToken("tele", code, t.screenToken);
      router.push(`/tele/${code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo abrir la tele.");
      setBusy(null);
    }
  }
  async function remove(code: string) {
    setBusy(code);
    try {
      await deleteRoom(code);
      setConfirm(null);
      setRooms((r) => r?.filter((x) => x.code !== code) ?? r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar la sala.");
    }
    setBusy(null);
  }

  if (!me) return <Page><div className="pt-24"><Skeleton h={80} /></div></Page>;
  return (
    <Page>
      <AppNav me={me} area="panel" />
      <main className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-5xl">Mis salas</h1>
            <p className="mt-2 text-muted">
              {rooms ? `Tienes ${rooms.length} de ${max} salas activas. ` : "Cargando tus salas… "}Las salas se borran solas tras un tiempo sin uso.
            </p>
          </div>
          <Link href="/panel/nueva" className="btn btn-3d" style={{ padding: "0 24px" }}>Crear sala</Link>
        </div>

        {error && <ErrorBox message={error} action={<button className="btn" onClick={load}>Reintentar</button>} />}

        {!rooms && !error && (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando salas">
            <Skeleton h={92} /><Skeleton h={92} /><Skeleton h={92} />
          </div>
        )}

        {rooms && rooms.length === 0 && (
          <div className="card-panel flex flex-col items-center gap-3 py-10 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/personajes/comandante-lupa.webp" alt="" className="lupa" style={{ height: 150 }} />
            <p className="display text-3xl">Aún no hay misión</p>
            <p className="max-w-sm text-muted">Crea tu primera sala, abre la tele y pasa el código a tus amigos.</p>
            <Link href="/panel/nueva" className="btn btn-3d" style={{ padding: "0 24px" }}>Crear mi primera sala</Link>
          </div>
        )}

        {rooms && rooms.length > 0 && (
          <ul className="flex flex-col gap-3">
            {rooms.map((r) => (
              <li key={r.code} className="card-panel flex flex-wrap items-center gap-4">
                <span className="display text-4xl tracking-[0.15em]">{r.code}</span>
                <div className="flex-1">
                  <span className={`chip ${PHASE_CHIP[r.phase]}`}>{PHASE_LABEL[r.phase]}</span>
                  <p className="mt-1 text-sm text-muted">{r.players} jugadores · {ago(r.updatedAt)}</p>
                </div>
                <button className="btn" onClick={() => openTele(r.code)} disabled={busy === r.code}>{busy === r.code ? "Abriendo…" : "Abrir tele"}</button>
                <Link href={`/mando/${r.code}`} className="btn">Gestionar</Link>
                {confirm === r.code ? (
                  <span className="flex items-center gap-2">
                    <button className="btn btn-red" onClick={() => remove(r.code)} disabled={busy === r.code}>Sí, borrar</button>
                    <button className="btn" onClick={() => setConfirm(null)}>No</button>
                  </span>
                ) : (
                  <button className="btn" aria-label={`Borrar sala ${r.code}`} onClick={() => setConfirm(r.code)}>Borrar</button>
                )}
              </li>
            ))}
          </ul>
        )}
        {rooms && rooms.length > 0 && <p className="text-sm text-muted">Los jugadores entran con el código; no necesitan cuenta.</p>}
      </main>
    </Page>
  );
}
