"use client";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { actRoom } from "@/lib/client/api";
import type { Act } from "@/lib/server/schemas";
import type { RoomView } from "@/lib/server/service";

/* Jugadores · diseño V-29…V-32 (lienzo). Presencia, retirar/restaurar/expulsar y política de altas, como en Subasta Salvaje. */

type Run = (a: Act) => Promise<boolean>;
export const PING_MS = 20_000;

/** El móvil avisa cada 20 s para que el resto lo vea «Conectado»; pasados 40 s sin aviso aparece «Desconectado». */
export function usePresence(code: string, token: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const ping = () => { if (document.visibilityState !== "hidden") void actRoom(code, token, { type: "ping" }).catch(() => undefined); };
    ping();
    const id = setInterval(ping, PING_MS);
    document.addEventListener("visibilitychange", ping);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", ping); };
  }, [code, token, enabled]);
}

export const Presence = ({ online }: { online: boolean }) => (
  <span className="inline-flex items-center gap-1 text-xs text-muted" title={online ? "Conectado" : "Desconectado: no ha dado señales en los últimos 40 s"}>
    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: online ? "var(--ok)" : "var(--muted, #9aa1ad)" }} />
    {online ? "Conectado" : "Desconectado"}
  </span>
);

const small = { minHeight: 36, padding: "0 10px", fontSize: 13 } as const;

export function PlayersPanel({
  view, run, pending, describe, color,
}: {
  view: RoomView;
  run: Run;
  pending: boolean;
  describe: (p: RoomView["players"][number]) => React.ReactNode;
  color: (p: RoomView["players"][number]) => string | undefined;
}) {
  const me = view.you.kind === "player" ? view.you : null;
  const host = !!me?.host;
  const [confirm, setConfirm] = useState<string | null>(null); // id a expulsar
  const [max, setMax] = useState(view.policy.maxPlayers);
  useEffect(() => setMax(view.policy.maxPlayers), [view.policy.maxPlayers]);
  const policy = (patch: { closed?: boolean; maxPlayers?: number }) => run({ type: "joinPolicy", closed: view.policy.closed, maxPlayers: max, ...patch });
  return (
    <section className="card-panel" aria-labelledby="jug-h">
      <h2 id="jug-h" className="display text-2xl">Jugadores ({view.players.length}/{view.policy.maxPlayers})</h2>
      {view.players.length === 0 && <p className="mt-2 text-muted">Aún no ha entrado nadie.</p>}
      <ul className="mt-3 grid gap-3">
        {view.players.map((p) => (
          <li key={p.id} className="grid gap-2">
            <div className="flex items-center gap-3">
              <Avatar config={p.avatar} size={40} label={`Avatar de ${p.name}`} />
              <div className="min-w-0 flex-1">
                <span className="font-bold" style={{ color: color(p) }}>{p.name}{p.id === me?.id ? " (tú)" : ""}</span>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">{describe(p)}<Presence online={p.online || p.id === me?.id} /></div>
              </div>
              {host && p.id !== me?.id && (
                <span className="flex flex-wrap justify-end gap-2">
                  <button className="btn" style={small} disabled={pending} onClick={() => run({ type: "setRole", playerId: p.id, team: p.team, role: p.role === "jefe" ? "jugador" : "jefe" })}>
                    {p.role === "jefe" ? "Quitar jefe" : "Hacer jefe"}
                  </button>
                  <button className="btn" style={small} disabled={pending} onClick={() => run({ type: "setRole", playerId: p.id, team: p.team === "r" ? "b" : "r", role: p.role })}>Cambiar de {view.coop ? "cara" : "equipo"}</button>
                  <button className="btn" style={small} disabled={pending} onClick={() => run({ type: "retire", playerId: p.id })}>Retirar</button>
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      {host && view.retired.length > 0 && (
        <div className="mt-4 grid gap-2">
          <p className="text-sm font-bold tracking-widest text-muted">RETIRADOS</p>
          {view.retired.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3" style={{ opacity: 0.8 }}>
              <Avatar config={p.avatar} size={32} label={`Avatar de ${p.name}`} />
              <span className="flex-1">{p.name}</span>
              <button className="btn" style={small} disabled={pending} onClick={() => run({ type: "restore", playerId: p.id })}>Restaurar</button>
              {confirm === p.id ? (
                <button className="btn" style={{ ...small, borderColor: "var(--red)", color: "var(--red)" }} disabled={pending} onClick={async () => { await run({ type: "kick", playerId: p.id }); setConfirm(null); }}>Sí, expulsar a {p.name}</button>
              ) : (
                <button className="btn" style={small} onClick={() => setConfirm(p.id)}>Expulsar</button>
              )}
            </div>
          ))}
        </div>
      )}

      {host && (
        <div className="mt-4 grid gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex-1 font-bold">{view.policy.closed ? "Altas cerradas" : "Altas abiertas"}</span>
            <button className="btn" style={small} disabled={pending} onClick={() => policy({ closed: !view.policy.closed })}>{view.policy.closed ? "Abrir altas" : "Cerrar altas"}</button>
          </div>
          <p className="text-xs text-muted">{view.policy.closed ? "Nadie nuevo puede entrar aunque tenga el código." : "Cualquiera con el código puede entrar."}</p>
          <label className="flex items-center gap-3 text-sm">
            <span className="flex-1">Máximo de jugadores</span>
            <input className="input" style={{ width: 80, minHeight: 36 }} type="number" min={2} max={24} value={max} onChange={(e) => setMax(Number(e.target.value))}
              onBlur={() => { const m = Math.min(24, Math.max(2, Math.round(max) || 2)); setMax(m); if (m !== view.policy.maxPlayers) void policy({ maxPlayers: m }); }} />
          </label>
        </div>
      )}
    </section>
  );
}
