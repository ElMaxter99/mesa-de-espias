"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { GameAudio, SoundBar } from "@/components/SoundBar";
import { PlayersPanel, usePresence } from "@/components/players";
import { PhysicalController } from "@/components/fisico";
import { CoopController, FACE_VAR, faceOfTeam } from "@/components/coop";
import { Board, ErrorBox, LegalNote, Logo, Skeleton, TEAM_NAME, TEAM_VAR, colsOf } from "@/components/ui";
import { actRoom, ApiError, clearToken, joinRoom, loadToken, roomInfo, saveToken } from "@/lib/client/api";
import { useCountdown, useRoom } from "@/lib/client/useRoom";
import { randomAvatar, type AvatarConfig } from "@/lib/avatar/config";
import { L, O } from "@/lib/avatar/render";
import { PACKS } from "@/lib/rules/content";
import type { Config } from "@/lib/rules/types";
import type { RoomView } from "@/lib/server/service";
import type { Act } from "@/lib/server/schemas";

export default function MandoPage({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => setToken(loadToken("mando", code)), [code]);
  const { state, refresh } = useRoom(code, token ?? null);

  if (token === undefined) return <main className="p-6"><Skeleton h={300} /></main>;
  if (token === null) return <Join code={code} onJoined={(t) => { saveToken("mando", code, t); setToken(t); }} />;
  if (state.status === "loading")
    return <main className="grid gap-3 p-4" aria-busy="true" aria-label="Cargando"><Skeleton h={60} /><Skeleton h={320} /></main>;
  if (state.status === "error") {
    const lost = state.error.status === 403 || state.error.status === 404;
    return (
      <ErrorBox
        message={state.error.message}
        retrying={state.retrying}
        action={lost ? <button className="btn btn-primary" onClick={() => { clearToken("mando", code); setToken(null); }}>Volver a entrar</button> : <Link className="btn" href="/">Inicio</Link>}
      />
    );
  }
  return <Controller code={code} token={token} view={state.view} skew={state.skew} refresh={refresh} onLeft={() => { clearToken("mando", code); setToken(null); }} />;
}

/* ---------- Entrar ---------- */
function Join({ code, onJoined }: { code: string; onJoined: (token: string) => void }) {
  const [name, setName] = useState("");
  const [team, setTeam] = useState<"r" | "b">("r");
  const [role, setRole] = useState<"jefe" | "jugador">("jugador");
  const [avatar, setAvatar] = useState<AvatarConfig | null>(null);
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coop, setCoop] = useState(false);
  const [physical, setPhysical] = useState(false);
  const [owner, setOwner] = useState(false);

  useEffect(() => setAvatar(randomAvatar("red")), []);
  useEffect(() => { if (physical && owner && !name) setName("Game Master"); }, [physical, owner]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { roomInfo(code).then((i) => { setCoop(i.mode === "coop"); setPhysical(!!i.physical); setOwner(!!i.owner); }).catch(() => setCoop(false)); }, [code]);
  const teamKey: "red" | "blue" = team === "r" ? "red" : "blue";
  const av = avatar ? { ...avatar, team: teamKey } : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!av) return;
    setBusy(true);
    setError(null);
    try {
      // Tablero físico (V-55 y V-56): no hay jefes; el GM lleva la cuenta y quien entra solo elige equipo.
      const r = await joinRoom(code, { name: name.trim(), team, role: physical ? "jugador" : role, avatar: av });
      onJoined(r.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo entrar.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 p-5">
      <Logo size={24} />
      <h1 className="display text-4xl">{physical && owner ? "Entrar como Game Master" : `Sala ${code}`}</h1>
      {physical && <p className="text-muted"><span className="chip ok">Tablero físico</span> {owner ? "Tú llevas la cuenta: verás el marcador y tocarás la posición de cada carta destapada. La tele no recibe la clave." : "Sigue el marcador en la tele. Solo el Game Master toca el tablero; tú eliges equipo para que se vea."}</p>}
      <form onSubmit={submit} className="grid gap-5">
        {!physical && <div className="flex items-center gap-4">
          {av && <Avatar config={av} view="face" size={96} label="Tu avatar" />}
          <div className="grid gap-2">
            <button type="button" className="btn" onClick={() => setAvatar(randomAvatar(teamKey))}>🎲 Barajar</button>
            <button type="button" className="btn" aria-expanded={custom} onClick={() => setCustom((c) => !c)}>Personalizar</button>
          </div>
        </div>}
        {!physical && custom && av && <AvatarEditor value={av} onChange={setAvatar} />}

        <div>
          <label htmlFor="name" className="text-muted">Tu nombre</label>
          <input id="name" className="input mt-1" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" required />
        </div>

        {!(physical && owner) && <fieldset>
          <legend className="text-muted">{coop ? "Cara de la clave" : "Equipo"}</legend>
          <div className="mt-1 grid grid-cols-2 gap-3">
            {(["r", "b"] as const).map((t) => {
              const col = coop ? FACE_VAR[faceOfTeam(t)] : TEAM_VAR[t];
              return (
                <button type="button" key={t} aria-pressed={team === t} onClick={() => setTeam(t)} className="btn"
                  style={{ background: team === t ? col : undefined, borderColor: col, color: team === t ? "#101318" : undefined }}>
                  {coop ? `Cara ${faceOfTeam(t)}` : TEAM_NAME[t]}
                </button>
              );
            })}
          </div>
        </fieldset>}

        {!physical && <fieldset>
          <legend className="text-muted">Rol</legend>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <button type="button" className="btn" aria-pressed={role === "jugador"} onClick={() => setRole("jugador")} style={{ background: role === "jugador" ? "var(--ink)" : undefined, color: role === "jugador" ? "var(--bg)" : undefined }}>{coop ? "Apoyo" : "Agente"}</button>
            <button type="button" className="btn" aria-pressed={role === "jefe"} onClick={() => setRole("jefe")} style={{ background: role === "jefe" ? "var(--ink)" : undefined, color: role === "jefe" ? "var(--bg)" : undefined }}>Jefe de espías</button>
          </div>
          <p className="mt-2 text-sm text-muted">{coop ? "Cooperativo: los dos jefes ven cada uno una cara de la clave y se turnan para dar pistas y adivinar. Solo hay uno por cara; el resto es equipo de apoyo." : "El jefe ve la clave en su móvil y da las pistas. Solo hay uno por equipo."}</p>
        </fieldset>}

        {error && <p role="alert" className="rounded-lg border border-red p-3 text-red">{error}</p>}
        <button className="btn btn-primary" disabled={busy || !name.trim() || !av}>{busy ? "Entrando…" : "Entrar en la sala"}</button>
      </form>
      <LegalNote />
    </main>
  );
}

function AvatarEditor({ value, onChange }: { value: AvatarConfig; onChange: (a: AvatarConfig) => void }) {
  const fields: (keyof typeof O & keyof AvatarConfig)[] = ["g", "skin", "hair", "hc", "fh", "gl", "hat", "acc", "ex"];
  return (
    <div className="card-panel grid gap-3">
      {fields.map((f) => {
        const opts = O[f] as (string | number)[];
        return (
          <div key={f}>
            <p className="text-sm text-muted">{L[f]}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {opts.map((o) => (
                <button type="button" key={String(o)} className="btn" style={{ minHeight: 40, padding: "0 12px", fontSize: 14 }}
                  aria-pressed={value[f] === o}
                  data-on={value[f] === o}
                  onClick={() => onChange({ ...value, [f]: o, ...(f === "g" && o === "chica" ? { fh: "ninguno" } : {}) })}>
                  {typeof o === "number" ? `#${o + 1}` : String(o)}{value[f] === o ? " ✓" : ""}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Mi perfil · V-30 y V-31 ---------- */
function ProfileCard({ view, run, pending, onClose, onLeft }: { view: RoomView; run: Run; pending: boolean; onClose: () => void; onLeft: () => void }) {
  const me = view.you as Extract<RoomView["you"], { kind: "player" }>;
  const mine = view.players.find((p) => p.id === me.id) ?? view.retired.find((p) => p.id === me.id);
  const coop = !!view.coop;
  const lobby = (view.coop ?? view.game).phase === "lobby";
  const [name, setName] = useState(me.name);
  const [team, setTeam] = useState(me.team);
  const [role, setRole] = useState(me.role);
  const [avatar, setAvatar] = useState<AvatarConfig | null>(mine?.avatar ?? null);
  const [custom, setCustom] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const teamKey: "red" | "blue" = team === "r" ? "red" : "blue";
  const av = avatar ? { ...avatar, team: teamKey } : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!av || me.retired) return;
    setSaved(false);
    let good = true;
    if (lobby && (team !== me.team || role !== me.role)) good = await run({ type: "selfRole", team, role });
    if (good) good = await run({ type: "profile", name: name.trim(), avatar: av });
    if (good) { setSaved(true); onClose(); }
  }

  return (
    <section className="card-panel grid gap-4" aria-label="Mi perfil">
      {!me.retired && (
        <form onSubmit={save} className="grid gap-4">
          <h2 className="display text-2xl">Mi perfil</h2>
          <div className="flex items-center gap-4">
            {av && <Avatar config={av} view="face" size={72} label="Tu avatar" />}
            <div className="grid gap-2">
              <button type="button" className="btn" style={{ minHeight: 40 }} onClick={() => setAvatar(randomAvatar(teamKey))}>🎲 Barajar</button>
              <button type="button" className="btn" style={{ minHeight: 40 }} aria-expanded={custom} onClick={() => setCustom((c) => !c)}>Personalizar</button>
            </div>
          </div>
          {custom && av && <AvatarEditor value={av} onChange={setAvatar} />}
          <div>
            <label htmlFor="perfil-nombre" className="text-muted">Mi nombre</label>
            <input id="perfil-nombre" className="input mt-1" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" required />
          </div>
          {lobby ? (
            <>
              <fieldset>
                <legend className="text-muted">{coop ? "Mi cara" : "Mi equipo"}</legend>
                <div className="mt-1 grid grid-cols-2 gap-3">
                  {(["r", "b"] as const).map((t) => (
                    <button type="button" key={t} aria-pressed={team === t} className="btn" onClick={() => setTeam(t)}
                      style={{ background: team === t ? (coop ? FACE_VAR[faceOfTeam(t)] : TEAM_VAR[t]) : undefined, color: team === t ? "#101318" : undefined }}>
                      {coop ? `Cara ${faceOfTeam(t)}` : TEAM_NAME[t]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-muted">Mi rol</legend>
                <div className="mt-1 grid grid-cols-2 gap-3">
                  {(["jugador", "jefe"] as const).map((r) => (
                    <button type="button" key={r} aria-pressed={role === r} className="btn" onClick={() => setRole(r)} style={{ background: role === r ? "var(--ink)" : undefined, color: role === r ? "var(--bg)" : undefined }}>
                      {r === "jefe" ? "Jefe de espías" : coop ? "Apoyo" : "Agente"}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          ) : (
            <p className="text-sm text-muted">Con la partida en marcha solo puedes cambiar tu nombre y tu avatar. El equipo y el rol los cambia el Game Master.</p>
          )}
          <div className="flex gap-3">
            <button className="btn btn-primary flex-1" disabled={pending || !name.trim() || !av}>{pending ? "Guardando…" : "Guardar cambios"}</button>
            <button type="button" className="btn" onClick={onClose}>Cerrar</button>
          </div>
          {saved && <p role="status" style={{ color: "var(--ok)" }}>Cambios guardados.</p>}
        </form>
      )}
      {leaving ? (
        <div role="alertdialog" aria-labelledby="salir-t" className="grid gap-3 rounded-xl border border-line p-4" onKeyDown={(e) => { if (e.key === "Escape") setLeaving(false); }}>
          <h3 id="salir-t" className="display text-2xl">¿Salir de la sala?</h3>
          <p className="text-sm text-muted">Dejarás de ser <b>{me.name}</b>. Tu hueco queda libre para volver a entrar con otro nombre, equipo o rol, o para otra persona.{!lobby && " Si la partida está en marcha, el Game Master podrá reasignar tu puesto."}</p>
          <button className="btn btn-primary" disabled={pending} onClick={onLeft}>{pending ? "Saliendo…" : "Sí, salir"}</button>
          <button className="btn" autoFocus onClick={() => setLeaving(false)}>Quedarme</button>
        </div>
      ) : (
        <button className="btn" onClick={() => setLeaving(true)}>No soy yo · Salir de la sala</button>
      )}
    </section>
  );
}

/* ---------- Mando ---------- */
type Run = (a: Act) => Promise<boolean>;

function Controller({ code, token, view, skew, refresh, onLeft }: { code: string; token: string; view: RoomView; skew: number; refresh: () => Promise<void>; onLeft: () => void }) {
  usePresence(code, token, true);
  const [profile, setProfile] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const run: Run = async (a) => {
    setPending(true);
    setErr(null);
    try {
      await actRoom(code, token, a);
      await refresh();
      return true;
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Algo ha fallado.");
      await refresh();
      return false;
    } finally {
      setPending(false);
    }
  };
  if (view.you.kind !== "player") return null;
  const me = view.you;
  const coop = !!view.coop;
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 p-4">
      <GameAudio view={view} skew={skew} role="mando" />
      <header className="flex items-center justify-between gap-3">
        <span className="display text-2xl" style={{ color: coop ? FACE_VAR[faceOfTeam(me.team)] : TEAM_VAR[me.team] }}>
          {coop ? `Cara ${faceOfTeam(me.team)} · ${me.role === "jefe" ? "Jefe" : "Apoyo"}` : `${TEAM_NAME[me.team]} · ${me.role === "jefe" ? "Jefe" : "Agente"}`}
        </span>
        <span className="flex items-center gap-3 text-sm text-muted">Sala {code}
          <SoundBar compact />
          <button className="btn" style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }} aria-expanded={profile} onClick={() => setProfile((x) => !x)}>Mi perfil</button>
        </span>
      </header>
      {err && <p role="alert" className="rounded-lg border border-red p-3 text-red">{err}</p>}
      {(profile || me.retired) && <ProfileCard view={view} run={run} pending={pending} onClose={() => setProfile(false)} onLeft={async () => {
        // Sin pasar por run(): al salir el token deja de valer y refrescar daría 403.
        setPending(true);
        try { await actRoom(code, token, { type: "leave" }); onLeft(); } catch (e) { setErr(e instanceof ApiError ? e.message : "No se pudo salir."); setPending(false); }
      }} />}
      {me.retired ? (
        <p className="card-panel text-center" role="status" style={{ borderColor: "var(--red)" }}>El Game Master te ha retirado de la partida. Puedes esperar a que te restaure o salir de la sala.</p>
      ) : view.game.config.physical ? (
        <PhysicalController view={view} run={run} pending={pending} code={code} />
      ) : coop ? (
        <CoopController view={view} skew={skew} run={run} pending={pending} />
      ) : view.game.phase === "lobby" ? (
        <MobileLobby view={view} run={run} pending={pending} />
      ) : (
        <MobilePlay view={view} skew={skew} run={run} pending={pending} />
      )}
      <LegalNote />
    </main>
  );
}

function MobileLobby({ view, run, pending }: { view: RoomView; run: Run; pending: boolean }) {
  const me = view.you as Extract<RoomView["you"], { kind: "player" }>;
  const cfg = view.game.config;
  const set = (patch: Partial<Config>) => run({ type: "config", config: { ...cfg, ...patch } });
  const jefe = (t: "r" | "b") => view.players.find((p) => p.team === t && p.role === "jefe");
  const ready = !!jefe("r") && !!jefe("b");
  return (
    <>
      <PlayersPanel view={view} run={run} pending={pending} color={(p) => TEAM_VAR[p.team]}
        describe={(p) => <span>{TEAM_NAME[p.team]} · {p.role === "jefe" ? "Jefe" : "Agente"}{p.host ? " · anfitrión" : ""}</span>} />

      {me.host ? (
        <section className="card-panel grid gap-4">
          <h2 className="display text-2xl">Ajustes de la partida</h2>
          <Pick label="Tablero" value={cfg.size} opts={[["5x5", "5×5 (25)"], ["4x5", "4×5 (20)"], ["4x4", "4×4 (16)"]]} onPick={(v) => set({ size: v as Config["size"] })} />
          <Pick label="Contenido" value={cfg.content} opts={[["words", "Palabras"], ["images", "Imágenes"], ["mixed", "Mixto"]]} onPick={(v) => set({ content: v as Config["content"] })} />
          {cfg.content !== "images" && <Pick label="Pack de palabras" value={cfg.pack} opts={PACKS.map((p) => [p.id, p.name] as [string, string])} onPick={(v) => set({ pack: v })} />}
          <Pick label="La pista" value={cfg.clueMode} opts={[["typed", "Se escribe en el móvil"], ["voice", "Se dice en voz alta"]]} onPick={(v) => set({ clueMode: v as Config["clueMode"] })} />
          <Pick label="Reloj por turno" value={String(cfg.turnSeconds)} opts={[["0", "Sin reloj"], ["60", "60 s"], ["90", "90 s"], ["120", "120 s"]]} onPick={(v) => set({ turnSeconds: Number(v) as Config["turnSeconds"] })} />
          {!ready && <p className="text-sm text-muted" role="status">Falta un jefe de espías en {!jefe("r") ? "el equipo rojo" : "el equipo azul"}.</p>}
          <button className="btn btn-primary" disabled={!ready || pending} onClick={() => run({ type: "start" })}>{pending ? "Un momento…" : "Empezar partida"}</button>
        </section>
      ) : (
        <p className="pulse text-center text-muted" role="status">Esperando a que el anfitrión empiece la partida…</p>
      )}
    </>
  );
}

function Pick({ label, value, opts, onPick }: { label: string; value: string; opts: [string, string][]; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm text-muted">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {opts.map(([v, t]) => (
          <button key={v} type="button" className="btn" aria-pressed={value === v} onClick={() => onPick(v)}
            style={{ minHeight: 40, padding: "0 14px", fontSize: 14, background: value === v ? "var(--ink)" : undefined, color: value === v ? "var(--bg)" : undefined }}>
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function MobilePlay({ view, skew, run, pending }: { view: RoomView; skew: number; run: Run; pending: boolean }) {
  const me = view.you as Extract<RoomView["you"], { kind: "player" }>;
  const g = view.game;
  const left = useCountdown(g.phase === "playing" ? g.turnEnd : null, skew);
  const [word, setWord] = useState("");
  const [n, setN] = useState(1);
  const isJefe = me.role === "jefe";
  const myTurn = g.turn === me.team;
  const canDrive = me.host || (isJefe && myTurn);
  const needClue = g.phase === "playing" && !g.clue;
  const typed = g.config.clueMode === "typed";
  const turnColor = TEAM_VAR[g.turn];

  return (
    <>
      <div className="card-panel flex flex-wrap items-center gap-3" style={{ borderColor: g.over ? "var(--line)" : turnColor }} aria-live="polite">
        {g.over ? (
          <span className="display text-3xl" style={{ color: TEAM_VAR[g.over.win] }}>Gana {TEAM_NAME[g.over.win]}</span>
        ) : (
          <span className="display text-2xl" style={{ color: turnColor }}>Turno {TEAM_NAME[g.turn]}</span>
        )}
        {g.clue && <span className="text-lg font-bold">«{g.clue.word}» · {g.clue.n === 99 ? "∞" : g.clue.n}{g.guesses !== null && ` (${g.guesses})`}</span>}
        {left !== null && <span className="display ml-auto text-2xl" style={{ color: left <= 10 ? "var(--red)" : undefined }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
      </div>

      {needClue && canDrive && typed && (
        <form className="card-panel grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await run({ type: "giveClue", word: word.trim(), n })) setWord(""); }}>
          <label htmlFor="clue" className="text-muted">Tu pista (una palabra) y cuántas cartas</label>
          <input id="clue" className="input" value={word} maxLength={40} onChange={(e) => setWord(e.target.value)} autoComplete="off" required />
          <div className="flex items-center gap-3">
            <button type="button" className="btn" aria-label="Menos" onClick={() => setN((x) => Math.max(0, x - 1))}>−</button>
            <span className="display w-14 text-center text-4xl" aria-live="polite">{n === 99 ? "∞" : n}</span>
            <button type="button" className="btn" aria-label="Más" onClick={() => setN((x) => (x >= 9 ? 9 : x + 1))}>+</button>
            <button type="button" className="btn" aria-pressed={n === 99} onClick={() => setN(n === 99 ? 1 : 99)}>Ilimitadas</button>
          </div>
          <button className="btn btn-primary" disabled={pending || !word.trim()}>Dar pista</button>
        </form>
      )}
      {needClue && !canDrive && !g.over && <p className="pulse text-center text-muted" role="status">El jefe {TEAM_NAME[g.turn].toLowerCase()} prepara la pista…</p>}
      {needClue && canDrive && !typed && (
        <div className="card-panel grid gap-3">
          <p>Di la pista en voz alta. Cuando los agentes elijan una carta, tócala aquí. Al terminar, pulsa «Pasar turno».</p>
        </div>
      )}

      {isJefe && !g.over && <p className="text-sm text-muted">Ves la clave: el borde de color de cada carta es su identidad. No la enseñes.</p>}
      <Board cards={g.cards} cols={colsOf(g.config.size)} showKey={isJefe} onPick={canDrive && !g.over && (g.clue || !typed) ? (i) => void run({ type: "reveal", index: i }) : undefined} disabled={pending} />

      <div className="flex flex-wrap gap-3">
        {canDrive && !g.over && <button className="btn" disabled={pending} onClick={() => run({ type: "pass" })}>Pasar turno</button>}
        {me.host && g.canUndo && <button className="btn" disabled={pending} onClick={() => run({ type: "undo" })}>↶ Deshacer</button>}
        {me.host && g.over && <button className="btn btn-primary" disabled={pending} onClick={() => run({ type: "restart" })}>Otra partida</button>}
      </div>
      <p className="text-sm text-muted">Quedan: <b style={{ color: "var(--red)" }}>{g.left.r}</b> rojos · <b style={{ color: "var(--blue)" }}>{g.left.b}</b> azules</p>
    </>
  );
}
