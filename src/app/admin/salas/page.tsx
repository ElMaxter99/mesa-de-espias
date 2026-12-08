"use client";
import { useCallback, useEffect, useState } from "react";
import { adminGet, adminPost, type RoomRow } from "@/lib/client/api";
import { PHASE_CHIP, PHASE_LABEL, ago } from "@/components/shell";
import { ErrorBox, Skeleton } from "@/components/ui";

type R = RoomRow & { ownerName: string };

export default function Salas() {
  const [rooms, setRooms] = useState<R[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const load = useCallback(() => adminGet<{ rooms: R[] }>("rooms").then((r) => setRooms(r.rooms)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function run(body: unknown, done?: (r: Record<string, unknown>) => string) {
    setError(null);
    try { const r = await adminPost("rooms", body); if (done) setMsg(done(r)); setConfirm(null); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="display text-5xl">Salas</h1><p className="mt-2 text-muted">Todas las partidas, de cualquier Game Master.</p></div>
        <button className="btn" onClick={() => run({ type: "purge" }, (r) => `Purgadas ${r.purged} salas caducadas.`)}>Purgar caducadas ahora</button>
      </div>
      {msg && <p role="status" className="chip ok w-fit">{msg}</p>}
      {error && <ErrorBox message={error} />}
      {!rooms && !error && <Skeleton h={220} />}
      {rooms && rooms.length === 0 && <div className="card-panel text-center text-muted">No hay ninguna sala ahora mismo.</div>}
      {rooms && rooms.length > 0 && (
        <div className="card-panel p-0">
          {rooms.map((r) => (
            <div key={r.code} className="table-row">
              <span className="display w-24 text-3xl tracking-[0.15em]">{r.code}</span>
              <span className="flex-1">{r.ownerName}<span className="block text-sm text-muted">{r.players} jug. · {ago(r.updatedAt)}</span></span>
              <span className={`chip ${PHASE_CHIP[r.phase]}`}>{PHASE_LABEL[r.phase]}</span>
              {confirm === r.code
                ? <span className="flex gap-2"><button className="btn btn-red" onClick={() => run({ type: "delete", code: r.code })}>Sí, borrar</button><button className="btn" onClick={() => setConfirm(null)}>No</button></span>
                : <button className="btn" aria-label={`Borrar sala ${r.code}`} onClick={() => setConfirm(r.code)}>Borrar</button>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
