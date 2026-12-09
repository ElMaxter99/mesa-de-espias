"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createCoopRoom, createRoom, deleteRoom, myRooms, saveToken, type RoomRow } from "@/lib/client/api";
import { COOP_DEFAULT } from "@/lib/rules/coop";
import { DEFAULT_CONFIG } from "@/lib/rules/reducer";
import { PACKS } from "@/lib/rules/content";
import { AppNav, Page, PHASE_CHIP, PHASE_LABEL, ago, useRequireMe } from "@/components/shell";
import { Qr } from "@/components/Qr";
import { ErrorBox, Skeleton } from "@/components/ui";
import { ClaveFoto } from "@/components/clave-foto";
import { claveKey, type ClaveGuardada } from "@/components/fisico";

type Cfg = typeof DEFAULT_CONFIG;
const STEPS = ["Contenido", "Ajustes", "Resumen"];
const STEPS_FISICO = ["Contenido", "Ajustes", "Clave", "Resumen"];

function Choice<T extends string | number>({ value, current, onPick, title, text }: { value: T; current: T; onPick: (v: T) => void; title: string; text?: string }) {
  return (
    <button type="button" role="radio" aria-checked={current === value} className="opt" onClick={() => onPick(value)}>
      <span className="mt-1 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full border-2" style={{ borderColor: current === value ? "var(--ink)" : "var(--muted)" }}>
        {current === value && <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--ink)" }} />}
      </span>
      <span><b className="text-lg">{title}</b>{text && <span className="mt-1 block text-[15px] text-muted">{text}</span>}</span>
    </button>
  );
}

export default function Nueva() {
  const router = useRouter();
  const me = useRequireMe();
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [max, setMax] = useState(5);
  const [cfg, setCfg] = useState<Cfg>(DEFAULT_CONFIG);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin), []);
  const [mode, setMode] = useState<"teams" | "coop">("teams");
  const [coop, setCoop] = useState(COOP_DEFAULT);
  const [step, setStep] = useState(0);
  const [fisico, setFisico] = useState(false);
  const [clave, setClave] = useState<ClaveGuardada | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ code: string; screenToken: string } | null>(null);
  const set = <K extends keyof Cfg>(k: K, v: Cfg[K]) => setCfg((c) => ({ ...c, [k]: v }));

  useEffect(() => { if (me) myRooms().then((r) => { setRooms(r.rooms); setMax(r.max); }).catch((e) => setError(e.message)); }, [me]);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const r = fisico ? await createRoom({ ...cfg, physical: true }) : mode === "coop" ? await createCoopRoom({ ...coop, content: cfg.content }) : await createRoom(cfg);
      saveToken("tele", r.code, r.screenToken);
      if (fisico && clave) { try { sessionStorage.setItem(claveKey(r.code), JSON.stringify(clave)); } catch {} }
      setCreated(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear la sala.");
    }
    setBusy(false);
  }
  async function replaceOldest(code: string) {
    setBusy(true);
    try {
      await deleteRoom(code);
      const r = await myRooms();
      setRooms(r.rooms);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo borrar."); }
    setBusy(false);
  }

  if (!me || (!rooms && !error)) return <Page><div className="pt-24"><Skeleton h={120} /></div></Page>;

  if (created) {
    return (
      <Page>
        <AppNav me={me} area="panel" />
        <main className="pop flex flex-col items-center gap-6 py-8 text-center">
          <span className="chip ok">Sala creada</span>
          <p className="text-muted">Los jugadores entran en esta dirección con el código</p>
          <p className="display giant-code" aria-label={`Código ${created.code.split("").join(" ")}`}>{created.code}</p>
          {origin && <Qr text={`${origin}/mando/${created.code}`} size={170} />}
          <p className="break-all text-xs text-muted">{origin}/mando/{created.code} · los jugadores pulsan «Soy jugador» o escanean el QR</p>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="btn btn-3d" style={{ padding: "0 26px" }} onClick={() => router.push(`/tele/${created.code}`)}>Abrir la tele aquí</button>
            <Link href="/vincular" className="btn btn-3d" style={{ padding: "0 26px" }}>Vincular otra pantalla</Link>
            <Link href={`/mando/${created.code}`} className="btn btn-3d blue" style={{ padding: "0 26px" }}>Gestionar desde mi móvil</Link>
          </div>
          <p className="text-sm text-muted">Se borra sola tras un tiempo sin actividad · {(rooms?.length ?? 0) + 1} de {max} salas activas</p>
        </main>
      </Page>
    );
  }

  const full = rooms && rooms.length >= max && me.role !== "super";
  if (full && rooms) {
    const oldest = [...rooms].sort((a, b) => (a.phase === "over" ? -1 : 0) - (b.phase === "over" ? -1 : 0) || a.updatedAt - b.updatedAt)[0];
    return (
      <Page>
        <AppNav me={me} area="panel" />
        <main className="flex flex-col gap-5">
          <h1 className="display text-5xl">Has llegado al límite de tu cuenta</h1>
          <div className="card-panel flex flex-col gap-3" role="alert">
            <p className="display text-3xl">Ya tienes {rooms.length} salas activas</p>
            <p className="text-muted">Para no saturar el servicio, cada Game Master puede tener {max} salas a la vez. Borra una que ya no uses o espera a que caduque.</p>
          </div>
          <div className="card-panel flex flex-wrap items-center gap-4">
            <span className="display text-4xl tracking-[0.15em]">{oldest.code}</span>
            <div className="flex-1"><span className={`chip ${PHASE_CHIP[oldest.phase]}`}>{PHASE_LABEL[oldest.phase]}</span><p className="mt-1 text-sm text-muted">{oldest.players} jugadores · {ago(oldest.updatedAt)}</p></div>
          </div>
          {error && <p role="alert" className="field-error">{error}</p>}
          <button className="btn btn-3d red w-fit" style={{ padding: "0 24px" }} disabled={busy} onClick={() => replaceOldest(oldest.code)}>
            {busy ? "Borrando…" : `Borrar ${oldest.code} y crear la nueva`}
          </button>
        </main>
      </Page>
    );
  }

  const steps = fisico ? STEPS_FISICO : STEPS;
  const kind = steps[step];
  const cards = cfg.size === "5x5" ? "5×5 (25 cartas)" : cfg.size === "4x5" ? "4×5 (20 cartas)" : "4×4 (16 cartas)";
  return (
    <Page>
      <AppNav me={me} area="panel" />
      <main className="flex flex-col gap-6">
        <ol className="flex flex-wrap items-center gap-3" aria-label="Pasos">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3" aria-current={i === step ? "step" : undefined}>
              <span className="step-dot" data-on={i === step ? 1 : undefined} data-done={i < step ? 1 : undefined}>{i < step ? "✓" : i + 1}</span>
              <span className="font-semibold" style={{ color: i === step ? "var(--ink)" : "var(--muted)" }}>{s}</span>
              {i < steps.length - 1 && <span className="h-0.5 w-10" style={{ background: "var(--line)" }} />}
            </li>
          ))}
        </ol>

        {error && <ErrorBox message={error} />}

        {kind === "Contenido" && (
          <section className="flex flex-col gap-4">
            <h1 className="display text-5xl">¿Con qué jugáis?</h1>
            <div role="radiogroup" aria-label="Tablero en pantalla o físico" className="grid gap-4 md:grid-cols-2">
              <Choice value="pantalla" current={fisico ? "fisico" : "pantalla"} onPick={() => { setFisico(false); setClave(null); }} title="Tablero en pantalla" text="La app reparte palabras o imágenes y la tele las muestra." />
              <Choice value="fisico" current={fisico ? "fisico" : "pantalla"} onPick={() => { setFisico(true); setMode("teams"); }} title="Tablero físico" text="Jugáis con vuestra caja. Fotografías la carta clave y la app lleva turnos y puntos." />
            </div>
            {!fisico && (<>
            <p className="text-muted">Elige qué aparece en las cartas del tablero.</p>
            <div role="radiogroup" aria-label="Cartas del tablero" className="grid gap-4 md:grid-cols-3">
              <Choice value="words" current={cfg.content} onPick={(v) => set("content", v)} title="Palabras" text="Palabras propias en español, por packs: Cotidiano, Aventura y Ciudad." />
              <Choice value="images" current={cfg.content} onPick={(v) => set("content", v)} title="Imágenes" text="150 ilustraciones de tinta sorprendentes y fáciles de describir." />
              <Choice value="mixed" current={cfg.content} onPick={(v) => set("content", v)} title="Mixto" text="Mitad palabras y mitad imágenes: más pistas posibles." />
            </div></>)}
          </section>
        )}

        {kind === "Ajustes" && (
          <section className="flex flex-col gap-5">
            <h1 className="display text-5xl">Ajusta la partida</h1>
            <p className="text-muted">Todo se puede cambiar antes de empezar.</p>
            {fisico ? (
              <div className="card-panel flex flex-col gap-3"><b>Reloj por turno</b>
                <div role="radiogroup" aria-label="Reloj por turno" className="grid gap-3 sm:grid-cols-4">
                  {([0, 60, 90, 120] as const).map((t) => <Choice key={t} value={t} current={cfg.turnSeconds} onPick={(v) => set("turnSeconds", v)} title={t === 0 ? "Sin" : `${t} s`} />)}
                </div></div>
            ) : (<>
            <div className="card-panel flex flex-col gap-3"><b>Modo de juego</b>
              <div role="radiogroup" aria-label="Modo de juego" className="grid gap-3 sm:grid-cols-2">
                <Choice value="teams" current={mode} onPick={setMode} title="Por equipos" text="Rojo contra azul, un jefe por equipo." />
                <Choice value="coop" current={mode} onPick={setMode} title="Cooperativo" text="Todos juntos contra los turnos. Dos jefes, cada uno ve una cara de la clave." />
              </div></div>
            {mode === "coop" ? (
              <>
                <div className="card-panel flex flex-col gap-3"><b>Turnos para encontrar a los 15 agentes</b>
                  <p className="text-sm text-muted">Cada fallo o cada «pasar» gasta un turno. Si se acaban, pasáis a muerte súbita.</p>
                  <div role="radiogroup" aria-label="Turnos" className="grid gap-3 sm:grid-cols-3">
                    {([7, 9, 11] as const).map((t) => <Choice key={t} value={t} current={coop.turns} onPick={(v) => setCoop((c) => ({ ...c, turns: v }))} title={String(t)} />)}
                  </div></div>
                <div className="card-panel flex flex-col gap-3"><b>Reloj por turno</b>
                  <div role="radiogroup" aria-label="Reloj por turno" className="grid gap-3 sm:grid-cols-4">
                    {([0, 60, 90, 120] as const).map((t) => <Choice key={t} value={t} current={coop.turnSeconds} onPick={(v) => setCoop((c) => ({ ...c, turnSeconds: v }))} title={t === 0 ? "Sin" : `${t} s`} />)}
                  </div></div>
                <div className="card-panel flex flex-col gap-3"><b>Muerte súbita</b>
                  <p className="text-sm text-muted">Al acabar los turnos, una última ronda sin pistas: un solo fallo y perdéis.</p>
                  <div role="radiogroup" aria-label="Muerte súbita" className="grid gap-3 sm:grid-cols-2">
                    <Choice value="1" current={coop.suddenDeath ? "1" : "0"} onPick={() => setCoop((c) => ({ ...c, suddenDeath: true }))} title="Activada" />
                    <Choice value="0" current={coop.suddenDeath ? "1" : "0"} onPick={() => setCoop((c) => ({ ...c, suddenDeath: false }))} title="Desactivada" />
                  </div></div>
                {cfg.content !== "images" && <div className="card-panel flex flex-col gap-3"><b>Pack de palabras</b>
                  <p className="text-sm text-muted">Tablero fijo en cooperativo: 5×5; dos claves de 9 agentes y 3 asesinos cada una.</p>
                  <div role="radiogroup" aria-label="Pack de palabras" className="grid gap-3 sm:grid-cols-3">
                    {PACKS.map((p) => <Choice key={p.id} value={p.id} current={coop.pack} onPick={(v) => setCoop((c) => ({ ...c, pack: v }))} title={p.name} />)}
                  </div></div>}
                {cfg.content === "images" && <div className="card-panel"><b>Contenido</b><p className="text-sm text-muted">Imágenes en las 25 cartas (5×5). Para cambiarlo, vuelve al paso 1.</p></div>}
              </>
            ) : (<>
            <div className="card-panel flex flex-col gap-3"><b>Tablero</b>
              <div role="radiogroup" aria-label="Tablero" className="grid gap-3 sm:grid-cols-3">
                <Choice value="5x5" current={cfg.size} onPick={(v) => set("size", v)} title="5×5" />
                <Choice value="4x5" current={cfg.size} onPick={(v) => set("size", v)} title="4×5" />
                <Choice value="4x4" current={cfg.size} onPick={(v) => set("size", v)} title="4×4" />
              </div></div>
            {cfg.content !== "images" && (
              <div className="card-panel flex flex-col gap-3"><b>Pack de palabras</b>
                <div role="radiogroup" aria-label="Pack de palabras" className="grid gap-3 sm:grid-cols-3">
                  {PACKS.map((p) => <Choice key={p.id} value={p.id} current={cfg.pack} onPick={(v) => set("pack", v)} title={p.name} />)}
                </div></div>
            )}
            <div className="card-panel flex flex-col gap-3"><b>La pista</b>
              <div role="radiogroup" aria-label="La pista" className="grid gap-3 sm:grid-cols-2">
                <Choice value="typed" current={cfg.clueMode} onPick={(v) => set("clueMode", v)} title="Se escribe en el móvil" text="El jefe teclea la pista y se cuentan los intentos solos." />
                <Choice value="voice" current={cfg.clueMode} onPick={(v) => set("clueMode", v)} title="Se dice en voz alta" text="Sin límite automático: el jefe pulsa «Pasar turno»." />
              </div></div>
            <div className="card-panel flex flex-col gap-3"><b>Reloj por turno</b>
              <div role="radiogroup" aria-label="Reloj por turno" className="grid gap-3 sm:grid-cols-4">
                {([0, 60, 90, 120] as const).map((t) => <Choice key={t} value={t} current={cfg.turnSeconds} onPick={(v) => set("turnSeconds", v)} title={t === 0 ? "Sin" : `${t} s`} />)}
              </div></div>
            </>)}
            </>)}
          </section>
        )}

        {kind === "Clave" && (
          <section className="flex flex-col gap-3">
            {clave ? (
              <div className="pop card-panel flex flex-col gap-3" role="status" style={{ borderColor: "var(--ok)" }}>
                <p className="display text-3xl" style={{ color: "var(--ok)" }}>✓ Clave leída</p>
                <p className="text-muted">Empieza el equipo {clave.start === "r" ? "rojo" : "azul"} · {clave.key.length} cartas. La tele nunca recibe la clave.</p>
                <div className="flex gap-3"><button className="btn" onClick={() => setClave(null)}>Leer otra carta</button><button className="btn btn-3d" style={{ padding: "0 24px" }} onClick={() => setStep(step + 1)}>Seguir</button></div>
              </div>
            ) : (
              <ClaveFoto embedded stepLabel={`Paso ${step + 1} de ${steps.length}`} onBack={() => setStep(step - 1)} onUse={(r) => { setClave({ key: r.grid as ClaveGuardada["key"], start: r.start }); }} />
            )}
          </section>
        )}

        {kind === "Resumen" && (
          <section className="flex flex-col gap-5">
            <h1 className="display text-5xl">Todo listo</h1>
            <p className="text-muted">Revisa y crea la sala. Te daremos el código para la tele.</p>
            <div className="card-panel">
              <dl className="grid grid-cols-[140px_1fr] gap-y-2">
                <dt className="text-muted">Modo</dt><dd>{fisico ? "Tablero físico" : mode === "coop" ? "Cooperativo" : "Por equipos"}</dd>
                {fisico ? (
                  <>
                    <dt className="text-muted">Clave</dt><dd>{clave ? `Leída · empieza el equipo ${clave.start === "r" ? "rojo" : "azul"}` : "Sin leer"}</dd>
                    <dt className="text-muted">Reloj</dt><dd>{cfg.turnSeconds === 0 ? "Sin reloj" : `${cfg.turnSeconds} s por turno`}</dd>
                  </>
                ) : mode === "coop" ? (
                  <>
                    <dt className="text-muted">Contenido</dt><dd>{cfg.content === "images" ? "Imágenes" : cfg.content === "mixed" ? "Mixto" : "Palabras"}{cfg.content !== "images" && ` · pack ${PACKS.find((p) => p.id === coop.pack)?.name}`} · 5×5 (25 cartas)</dd>
                    <dt className="text-muted">Turnos</dt><dd>{coop.turns}{coop.suddenDeath ? " + muerte súbita" : " (sin muerte súbita)"}</dd>
                    <dt className="text-muted">Reloj</dt><dd>{coop.turnSeconds === 0 ? "Sin reloj" : `${coop.turnSeconds} s por turno`}</dd>
                  </>
                ) : (
                  <>
                    <dt className="text-muted">Contenido</dt><dd>{cfg.content === "images" ? "Imágenes" : cfg.content === "mixed" ? `Mixto · pack ${PACKS.find((p) => p.id === cfg.pack)?.name}` : `Palabras · pack ${PACKS.find((p) => p.id === cfg.pack)?.name}`}</dd>
                    <dt className="text-muted">Tablero</dt><dd>{cards}</dd>
                    <dt className="text-muted">Pista</dt><dd>{cfg.clueMode === "typed" ? "Escrita en el móvil" : "Dicha en voz alta"}</dd>
                    <dt className="text-muted">Reloj</dt><dd>{cfg.turnSeconds === 0 ? "Sin reloj" : `${cfg.turnSeconds} s por turno`}</dd>
                  </>
                )}
                <dt className="text-muted">Game Master</dt><dd>{me.name}</dd>
              </dl>
            </div>
            <div className="card-panel"><b>Qué pasará</b>
              <ol className="mt-2 list-decimal pl-5 text-muted">
                <li>Se crea la sala con un código de 4 letras.</li>
                <li>Abres la tele en esta pantalla.</li>
                <li>Los jugadores entran con el código, sin cuenta.</li>
                <li>Tú empiezas la partida desde tu móvil.</li>
              </ol></div>
          </section>
        )}

        {kind !== "Clave" && (
        <footer className="flex items-center justify-between border-t border-[color:var(--line)] pt-4">
          {step > 0 ? <button className="btn" onClick={() => setStep(step - 1)} disabled={busy}>Atrás</button> : <Link href="/panel" className="btn">Cancelar</Link>}
          <span className="text-muted">Paso {step + 1} de {steps.length}</span>
          {step < steps.length - 1
            ? <button className="btn btn-3d" style={{ padding: "0 24px" }} onClick={() => setStep(step + 1)}>Siguiente: {steps[step + 1].toLowerCase()}</button>
            : <button className="btn btn-3d" style={{ padding: "0 24px" }} onClick={create} disabled={busy || (fisico && !clave)}>{busy ? "Creando sala…" : "Crear sala"}</button>}
        </footer>)}
      </main>
    </Page>
  );
}
