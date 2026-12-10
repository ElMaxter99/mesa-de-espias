"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ENCUADRE_INICIAL, siguienteEncuadre, type Encuadre } from "@/lib/vision/encuadre";
import { readKeyCard, rotateGrid, SIZES, type Cell, type Img, type KeyReading, type Size } from "@/lib/vision/keycard";

const COL: Record<Cell, string> = { r: "var(--red)", b: "var(--blue)", n: "var(--civil)", k: "#000" };
const NAME: Record<Cell, string> = { r: "rojo", b: "azul", n: "civil", k: "asesino" };
const ORDER: Cell[] = ["r", "b", "n", "k"];
type Step = "captura" | "leyendo" | "confirmar" | "error" | "permiso" | "hecho";

function countsOf(g: Cell[]) {
  const c = { r: 0, b: 0, n: 0, k: 0 };
  g.forEach((x) => c[x]++);
  return c;
}
const sizeOf = (cols: number, rows: number): Size | null => (["5x5", "4x5", "4x4"] as Size[]).find((s) => SIZES[s].cols * SIZES[s].rows === cols * rows) ?? null;
function validOf(c: ReturnType<typeof countsOf>, size: Size | null) {
  if (!size) return false;
  const L = SIZES[size];
  return c.k === L.assassin && c.n === L.civil && c.r + c.b === L.starter + L.other && (c.r === L.starter || c.b === L.starter) && (c.r === L.other || c.b === L.other);
}
/** Foto → RGBA (máx. 1600 px) sin salir del móvil. */
async function toImg(src: CanvasImageSource, w: number, h: number, max = 1600): Promise<Img> {
  const s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height);
  return { width: c.width, height: c.height, data: d.data };
}

function Tiles({ grid, cols, doubtful = [], onPick, size = 300 }: { grid: Cell[]; cols: number; doubtful?: number[]; onPick?: (i: number) => void; size?: number }) {
  return (
    <div role="grid" aria-label="Clave leída" style={{ display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, gridTemplateRows: `repeat(${grid.length / cols},1fr)`, gap: 6, width: size, maxWidth: "100%", aspectRatio: `${cols} / ${grid.length / cols}` }}>
      {grid.map((c, i) => {
        const d = doubtful.includes(i);
        return (
          <button key={i} type="button" role="gridcell" disabled={!onPick} onClick={() => onPick?.(i)}
            aria-label={`Casilla ${i + 1}: ${NAME[c]}${d ? ", dudosa" : ""}. Toca para cambiar`}
            style={{ background: COL[c], border: 0, borderRadius: 6, outline: d ? "3px dashed #f6c453" : undefined, outlineOffset: 2, color: "#101318", fontWeight: 800, fontSize: 18, cursor: onPick ? "pointer" : "default", transition: "background 150ms ease-out" }}>
            {d ? "?" : ""}
          </button>
        );
      })}
    </div>
  );
}

export type ClaveFotoProps = {
  /** Dentro del flujo de una partida: «Usar esta clave y seguir» entrega la clave en vez de guardarla en el móvil. */
  onUse?: (r: { grid: Cell[]; start: "r" | "b" }) => void;
  /** Dentro del flujo, «Atrás» vuelve al paso anterior (en la ruta suelta es «Cancelar» → inicio). */
  onBack?: () => void;
  embedded?: boolean;
  stepLabel?: string;
};

export function ClaveFoto({ onUse, onBack, embedded = false, stepLabel }: ClaveFotoProps = {}) {
  const [step, setStep] = useState<Step>("captura");
  const [grid, setGrid] = useState<Cell[]>([]);
  const [isManual, setIsManual] = useState(false);
  const [dims, setDims] = useState({ cols: 5, rows: 5 });
  const [doubtful, setDoubtful] = useState<number[]>([]);
  const [msg, setMsg] = useState<string[]>([]);
  const [enc, setEnc] = useState<Encuadre>(ENCUADRE_INICIAL);
  const [vdim, setVdim] = useState({ w: 4, h: 3 });
  const framed = enc.fase === "encuadrada";
  const [progress, setProgress] = useState(0);
  const [camOk, setCamOk] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const stop = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCamOk(false); }, []);
  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) { setStep("permiso"); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1600 } }, audio: false });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      setCamOk(true);
    } catch { setStep("permiso"); }
  }, []);
  useEffect(() => { if (step === "captura") void start(); return stop; }, [step, start, stop]);

  // Guías en directo (V-45 a V-47): lectura ligera ~4 veces por segundo; el borde detectado se dibuja sobre el vídeo.
  useEffect(() => {
    if (step !== "captura" || !camOk) { setEnc(ENCUADRE_INICIAL); return; }
    let busy = false;
    const t = window.setInterval(async () => {
      const v = video.current;
      if (busy || !v || !v.videoWidth) return;
      busy = true;
      try {
        const img = await toImg(v, v.videoWidth, v.videoHeight, 480);
        const r = readKeyCard(img);
        const k = v.videoWidth / img.width; // del fotograma reducido a píxeles del vídeo
        setVdim({ w: v.videoWidth, h: v.videoHeight });
        setEnc((s) => siguienteEncuadre(s, { corners: r.corners.map(([x, y]) => [x * k, y * k] as [number, number]), ok: r.ok }));
      } catch { setEnc((s) => siguienteEncuadre(s, { corners: [], ok: false })); }
      busy = false;
    }, 250);
    return () => window.clearInterval(t);
  }, [step, camOk]);

  /** Lee una foto ya volcada a píxeles. Importante: el fotograma de la cámara se copia ANTES de parar la cámara (al pararla, Safari de iPhone vacía el <video> y la lectura veía una imagen en blanco). */
  async function analyze(img: Img) {
    stop();
    setStep("leyendo"); setProgress(10);
    await new Promise((r) => setTimeout(r, 30));
    try {
      setProgress(45);
      await new Promise((r) => setTimeout(r, 30));
      const r: KeyReading = readKeyCard(img); setProgress(100);
      if (!r.corners.length) { setMsg(r.problems); setStep("error"); return; }
      setIsManual(false); setGrid(r.grid); setDims({ cols: r.cols, rows: r.rows }); setDoubtful(r.doubtful); setMsg(r.problems); setStep("confirmar");
    } catch { setMsg(["No se pudo leer la foto. Prueba con otra."]); setStep("error"); }
  }
  async function shoot() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const img = await toImg(v, v.videoWidth, v.videoHeight); // antes de stop()
    await analyze(img);
  }
  async function fromFile(f: File | undefined) {
    if (!f) return;
    try {
      // imageOrientation "from-image": respeta el EXIF (las fotos de iPhone en vertical traen la orientación en los metadatos).
      const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
      await analyze(await toImg(bmp, bmp.width, bmp.height));
    } catch { setMsg(["No se pudo abrir esa imagen."]); setStep("error"); }
  }

  const counts = countsOf(grid);
  const size = sizeOf(dims.cols, dims.rows);
  const L = size ? SIZES[size] : null;
  const valid = grid.length > 0 && validOf(counts, size);
  const startTeam = L ? (counts.r === L.starter ? "rojo" : counts.b === L.starter ? "azul" : null) : null;
  const manual = (sz: Size) => { setDims({ cols: SIZES[sz].cols, rows: SIZES[sz].rows }); setGrid(Array(SIZES[sz].cols * SIZES[sz].rows).fill("n")); setDoubtful([]); };
  const pick = (i: number) => { setGrid((g) => g.map((c, j) => (j === i ? ORDER[(ORDER.indexOf(c) + 1) % 4] : c))); setDoubtful((d) => d.filter((x) => x !== i)); };
  const C = enc.fase === "encuadrada" ? "var(--ok)" : enc.fase === "ajustando" ? "#e8b94a" : "var(--ink)";
  const hiddenFile = <input ref={file} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Elegir una foto de la carta" onChange={(e) => void fromFile(e.target.files?.[0])} />;

  if (step === "captura" || step === "permiso")
    return (
      <div className="flex min-h-[100dvh] flex-col" style={{ background: "#05060a" }}>
        <div className="flex justify-between p-4 text-sm text-muted">{embedded ? (onBack ? <button onClick={onBack}>Atrás</button> : <span style={{ width: 50 }} />) : <Link href="/">Cancelar</Link>}<span>Carta clave</span><span style={{ minWidth: 50, textAlign: "right" }}>{stepLabel ?? ""}</span></div>
        <div className="relative mx-7 flex-1">
          {step === "captura" ? (
            <>
              <div className="relative mx-auto mt-6" style={{ aspectRatio: "1 / 1", maxWidth: 420, borderRadius: 6, overflow: "hidden", background: "#12151b" }}>
                <video ref={video} playsInline muted aria-label="Vista de la cámara" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <svg viewBox={`0 0 ${vdim.w} ${vdim.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                  {enc.poligono.length === 4 ? (
                    <polygon data-testid="borde-carta" data-fase={enc.fase} points={enc.poligono.map((p) => p.join(",")).join(" ")} fill={enc.fase === "encuadrada" ? "rgba(95,179,122,.12)" : "rgba(232,185,74,.10)"} stroke={C} strokeWidth={Math.max(vdim.w, vdim.h) / 150} strokeLinejoin="round" />
                  ) : (
                    <rect className="marco-busca" x={vdim.w * 0.12} y={vdim.h * 0.16} width={vdim.w * 0.76} height={vdim.h * 0.68} rx={vdim.w / 40} fill="none" stroke="#f1ead8" strokeWidth={Math.max(vdim.w, vdim.h) / 200} strokeDasharray="14 10" />
                  )}
                </svg>
              </div>
              <p className="mt-4 text-center" role="status" aria-live="polite">
                <span data-testid="chip-encuadre" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold" style={{ background: "rgba(16,19,24,.86)", border: `1px solid ${C}`, color: C }}>
                  <span className="chip-punto" style={{ width: 8, height: 8, borderRadius: "50%", background: C }} />
                  {enc.fase === "encuadrada" ? "Carta encuadrada" : enc.fase === "ajustando" ? "Ajustando la carta…" : "Buscando la carta…"}
                </span>
              </p>
              <p className="mt-2 text-center text-sm text-muted">{enc.fase === "encuadrada" ? "Ya puedes disparar. Mantén quieto un segundo." : enc.fase === "ajustando" ? "Casi. Mantén el móvil quieto." : "Pon la carta dentro del marco. Que se vea entera, con luz."}</p>
              <p className="mt-4 text-center leading-relaxed">Pon la carta <b>plana</b>, sobre un fondo liso, con luz pareja. Puede ir girada: la app la endereza sola.</p>
              <p className="mt-3 text-center text-sm text-muted">La foto se lee en tu móvil y no se envía a ningún sitio.</p>
            </>
          ) : (
            <div className="card-panel mt-8 grid gap-3 text-center" style={{ borderColor: "#ff8f86" }} role="alert">
              <p className="display text-3xl" style={{ color: "#ff8f86" }}>No puedo usar la cámara</p>
              <p className="text-muted">Permite el acceso a la cámara en el navegador, o elige una foto que ya tengas.</p>
              <button className="btn" onClick={() => setStep("captura")}>Volver a intentarlo</button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between px-7 pb-9 pt-5">
          <button className="btn" style={{ width: 52, height: 52, padding: 0 }} aria-label="Galería" onClick={() => file.current?.click()}>🖼</button>
          <button className="btn" disabled={!camOk} aria-label="Hacer foto" onClick={() => void shoot()} style={{ width: 76, height: 76, borderRadius: "50%", border: "5px solid var(--ink)", background: "var(--ink)", padding: 0 }} />
          <span style={{ width: 52 }} />
        </div>
        {hiddenFile}
      </div>
    );

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[460px] flex-col gap-4 p-5">
      {step === "leyendo" && (
        <div className="grid gap-4 pt-10" role="status" aria-live="polite">
          <div className="skeleton" style={{ aspectRatio: "1 / 1", width: "100%" }} />
          <p className="font-semibold">Leyendo la carta…</p>
          <div style={{ height: 8, borderRadius: 99, background: "var(--surface)" }}><div style={{ width: `${progress}%`, height: "100%", borderRadius: 99, background: "var(--ink)", transition: "width 200ms ease-out" }} /></div>
          <p className="text-sm text-muted">{progress < 40 ? "Buscando la carta" : "Leyendo colores"} · {progress} %</p>
        </div>
      )}
      {step === "error" && (
        <div className="grid gap-4 pt-10">
          <div className="card-panel grid gap-3" style={{ borderColor: "#ff8f86" }} role="alert">
            <p className="display text-3xl" style={{ color: "#ff8f86" }}>No he encontrado la carta</p>
            <p className="text-muted">{msg[0] ?? "Prueba con más luz, sin reflejos y de frente."}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setStep("captura")}>Hacer otra foto</button>
          <button className="btn" onClick={() => { manual("5x5"); setIsManual(true); setStep("confirmar"); }}>Introducir la clave a mano</button>
          {hiddenFile}
        </div>
      )}
      {step === "confirmar" && (
        <>
          <div className="flex justify-between text-sm text-muted"><button onClick={() => setStep("captura")}>‹ Repetir foto</button><span>{stepLabel ?? "Paso 2 de 2"}</span></div>
          <h1 className="display text-4xl">Revisa la clave</h1>
          <p className="text-sm leading-relaxed text-muted">Así he leído la carta. Toca una casilla para cambiarle el color; las marcadas con ? son las que dudo.</p>
          <div className="card-panel mx-auto" style={{ padding: 12 }}><Tiles grid={grid} cols={dims.cols} doubtful={doubtful} onPick={pick} /></div>
          <div className="flex justify-center gap-3">
            <button className="btn" onClick={() => { setGrid((g) => rotateGrid(g, dims.cols, dims.rows, 1)); setDoubtful([]); setDims((d) => ({ cols: d.rows, rows: d.cols })); }}>↻ Girar 90°</button>
            <button className="btn" onClick={() => { setGrid((g) => rotateGrid(g, dims.cols, dims.rows, 2)); setDoubtful([]); }}>⇅ Dar la vuelta</button>
          </div>
          <p className="text-center text-sm text-muted">Pon la clave como tu tablero: en las cartas de imagen, la esquina crema marca el lado de arriba.</p>
          {isManual && <div className="flex justify-center gap-2 text-sm" role="group" aria-label="Tamaño del tablero">
            {(["5x5", "4x5", "4x4"] as Size[]).map((sz) => (
              <button key={sz} type="button" className="btn" aria-pressed={size === sz} style={{ minHeight: 34, padding: "0 12px", borderColor: size === sz ? "var(--ink)" : undefined }} onClick={() => size !== sz && manual(sz)}>{SIZES[sz].rows}×{SIZES[sz].cols}</button>
            ))}
          </div>}
          <div className="flex flex-wrap justify-center gap-2 text-sm" aria-label="Recuento">
            {(["r", "b", "n", "k"] as Cell[]).map((c) => (
              <span key={c} className="inline-flex items-center gap-2 rounded-full px-3 py-1" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
                <i style={{ width: 12, height: 12, borderRadius: 3, background: COL[c], border: c === "k" ? "1px solid var(--line)" : 0, display: "inline-block" }} />
                {counts[c]} {c === "r" ? "rojos" : c === "b" ? "azules" : c === "n" ? "civiles" : "asesino"}
              </span>
            ))}
          </div>
          <p className="text-center text-sm" aria-live="polite" style={{ color: valid ? "var(--ok)" : "#f6c453" }}>
            {valid ? `✓ Recuento correcto · empieza el equipo ${startTeam}` : `Debería haber ${L?.starter ?? 9} y ${L?.other ?? 8} agentes, ${L?.civil ?? 7} civiles y ${L?.assassin ?? 1} asesino. Revisa las casillas.`}
          </p>
          <div className="flex-1" />
          <button className="btn btn-primary" disabled={!valid} onClick={() => {
            const start = startTeam === "rojo" ? "r" : "b";
            if (onUse) { onUse({ grid, start }); return; }
            try { sessionStorage.setItem("mesa.claveFoto", JSON.stringify({ grid, start })); } catch {}
            setStep("hecho");
          }}>{onUse ? "Usar esta clave y seguir" : "Usar esta clave"}</button>
          <button className="btn" onClick={() => setStep("captura")}>Repetir foto</button>
        </>
      )}
      {step === "hecho" && (
        <div className="grid gap-4 pt-10">
          <div className="pop card-panel grid gap-3" style={{ borderColor: "var(--ok)" }} role="status">
            <p className="display text-3xl" style={{ color: "var(--ok)" }}>✓ Clave guardada en este móvil</p>
            <div className="mx-auto"><Tiles grid={grid} cols={dims.cols} size={220} /></div>
            <p className="text-sm text-muted">Empieza el equipo {startTeam}. De momento la clave solo queda guardada aquí; usarla dentro de una sala llega con el modo de juego con tablero físico.</p>
          </div>
          <Link className="btn btn-primary" href="/">Volver al inicio</Link>
          <button className="btn" onClick={() => setStep("captura")}>Leer otra carta</button>
        </div>
      )}
    </main>
  );
}
