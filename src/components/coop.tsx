"use client";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Qr } from "@/components/Qr";
import { LegalNote, Logo } from "@/components/ui";
import { useCountdown } from "@/lib/client/useRoom";
import { PACKS } from "@/lib/rules/content";
import type { Face } from "@/lib/rules/coop";
import type { Act } from "@/lib/server/schemas";
import type { CoopCardView, CoopView, RoomView } from "@/lib/server/service";

/* Modo cooperativo · diseño V-13…V-22 (lienzo). Cara A = equipo interno «r», cara B = «b». */

export const FACE_VAR: Record<Face, string> = { A: "var(--face-a)", B: "var(--face-b)" };
export const faceOfTeam = (t: "r" | "b"): Face => (t === "r" ? "A" : "B");
const SYM = { g: "★", n: "◼", k: "✕" } as const;
const OVER_TEXT: Record<string, string> = {
  all: "Los 15 agentes están a salvo.",
  assassin: "Habéis tocado a un asesino.",
  turns: "Se han acabado los turnos.",
  sudden: "Un error en muerte súbita.",
};

export function CoopBoard({
  cards,
  big,
  showMine,
  onPick,
  selected,
  disabled,
}: {
  cards: CoopCardView[];
  big?: boolean;
  /** Jefe: marca con símbolo y borde su propia clave en las cartas aún ocultas. */
  showMine?: boolean;
  onPick?: (i: number) => void;
  selected?: number | null;
  disabled?: boolean;
}) {
  return (
    <div
      role="grid"
      aria-label="Tablero cooperativo"
      style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: big ? 10 : 5, width: "100%", ...(big ? { flex: 1, minHeight: 0, gridAutoRows: "minmax(0, 1fr)" } : {}) }}
    >
      {cards.map((c) => {
        const hint = !c.done && showMine ? c.mine : undefined;
        const label = `${c.text}${c.done === "g" ? " (agente a salvo)" : c.done === "k" ? " (asesino)" : ""}${c.neutral.length ? ` · neutral para la cara ${c.neutral.join(" y ")}` : ""}${hint ? ` · en tu clave: ${hint === "g" ? "agente" : hint === "k" ? "asesino" : "neutral"}` : ""}`;
        const inner = (
          <>
            <span>{c.done === "g" ? "★" : c.done === "k" ? "✕" : c.text}</span>
            {c.done && <span style={{ position: "absolute", left: 6, bottom: 3, fontSize: 10, fontFamily: "var(--font-body)", textTransform: "none", opacity: 0.85 }}>{c.text}</span>}
            {hint && <span className="sym" aria-hidden="true" style={{ color: hint === "k" ? "var(--red)" : hint === "g" ? "#0a7a45" : "#6b6352" }}>{SYM[hint]}</span>}
            {c.neutral.length > 0 && !c.done && (
              <span className="nb" aria-hidden="true">
                {c.neutral.map((f) => (
                  <i key={f} style={{ boxShadow: `inset 0 0 0 2px ${FACE_VAR[f]}` }}>◼ {f}</i>
                ))}
              </span>
            )}
            {c.keys && !c.done && (
              <span className="sym" aria-hidden="true" style={{ color: "#3a3426" }}>{SYM[c.keys.A]}{SYM[c.keys.B]}</span>
            )}
          </>
        );
        const common = {
          className: "tile",
          "data-c": c.done ?? undefined,
          "data-hint": hint,
          "data-sel": selected === c.i ? "1" : undefined,
          style: { ...(big ? {} : { aspectRatio: "4 / 3" }), fontSize: big ? "clamp(14px, 2vw, 28px)" : "clamp(10px, 2.9vw, 14px)" },
        };
        return onPick ? (
          <button key={c.i} {...common} disabled={disabled || !!c.done} aria-pressed={selected === c.i} aria-label={label} onClick={() => onPick(c.i)} style={{ ...common.style, cursor: disabled || c.done ? "default" : "pointer" }}>
            {inner}
          </button>
        ) : (
          <div key={c.i} role="gridcell" aria-label={label} {...common}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

function Pips({ total, left, hot }: { total: number; left: number; hot: boolean }) {
  return (
    <span style={{ display: "flex", flexWrap: "wrap", gap: 5, maxWidth: 190 }} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="pip" data-used={i < total - left ? "1" : undefined} data-hot={hot ? "1" : undefined} />
      ))}
    </span>
  );
}

const clockText = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const nameOf = (v: RoomView, f: Face) => v.players.find((p) => p.role === "jefe" && faceOfTeam(p.team) === f)?.name ?? `cara ${f}`;

/* ---------- Tele ---------- */
export function CoopTele({ v, skew }: { v: RoomView; skew: number }) {
  return v.coop!.phase === "lobby" ? <TeleLobby v={v} /> : <TelePlay v={v} c={v.coop!} skew={skew} />;
}

function TeleLobby({ v }: { v: RoomView }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin), []);
  const c = v.coop!;
  const url = `${origin}/mando/${v.code}`;
  const jefe = (f: Face) => v.players.find((p) => p.role === "jefe" && faceOfTeam(p.team) === f);
  const apoyo = v.players.filter((p) => p.role !== "jefe");
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 p-6 lg:p-10">
      <header className="flex items-center justify-between"><Logo /></header>
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div className="card-panel flex flex-col items-center gap-3 text-center">
          <p className="text-muted">Entra desde el móvil con este código</p>
          <p className="display" style={{ fontSize: "clamp(64px, 12vw, 128px)", letterSpacing: "0.12em", lineHeight: 1 }} aria-label={`Código ${v.code.split("").join(" ")}`}>{v.code}</p>
          {origin && <Qr text={url} size={170} />}
          <p className="break-all text-xs text-muted">{url}</p>
          <div className="mt-1 flex flex-wrap justify-center gap-2 text-xs font-bold">
            <span className="chip ok">COOPERATIVO</span>
            <span className="chip mute">{c.config.turns} turnos</span>
            <span className="chip mute">{c.config.turnSeconds === 0 ? "sin reloj" : `${c.config.turnSeconds} s`}</span>
            {c.config.suddenDeath && <span className="chip mute">muerte súbita</span>}
          </div>
        </div>
        <div className="grid gap-4">
          {(["A", "B"] as const).map((f) => {
            const p = jefe(f);
            return (
              <div key={f} className="card-panel flex items-center gap-4" style={{ borderColor: p ? FACE_VAR[f] : "var(--line)", borderStyle: p ? "solid" : "dashed", borderWidth: 2 }}>
                {p ? <Avatar config={p.avatar} size={56} label={`Avatar de ${p.name}`} /> : <span className="h-14 w-14 rounded-full border-2 border-dashed border-line" aria-hidden="true" />}
                <div className="flex-1">
                  <p className={p ? "text-2xl font-bold" : "pulse text-xl text-muted"}>{p ? p.name : "Esperando al jefe…"}</p>
                  <p className="text-sm text-muted">Jefe · <b style={{ color: FACE_VAR[f] }}>cara {f}</b></p>
                </div>
                {p && <span className="chip ok">LISTO</span>}
              </div>
            );
          })}
          <p className="text-sm text-muted">
            {apoyo.length ? `Equipo de apoyo: ${apoyo.map((p) => p.name).join(", ")}.` : "Los demás entran como equipo de apoyo: ven el tablero y sugieren."}
          </p>
        </div>
      </section>
      <p className="text-center text-muted" aria-live="polite">
        {jefe("A") && jefe("B") ? "El anfitrión empieza la partida desde su móvil." : "Hacen falta dos jefes, uno por cada cara, para empezar."}
      </p>
      <LegalNote />
    </main>
  );
}

function TelePlay({ v, c, skew }: { v: RoomView; c: CoopView; skew: number }) {
  const left = useCountdown(c.phase === "playing" && !c.suddenDeath ? c.turnEnd : null, skew);
  const over = c.over;
  const hot = c.turnsLeft <= 1 || c.suddenDeath;
  return (
    <main className="mx-auto flex h-dvh max-w-[1500px] flex-col gap-3 p-4 lg:p-6">
      <header className="flex items-center gap-4"><Logo size={26} /></header>
      <div className="grid gap-3 md:grid-cols-[1fr_1.5fr_1fr]">
        <div className="card-panel flex items-center gap-4" style={{ borderColor: "var(--ok)", borderWidth: 2 }} aria-label={`${c.found} de ${c.total} agentes a salvo`}>
          <span className="display text-7xl leading-none" style={{ color: "var(--ok)" }}>{c.found}</span>
          <span><b className="block text-xl" style={{ color: "var(--ok)" }}>Agentes a salvo</b><span className="text-sm text-muted">de {c.total} · faltan {c.total - c.found}</span></span>
        </div>
        <div className="card-panel flex items-center justify-center gap-5 text-center" aria-live="polite">
          {c.suddenDeath ? (
            <div>
              <p className="text-xs font-bold tracking-[0.14em]" style={{ color: "var(--red)" }}>MUERTE SÚBITA</p>
              <p className="display text-4xl">Sin pistas</p>
              <p className="text-sm text-muted">Cualquier error pierde la partida</p>
            </div>
          ) : c.clue ? (
            <div className="pop">
              <p className="text-xs tracking-[0.08em] text-muted">PISTA · da la <b style={{ color: FACE_VAR[c.giver] }}>cara {c.giver}</b> ({nameOf(v, c.giver)})</p>
              <p className="display text-5xl">{c.clue.word} · {c.clue.n}</p>
              <p className="text-sm text-muted">{c.guesses === null ? "intentos ilimitados" : `${c.guesses} ${c.guesses === 1 ? "intento" : "intentos"}`} · {nameOf(v, c.giver === "A" ? "B" : "A")} adivina</p>
            </div>
          ) : (
            <p className="pulse text-xl text-muted">{over ? "Fin de la partida" : <>{nameOf(v, c.giver)} (<b style={{ color: FACE_VAR[c.giver] }}>cara {c.giver}</b>) prepara la pista…</>}</p>
          )}
          {left !== null && (
            <span className="display text-5xl" style={{ color: left <= 10 ? "var(--red)" : undefined }} aria-label={`${left} segundos`}>{clockText(left)}</span>
          )}
        </div>
        <div className="card-panel flex items-center gap-4" style={{ borderColor: hot ? "var(--red)" : "var(--line)", borderWidth: 2 }} aria-label={`${c.turnsLeft} turnos restantes`}>
          <span className="display text-7xl leading-none" style={{ color: hot ? "var(--red)" : undefined }}>{c.turnsLeft}</span>
          <span><b className="block text-xl">Turnos</b><span className="mb-1 block text-sm text-muted">restantes</span><Pips total={c.config.turns} left={c.turnsLeft} hot={hot} /></span>
        </div>
      </div>
      <CoopBoard cards={c.cards} big />
      {over && (
        <div role="dialog" aria-modal="true" aria-label="Fin de la partida" className="fixed inset-0 z-10 grid place-items-center bg-black/70 p-6">
          <div className="card-panel pop max-w-lg text-center" style={{ borderColor: over.win ? "var(--ok)" : "var(--red)", borderWidth: 2 }}>
            <p className="text-xs tracking-[0.14em] text-muted">FIN DE PARTIDA</p>
            <p className="display text-7xl" style={{ color: over.win ? "var(--ok)" : "var(--red)" }}>{over.win ? "Victoria" : "Derrota"}</p>
            <p className="mt-2 text-lg font-semibold">{OVER_TEXT[over.why]}</p>
            <p className="mt-1 text-sm text-muted">Se han salvado {c.found} de {c.total} agentes · quedaban {c.turnsLeft} turnos</p>
            <p className="mt-4 text-sm text-muted">Detrás ves las dos claves en cada carta. El anfitrión puede empezar otra partida desde su móvil.</p>
          </div>
        </div>
      )}
    </main>
  );
}

/* ---------- Mando ---------- */
type Run = (a: Act) => Promise<boolean>;
type Me = Extract<RoomView["you"], { kind: "player" }>;

export function CoopController({ view, skew, run, pending }: { view: RoomView; skew: number; run: Run; pending: boolean }) {
  return view.coop!.phase === "lobby" ? <MobileLobby view={view} run={run} pending={pending} /> : <MobilePlay view={view} skew={skew} run={run} pending={pending} />;
}

function Seg({ label, value, opts, onPick }: { label: string; value: string; opts: [string, string][]; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm text-muted">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {opts.map(([v, t]) => (
          <button key={v} type="button" className="btn" aria-pressed={value === v} onClick={() => onPick(v)} style={{ minHeight: 44, padding: "0 14px", fontSize: 14, background: value === v ? "var(--ink)" : undefined, color: value === v ? "var(--bg)" : undefined }}>
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function MobileLobby({ view, run, pending }: { view: RoomView; run: Run; pending: boolean }) {
  const me = view.you as Me;
  const c = view.coop!;
  const set = (patch: Partial<typeof c.config>) => run({ type: "coopConfig", config: { ...c.config, ...patch } });
  const jefe = (f: Face) => view.players.find((p) => p.role === "jefe" && faceOfTeam(p.team) === f);
  const ready = !!jefe("A") && !!jefe("B");
  return (
    <>
      <section className="card-panel">
        <h2 className="display text-2xl">Jugadores ({view.players.length})</h2>
        <ul className="mt-3 grid gap-2">
          {view.players.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <Avatar config={p.avatar} size={40} label={`Avatar de ${p.name}`} />
              <span className="font-bold">{p.name}</span>
              <span className="text-xs text-muted">{p.role === "jefe" ? <>Jefe · <b style={{ color: FACE_VAR[faceOfTeam(p.team)] }}>cara {faceOfTeam(p.team)}</b></> : "Apoyo"}{p.host ? " · anfitrión" : ""}</span>
              {me.host && p.id !== me.id && (
                <button className="btn ml-auto" style={{ minHeight: 36, padding: "0 10px", fontSize: 13 }} disabled={pending} onClick={() => run({ type: "setRole", playerId: p.id, team: p.team, role: p.role === "jefe" ? "jugador" : "jefe" })}>
                  {p.role === "jefe" ? "Quitar jefe" : "Hacer jefe"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      {me.host ? (
        <section className="card-panel grid gap-4">
          <h2 className="display text-2xl">Ajustes cooperativos</h2>
          <Seg label="Turnos para encontrar a los 15 agentes" value={String(c.config.turns)} opts={[["7", "7"], ["9", "9"], ["11", "11"]]} onPick={(x) => set({ turns: Number(x) as 7 | 9 | 11 })} />
          <Seg label="Reloj por turno" value={String(c.config.turnSeconds)} opts={[["0", "Sin reloj"], ["60", "60 s"], ["90", "90 s"], ["120", "120 s"]]} onPick={(x) => set({ turnSeconds: Number(x) as 0 | 60 | 90 | 120 })} />
          <Seg label="Muerte súbita al acabar los turnos" value={c.config.suddenDeath ? "1" : "0"} opts={[["1", "Activada"], ["0", "Desactivada"]]} onPick={(x) => set({ suddenDeath: x === "1" })} />
          <Seg label="Pack de palabras" value={c.config.pack} opts={PACKS.map((p) => [p.id, p.name] as [string, string])} onPick={(x) => set({ pack: x })} />
          {!ready && <p className="text-sm text-muted" role="status">Falta el jefe de la cara {!jefe("A") ? "A" : "B"}. Hacen falta dos jefes.</p>}
          <button className="btn btn-primary" disabled={!ready || pending} onClick={() => run({ type: "start" })}>{pending ? "Un momento…" : "Empezar partida"}</button>
        </section>
      ) : (
        <p className="pulse text-center text-muted" role="status">Esperando a que el anfitrión empiece la partida…</p>
      )}
    </>
  );
}

function MobilePlay({ view, skew, run, pending }: { view: RoomView; skew: number; run: Run; pending: boolean }) {
  const me = view.you as Me;
  const c = view.coop!;
  const left = useCountdown(c.phase === "playing" && !c.suddenDeath ? c.turnEnd : null, skew);
  const [word, setWord] = useState("");
  const [n, setN] = useState(1);
  const [sel, setSel] = useState<number | null>(null);
  const isJefe = me.role === "jefe";
  const myFace = faceOfTeam(me.team);
  const playing = c.phase === "playing";
  const iGive = playing && !c.suddenDeath && (me.host || (isJefe && myFace === c.giver));
  const iGuess = playing && (c.suddenDeath ? isJefe || me.host : me.host || (isJefe && myFace !== c.giver));
  const canClue = iGive && !c.clue;
  const canTap = iGuess && (c.suddenDeath || !!c.clue);
  const showMine = isJefe && playing;
  const selCard = sel !== null ? c.cards[sel] : null;
  const state = !playing
    ? null
    : c.suddenDeath
      ? "Muerte súbita: tocad solo cartas de las que estéis seguros. Un error pierde."
      : isJefe && myFace === c.giver
        ? c.clue ? `${nameOf(view, c.giver === "A" ? "B" : "A")} está adivinando con tu clave.` : "Te toca dar la pista."
        : isJefe ? (c.clue ? "Te toca adivinar con la clave de quien dio la pista." : `${nameOf(view, c.giver)} prepara la pista…`) : "Eres del equipo de apoyo: mira y sugiere en voz alta.";
  const confirm = async () => {
    if (sel === null) return;
    if (await run({ type: "reveal", index: sel })) setSel(null);
  };

  return (
    <>
      <div className="card-panel flex flex-wrap items-center gap-3" aria-live="polite">
        {c.over ? (
          <span className="display text-3xl" style={{ color: c.over.win ? "var(--ok)" : "var(--red)" }}>{c.over.win ? "Victoria" : "Derrota"}</span>
        ) : c.suddenDeath ? (
          <span className="display text-2xl" style={{ color: "var(--red)" }}>Muerte súbita</span>
        ) : (
          <span className="display text-2xl" style={{ color: FACE_VAR[c.giver] }}>Pista · cara {c.giver}</span>
        )}
        <span className="text-sm text-muted">{c.turnsLeft} turnos · {c.found}/{c.total} ★</span>
        {left !== null && <span className="display ml-auto text-2xl" style={{ color: left <= 10 ? "var(--red)" : undefined }}>{clockText(left)}</span>}
        {c.over && <span className="w-full text-sm text-muted">{OVER_TEXT[c.over.why]}</span>}
        {c.clue && !c.over && <span className="w-full text-lg font-bold">«{c.clue.word}» · {c.clue.n}{c.guesses !== null && <span className="text-sm font-normal text-muted"> ({c.guesses} {c.guesses === 1 ? "intento" : "intentos"})</span>}</span>}
      </div>

      {state && <p className="text-sm text-muted" role="status">{state}</p>}

      {canClue && (
        <form className="card-panel grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await run({ type: "giveClue", word: word.trim(), n })) setWord(""); }}>
          <label htmlFor="clue" className="text-sm font-bold tracking-[0.06em] text-muted">TU PISTA PARA {nameOf(view, c.giver === "A" ? "B" : "A").toUpperCase()}</label>
          <input id="clue" className="input" value={word} maxLength={40} onChange={(e) => setWord(e.target.value)} autoComplete="off" required />
          <div className="flex items-center gap-3">
            <button type="button" className="btn" aria-label="Menos" onClick={() => setN((x) => Math.max(0, x - 1))}>−</button>
            <span className="display w-14 text-center text-4xl" aria-live="polite">{n}</span>
            <button type="button" className="btn" aria-label="Más" onClick={() => setN((x) => Math.min(9, x + 1))}>+</button>
          </div>
          <p className="text-xs text-muted">Una palabra y un número. No puede ser una palabra del tablero.</p>
          <button className="btn btn-primary" disabled={pending || !word.trim()}>Dar pista</button>
        </form>
      )}

      {showMine && <p className="text-sm text-muted">Tu clave (cara {myFace}): <b style={{ color: "var(--ok)" }}>★ agente</b> · <b style={{ color: "var(--red)" }}>✕ asesino</b> · ◼ neutral. Solo la ves tú: no la enseñes.</p>}
      <CoopBoard cards={c.cards} showMine={showMine} onPick={canTap ? (i) => setSel((s) => (s === i ? null : i)) : undefined} selected={sel} disabled={pending} />

      {canTap && (
        <div className="grid gap-2">
          <p className="text-center text-sm text-muted">{c.suddenDeath ? "Se juzga con la clave de tu compañero. Un neutral o un asesino pierde." : "Pulsa una carta y confirma. Un neutral gasta el turno; un asesino pierde la partida."}</p>
          <button className="btn btn-primary" disabled={pending || !selCard} onClick={confirm}>{selCard ? `Confirmar: ${selCard.text}` : "Elige una carta"}</button>
        </div>
      )}
      {playing && !c.suddenDeath && (iGive || iGuess) && (
        <button className="btn" disabled={pending} onClick={() => run({ type: "pass" })}>{c.clue ? "Terminar mi turno (gasta 1 turno)" : "Pasar turno (gasta 1 turno)"}</button>
      )}
      {me.host && c.over && <button className="btn btn-primary" disabled={pending} onClick={() => run({ type: "restart" })}>Otra partida</button>}
    </>
  );
}
