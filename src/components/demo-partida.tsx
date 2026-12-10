"use client";
import { useRef, useState } from "react";
import { readKeyCard, rotateGrid, type Cell, type Img } from "@/lib/vision/keycard";
import { claveEjemplo, deshacer, destapar, etiqueta, NOMBRE, nuevaDemo, pasar, quedan, validarClave, type Demo, type Equipo } from "@/lib/demo/partida-demo";

const COL: Record<Cell, string> = { r: "#c8362e", b: "#2f6fd0", n: "#c9b88f", k: "#000" };
const ICO: Record<Cell, string> = { r: "●", b: "▲", n: "◼", k: "✕" };
const TXT: Record<Equipo, string> = { r: "#ff8f86", b: "#7fb0ff" };

/** Fotos de cada carta en orden de lectura (A1 primero), una por casilla. */
export interface Fotos { urls: string[]; cols: number; filas: number }

async function aImg(f: File): Promise<Img> {
  const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(bmp, 0, 0, c.width, c.height);
  return { width: c.width, height: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
}

/** Cuadrícula de cartas recortadas (V-63 y V-65). `destapadas`/`clave` pintan el color encima. */
export function Rejilla({ fotos, d, onPick, ancho = 340 }: { fotos: Fotos; d?: Demo; onPick?: (i: number) => void; ancho?: number }) {
  return (
    <div role="grid" aria-label="Cartas del tablero" style={{ display: "grid", gridTemplateColumns: `repeat(${fotos.cols}, 1fr)`, gap: 6, width: ancho, maxWidth: "100%", margin: "0 auto" }}>
      {fotos.urls.map((u, i) => {
        const dest = d?.destapadas.includes(i), c = d?.clave[i];
        return (
          <button key={i} type="button" role="gridcell" data-testid="casilla" data-dest={dest ? c : ""} disabled={!onPick || !!dest || !!d?.ganador} onClick={() => onPick?.(i)}
            aria-label={`${etiqueta(i, fotos.cols)}${dest && c ? `, destapada: ${c === "r" ? "agente rojo" : c === "b" ? "agente azul" : c === "n" ? "civil" : "asesino"}` : ""}`}
            style={{ position: "relative", aspectRatio: "1 / 1", borderRadius: 8, overflow: "hidden", border: 0, padding: 0, background: "#e9e3d3", cursor: onPick && !dest ? "pointer" : "default" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            <span style={{ position: "absolute", left: 4, top: 2, fontSize: 10, fontWeight: 800, color: "#101318", background: "rgba(255,255,255,.7)", borderRadius: 4, padding: "0 3px" }}>{etiqueta(i, fotos.cols)}</span>
            {dest && c && <span style={{ position: "absolute", inset: 0, background: COL[c], opacity: 0.8, display: "grid", placeItems: "center", color: "#fff", fontSize: 24, transition: "opacity 200ms ease-out" }}>{ICO[c]}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** V-64 y V-65: elegir la clave (por foto o de ejemplo) y jugar la demo con las cartas de la foto. Todo en este móvil. */
export function DemoPartida({ fotos, onSalir }: { fotos: Fotos; onSalir: () => void }) {
  const [d, setD] = useState<Demo | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const ejemplo = claveEjemplo(fotos.filas, fotos.cols);

  function usarEjemplo() { if (ejemplo) { setErr(null); setD(nuevaDemo(ejemplo.clave, fotos.filas, fotos.cols)); } }
  async function leerClave(f: File | undefined) {
    if (!f) return;
    setLeyendo(true); setErr(null);
    await new Promise((r) => setTimeout(r, 30));
    try {
      const r = readKeyCard(await aImg(f));
      if (!r.corners.length) throw new Error(r.problems[0] ?? "No he encontrado la carta clave en la foto.");
      let { grid, cols, rows } = r;
      // La carta puede salir girada respecto al tablero: se gira hasta que las dimensiones coincidan con las del tablero.
      if (rows === fotos.cols && cols === fotos.filas) { grid = rotateGrid(grid, cols, rows, 1); [cols, rows] = [rows, cols]; }
      if (rows !== fotos.filas || cols !== fotos.cols) throw new Error(`La carta clave es de ${rows}×${cols} y el tablero de ${fotos.filas}×${fotos.cols}.`);
      validarClave(grid, rows, cols);
      setD(nuevaDemo(grid, rows, cols));
    } catch (e) { setErr(e instanceof Error ? e.message : "No se pudo leer la clave."); }
    setLeyendo(false);
  }

  if (!d) {
    // V-64
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-[460px] flex-col gap-4 p-5">
        <div className="flex justify-between text-sm text-muted"><button onClick={onSalir}>‹ Atrás</button><span>Partida de demo · 1 de 2</span></div>
        <h1 className="display text-4xl">¿Qué clave usamos?</h1>
        <p className="leading-relaxed text-muted">La clave dice qué color es cada carta. Es la que lleva el jefe de espías en su carta.</p>
        <input ref={file} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Foto de la carta clave" onChange={(e) => { void leerClave(e.target.files?.[0]); e.target.value = ""; }} />
        <button className="btn btn-primary" disabled={leyendo} onClick={() => file.current?.click()}>{leyendo ? "Leyendo la carta…" : "📷 Leer mi carta clave por foto"}</button>
        <button className="btn" disabled={leyendo || !ejemplo} onClick={usarEjemplo}>Usar una clave de ejemplo</button>
        {leyendo && <div className="skeleton" style={{ height: 8, borderRadius: 99 }} role="status" aria-label="Leyendo" />}
        {err && <div className="card-panel" role="alert" style={{ borderColor: "#ff8f86" }}><p style={{ color: "#ff8f86" }}>{err}</p><p className="mt-1 text-sm text-muted">Prueba con otra foto o usa la clave de ejemplo.</p></div>}
        {!ejemplo && <p className="text-sm" style={{ color: "#f6c453" }}>Con {fotos.urls.length} cartas no hay clave de ejemplo: usa tu carta.</p>}
        <div className="card-panel text-sm leading-relaxed text-muted">Todo queda en este móvil. No se crea ninguna sala ni se envía nada a ningún sitio.</div>
      </main>
    );
  }
  // V-65
  const t = d.turno;
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[460px] flex-col gap-3 p-5">
      <div className="flex items-center justify-between"><button className="text-sm text-muted" onClick={onSalir}>‹ Salir</button><span className="rounded-full px-3 py-1 text-xs font-bold" style={{ border: "1px solid #f5c542", color: "#f5c542" }}>DEMO · solo en este móvil</span></div>
      <div role="group" aria-label="Marcador" className="flex items-center justify-between">
        <div style={{ color: TXT.r, fontWeight: 700 }}>● Rojo <span className="display text-3xl" data-testid="quedan-r">{quedan(d, "r")}</span></div>
        <span data-testid="turno" className="rounded-full px-3 py-1 text-sm font-bold" style={{ border: `1px solid ${d.ganador ? "var(--ok)" : TXT[t]}`, color: d.ganador ? "var(--ok)" : TXT[t] }}>{d.ganador ? `Gana el equipo ${NOMBRE[d.ganador]}` : `Turno · ${NOMBRE[t]}`}</span>
        <div style={{ color: TXT.b, fontWeight: 700 }}>▲ Azul <span className="display text-3xl" data-testid="quedan-b">{quedan(d, "b")}</span></div>
      </div>
      <div className="card-panel" style={{ padding: 12 }}><Rejilla fotos={fotos} d={d} onPick={(i) => setD((x) => (x ? destapar(x, i) : x))} /></div>
      <p className="text-center text-sm text-muted" role="status" aria-live="polite" data-testid="aviso">{d.aviso} {!d.ganador && "Toca la carta que han destapado."}</p>
      <div className="flex gap-2">
        <button className="btn flex-1" disabled={!d.historial.length} onClick={() => setD((x) => (x ? deshacer(x) : x))}>Deshacer</button>
        <button className="btn flex-1" disabled={!!d.ganador} onClick={() => setD((x) => (x ? pasar(x) : x))}>Pasar turno</button>
      </div>
      {d.ganador && <button className="btn btn-primary" onClick={() => setD(null)}>Probar otra clave</button>}
    </main>
  );
}
