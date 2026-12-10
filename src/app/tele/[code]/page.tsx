"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { CoopTele } from "@/components/coop";
import { PhysicalTele } from "@/components/fisico";
import { Qr } from "@/components/Qr";
import { DE_EQUIPO, Personaje, useCivilRevelado } from "@/components/personajes";
import { GameAudio, SoundBar } from "@/components/SoundBar";
import { Board, ErrorBox, LegalNote, Logo, Skeleton, TEAM_NAME, TEAM_VAR, colsOf } from "@/components/ui";
import { loadToken } from "@/lib/client/api";
import { useCountdown, useRoom } from "@/lib/client/useRoom";
import type { RoomView } from "@/lib/server/service";

export default function TelePage({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => setToken(loadToken("tele", code)), [code]);
  const { state } = useRoom(code, token ?? null);

  if (token === undefined) return <main className="p-8"><Skeleton h={300} /></main>;
  if (token === null)
    return (
      <ErrorBox
        message="Esta pantalla no está vinculada a la sala. Crea una sala nueva desde la tele."
        action={<Link className="btn btn-primary" href="/">Ir al inicio</Link>}
      />
    );
  if (state.status === "loading")
    return (
      <main className="grid gap-4 p-8" aria-busy="true" aria-label="Cargando sala">
        <Skeleton h={50} />
        <Skeleton h={400} />
      </main>
    );
  if (state.status === "error")
    return <ErrorBox message={state.error.message} retrying={state.retrying} action={<Link className="btn" href="/">Ir al inicio</Link>} />;

  const v = state.view;
  const screen = v.coop ? <CoopTele v={v} skew={state.skew} /> : v.game.config.physical ? <PhysicalTele view={v} /> : v.game.phase === "lobby" ? <Lobby v={v} /> : <Play v={v} skew={state.skew} />;
  return (
    <>
      <GameAudio view={v} skew={state.skew} role="tv" />
      <div className="tele-shell">{screen}</div>
      <div className="fixed bottom-4 right-4 z-20"><SoundBar tv /></div>
    </>
  );
}

function Lobby({ v }: { v: RoomView }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin), []);
  const url = `${origin}/mando/${v.code}`;
  const team = (t: "r" | "b") => v.players.filter((p) => p.team === t);
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 p-6 lg:p-10">
      <header className="flex items-center justify-between"><Logo /></header>
      <section className="grid items-center gap-8 lg:grid-cols-[auto_1fr]">
        <div className="card-panel flex flex-col items-center gap-3 text-center">
          <p className="text-muted">Entra desde el móvil con este código</p>
          <p className="display" style={{ fontSize: "clamp(64px, 12vw, 128px)", letterSpacing: "0.12em", lineHeight: 1 }} aria-label={`Código ${v.code.split("").join(" ")}`}>{v.code}</p>
          {origin && <Qr text={url} size={170} />}
          <p className="break-all text-xs text-muted">{url}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["r", "b"] as const).map((t) => (
            <div key={t} className="card-panel" style={{ borderColor: TEAM_VAR[t] }}>
              <h2 className="display text-3xl" style={{ color: TEAM_VAR[t] }}>Equipo {TEAM_NAME[t]}</h2>
              {team(t).length === 0 ? (
                <p className="pulse mt-3 text-muted">Esperando jugadores…</p>
              ) : (
                <ul className="mt-3 grid gap-2">
                  {team(t).map((p) => (
                    <li key={p.id} className="pop flex items-center gap-3">
                      <Avatar config={p.avatar} size={48} label={`Avatar de ${p.name}`} />
                      <span className="text-lg font-bold">{p.name}</span>
                      {p.role === "jefe" && <span className="rounded-full border border-line px-2 text-xs text-muted">Jefe de espías</span>}
                      {p.host && <span className="text-xs text-muted">· anfitrión</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
      <p className="text-center text-muted" aria-live="polite">
        {v.players.length === 0 ? "Nadie ha entrado todavía." : "El anfitrión empieza la partida desde su móvil cuando cada equipo tenga jefe."}
      </p>
      <LegalNote />
    </main>
  );
}

function Play({ v, skew }: { v: RoomView; skew: number }) {
  const g = v.game;
  const left = useCountdown(g.phase === "playing" ? g.turnEnd : null, skew);
  const over = g.over;
  const turnColor = TEAM_VAR[g.turn];
  const civil = useCivilRevelado(g.cards, !!over);
  const guessesText = g.guesses === null ? (g.clue ? "intentos ilimitados" : "") : `${g.guesses} ${g.guesses === 1 ? "intento" : "intentos"}`;
  return (
    <main className="mx-auto flex h-dvh max-w-[1500px] flex-col gap-4 p-4 lg:p-6">
      <header className="flex flex-wrap items-center gap-4">
        <Logo size={26} />
        <div className="ml-auto flex items-end gap-6">
          <Personaje id={DE_EQUIPO.r} height={110} />
          <Score t="r" n={g.left.r} />
          <Score t="b" n={g.left.b} />
          <Personaje id={DE_EQUIPO.b} height={110} />
        </div>
      </header>

      {!over && (
        <div className="card-panel flex flex-wrap items-center gap-4" style={{ borderColor: turnColor }} aria-live="polite">
          <span className="display text-3xl" style={{ color: turnColor }}>Turno {TEAM_NAME[g.turn]}</span>
          {g.clue ? (
            <span className="pop text-2xl font-bold">
              «{g.clue.word}» · {g.clue.n === 99 ? "∞" : g.clue.n} <span className="text-base font-normal text-muted">{guessesText}</span>
            </span>
          ) : (
            <span className="pulse text-xl text-muted">
              {g.config.clueMode === "typed" ? "El jefe está pensando la pista…" : "El jefe dice la pista en voz alta"}
            </span>
          )}
          <Personaje id="lupa" height={88} className="ml-auto" />
          {left !== null && (
            <span className="display text-4xl" style={{ color: left <= 10 ? "var(--red)" : undefined }} aria-label={`${left} segundos`}>
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          )}
        </div>
      )}

      <Board cards={g.cards} cols={colsOf(g.config.size)} big />

      {civil && !over && (
        <div role="status" aria-live="polite" className="pop fixed bottom-6 right-6 z-10 flex items-end gap-3 rounded-2xl border border-line bg-[var(--surface)] p-4 shadow-xl">
          <Personaje id="arena" height={220} />
          <div className="pb-4">
            <p className="display text-4xl">Carta civil</p>
            <p className="text-muted">◼ Sin equipo: termina el turno. «Yo solo pasaba por aquí.»</p>
          </div>
        </div>
      )}

      {over && (
        <div role="dialog" aria-modal="true" aria-label="Fin de la partida" className="fixed inset-0 z-10 grid place-items-center bg-black/70 p-6">
          <div className="card-panel pop max-w-lg text-center" style={{ borderColor: TEAM_VAR[over.win] }}>
            {over.why === "assassin" ? <Personaje id="sombra" height={260} className="mx-auto" /> : <Personaje id={DE_EQUIPO[over.win]} height={260} className="mx-auto" />}
            {over.why === "assassin" && <p className="display mt-2 text-4xl">✕ ¡Era el asesino!</p>}
            <p className="display text-6xl" style={{ color: TEAM_VAR[over.win] }}>Gana el equipo {TEAM_NAME[over.win]}</p>
            <p className="mt-3 text-lg text-muted">
              {over.why === "assassin" ? "El otro equipo destapó al asesino." : "Han encontrado a todos sus agentes."}
            </p>
            <p className="mt-4 text-sm text-muted">El anfitrión puede empezar otra partida desde su móvil.</p>
          </div>
        </div>
      )}
    </main>
  );
}

function Score({ t, n }: { t: "r" | "b"; n: number }) {
  return (
    <span className="flex items-baseline gap-2" aria-label={`Equipo ${TEAM_NAME[t]}: quedan ${n}`}>
      <span className="display text-6xl leading-none" style={{ color: TEAM_VAR[t] }}>{n}</span>
      <span className="text-sm text-muted">{TEAM_NAME[t]}</span>
    </span>
  );
}
