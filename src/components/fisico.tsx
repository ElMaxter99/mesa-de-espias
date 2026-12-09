"use client";
import { useEffect, useRef, useState } from "react";
import { ClaveFoto } from "@/components/clave-foto";
import { Logo, TEAM_NAME, TEAM_VAR } from "@/components/ui";
import { LAYOUTS } from "@/lib/rules/presets";
import type { Key, Team } from "@/lib/rules/types";
import type { Act } from "@/lib/server/schemas";
import type { RoomView } from "@/lib/server/service";

type Run = (a: Act) => Promise<boolean>;
export type ClaveGuardada = { key: Key[]; start: Team };
export const claveKey = (code: string) => `mesa.clave.${code}`;

const KEY_TEXT: Record<Key, string> = { r: "un agente rojo", b: "un agente azul", n: "un civil", k: "el asesino" };
const KEY_COL: Record<Key, string> = { r: "var(--red)", b: "var(--blue)", n: "var(--civil)", k: "#000" };

/** Última carta destapada (para el aviso «C3 es civil: pasa el turno»). Se deduce de lo que cambia entre dos vistas. */
export function useUltimaCarta(view: RoomView) {
  const prev = useRef<{ revealed: Set<number>; turn: Team; version: number } | null>(null);
  const [last, setLast] = useState<{ text: string; key: Key; turnChanged: boolean; turn: Team } | null>(null);
  const g = view.game;
  useEffect(() => {
    const now = new Set(g.cards.filter((c) => c.revealed).map((c) => c.i));
    const p = prev.current;
    if (p) {
      const nuevas = g.cards.filter((c) => c.revealed && !p.revealed.has(c.i));
      const c = nuevas[nuevas.length - 1];
      if (c?.key) setLast({ text: c.text, key: c.key, turnChanged: g.turn !== p.turn, turn: g.turn });
      else if (now.size < p.revealed.size || g.phase === "lobby") setLast(null);
    }
    prev.current = { revealed: now, turn: g.turn, version: view.version };
  }, [g.cards, g.turn, g.phase, view.version]);
  return last;
}

function Marcador({ view, big = false }: { view: RoomView; big?: boolean }) {
  const g = view.game;
  const L = LAYOUTS[g.config.size];
  const total = (t: Team) => (g.start === t ? L.starter : L.other);
  return (
    <div className={big ? "grid grid-cols-2 gap-10" : "grid grid-cols-2 gap-3"} role="group" aria-label="Marcador">
      {(["r", "b"] as Team[]).map((t) => {
        const turno = g.phase === "playing" && g.turn === t;
        return (
          <div key={t} className="text-center" style={{ background: TEAM_VAR[t], borderRadius: big ? 24 : 12, padding: big ? 40 : 12, outline: turno ? "4px solid var(--ink)" : undefined, outlineOffset: big ? 8 : 2, color: "#fff", transition: "outline-color 200ms ease-out" }}>
            <div className="display" style={{ fontSize: big ? 180 : 30, lineHeight: 1 }} aria-label={`${g.left[t]} de ${total(t)} por encontrar`}>{g.left[t]}{!big && <small style={{ fontSize: 16 }}> / {total(t)}</small>}</div>
            <div style={{ fontSize: big ? 26 : 12 }}>{big ? `agentes por encontrar · ${TEAM_NAME[t]}${turno ? " · turno" : ""}` : `${TEAM_NAME[t]}${turno ? " · su turno" : ""}`}</div>
          </div>
        );
      })}
    </div>
  );
}

function Aviso({ last, big = false }: { last: ReturnType<typeof useUltimaCarta>; big?: boolean }) {
  if (!last) return null;
  const gana = last.key === "k";
  return (
    <p role="status" className="card-panel" style={{ fontSize: big ? 24 : 14 }}>
      <b>{last.text}</b> es <b style={{ color: last.key === "n" ? "var(--civil)" : undefined }}>{KEY_TEXT[last.key]}</b>
      {gana ? ". Fin de la partida." : last.turnChanged ? `: el turno pasa al equipo ${TEAM_NAME[last.turn].toLowerCase()}.` : "."}
    </p>
  );
}

/** V-53 · la tele del tablero físico: solo marcador y turno; jamás la clave ni los colores sin destapar. */
export function PhysicalTele({ view }: { view: RoomView }) {
  const g = view.game;
  const last = useUltimaCarta(view);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1500px] flex-col gap-8 p-6 lg:p-10">
      <header className="flex items-center justify-between"><Logo size={30} /><span className="text-muted">Sala {view.code} · tablero físico</span></header>
      {g.phase === "lobby" ? (
        <section className="card-panel mx-auto mt-10 text-center" aria-live="polite">
          <p className="display" style={{ fontSize: "clamp(40px,6vw,72px)" }}>Esperando la carta clave</p>
          <p className="text-muted">El Game Master la fotografía con su móvil. Aquí solo verás el marcador y el turno.</p>
        </section>
      ) : (
        <>
          <Marcador view={view} big />
          {g.over ? (
            <p className="pop card-panel display text-center" style={{ fontSize: 48, borderColor: TEAM_VAR[g.over.win] }} role="status">
              Gana el equipo {TEAM_NAME[g.over.win].toLowerCase()} {g.over.why === "assassin" ? "· el rival destapó al asesino" : "· ha encontrado a todos sus agentes"}
            </p>
          ) : <Aviso last={last} big />}
          <p className="text-muted">La tele solo muestra marcador y turno. Nunca la clave ni los colores del tablero.</p>
        </>
      )}
    </main>
  );
}

/** V-52 · el móvil del Game Master: toca la posición de la carta destapada y la app lleva color, marcador y turno. */
export function PhysicalController({ view, run, pending, code }: { view: RoomView; run: Run; pending: boolean; code: string }) {
  const me = view.you as Extract<RoomView["you"], { kind: "player" }>;
  const g = view.game;
  const last = useUltimaCarta(view);
  const cols = LAYOUTS[g.config.size].cols;
  const [leyendo, setLeyendo] = useState(false);
  const [guardada, setGuardada] = useState<ClaveGuardada | null>(null);
  useEffect(() => { try { const s = sessionStorage.getItem(claveKey(code)); setGuardada(s ? (JSON.parse(s) as ClaveGuardada) : null); } catch { setGuardada(null); } }, [code, g.phase]);

  if (!me.host)
    return (
      <>
        <Marcador view={view} />
        <p className="card-panel text-center text-muted" role="status">{g.phase === "lobby" ? "El Game Master está leyendo la carta clave." : "Partida con tablero físico: el Game Master lleva la cuenta."}</p>
      </>
    );

  const empezar = async (k: ClaveGuardada) => {
    if (await run({ type: "startKey", key: k.key, start: k.start })) { try { sessionStorage.removeItem(claveKey(code)); } catch {} setLeyendo(false); }
  };

  if (g.phase === "lobby") {
    if (leyendo || !guardada)
      return <ClaveFoto embedded stepLabel="Clave de la ronda" onUse={(r) => void empezar({ key: r.grid as Key[], start: r.start })} onBack={guardada ? () => setLeyendo(false) : undefined} />;
    return (
      <section className="grid gap-4" aria-live="polite">
        <h1 className="display text-4xl">Todo listo</h1>
        <p className="text-muted">Clave leída: empieza el equipo {TEAM_NAME[guardada.start].toLowerCase()}. La tele ya puede enseñar el marcador.</p>
        <button className="btn btn-primary" disabled={pending} onClick={() => void empezar(guardada)}>Empezar partida</button>
        <button className="btn" onClick={() => setLeyendo(true)}>Leer otra carta</button>
      </section>
    );
  }

  const filas = g.cards.length / cols;
  return (
    <section className="grid gap-4">
      <Marcador view={view} />
      {g.over ? (
        <div className="pop card-panel grid gap-3 text-center" role="status" style={{ borderColor: TEAM_VAR[g.over.win] }}>
          <p className="display text-3xl">Gana el equipo {TEAM_NAME[g.over.win].toLowerCase()}</p>
          <p className="text-muted">{g.over.why === "assassin" ? "El rival destapó al asesino." : "Ha encontrado a todos sus agentes."}</p>
          <button className="btn btn-primary" disabled={pending} onClick={() => void run({ type: "restart" })}>Nueva ronda · leer otra carta</button>
        </div>
      ) : (
        <>
          <h1 className="display text-3xl">¿Qué carta han destapado?</h1>
          <p className="text-sm text-muted">Toca su posición en el tablero: columna (A–{"ABCDE"[cols - 1]}) y fila (1–{filas}).</p>
        </>
      )}
      <div role="grid" aria-label="Posiciones del tablero" style={{ display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, gap: 6 }}>
        {g.cards.map((c) => (
          <button key={c.i} className="btn" disabled={pending || c.revealed || !!g.over} aria-label={c.revealed ? `${c.text} destapada` : `Destapar ${c.text}`}
            onClick={() => void run({ type: "reveal", index: c.i })}
            style={{ minHeight: 52, padding: 0, fontWeight: 800, background: c.revealed && c.key ? KEY_COL[c.key] : undefined, color: c.revealed && c.key !== "n" ? "#fff" : c.revealed ? "#101318" : undefined, opacity: c.revealed ? 0.9 : 1 }}>
            {c.text}
          </button>
        ))}
      </div>
      <Aviso last={last} />
      <div className="flex gap-3">
        <button className="btn flex-1" disabled={pending || !g.canUndo} onClick={() => void run({ type: "undo" })}>Deshacer la última</button>
        {!g.over && <button className="btn flex-1" disabled={pending} onClick={() => void run({ type: "pass" })}>Pasar turno</button>}
      </div>
    </section>
  );
}
