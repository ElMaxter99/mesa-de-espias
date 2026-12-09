"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Img } from "@/lib/vision/keycard";
import { readBoard, type LecturaTablero } from "@/lib/vision/tablero";

type Estado = { fase: "vacio" } | { fase: "leyendo" } | { fase: "error"; msg: string } | { fase: "listo"; r: LecturaTablero; bmp: ImageBitmap; img: Img; ms: number };

async function aImg(bmp: ImageBitmap): Promise<Img> {
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(bmp, 0, 0, c.width, c.height);
  return { width: c.width, height: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
}

/** Dibuja la foto (reducida a la que se lee) con las cartas numeradas en orden de lectura; con `giro` la enseña ya girada. */
function pintar(canvas: HTMLCanvasElement, bmp: ImageBitmap, img: Img, r: LecturaTablero, giro: number) {
  const W = img.width, H = img.height, q = giro % 4;
  const portrait = q % 2 === 1;
  canvas.width = portrait ? H : W; canvas.height = portrait ? W : H;
  const x = canvas.getContext("2d")!;
  x.save();
  // Giro horario de q cuartos alrededor del centro.
  x.translate(canvas.width / 2, canvas.height / 2); x.rotate((q * Math.PI) / 2); x.drawImage(bmp, -W / 2, -H / 2, W, H);
  x.restore();
  r.cartas.forEach((c, i) => {
    x.save();
    x.translate(canvas.width / 2, canvas.height / 2); x.rotate((q * Math.PI) / 2); x.translate(-W / 2, -H / 2);
    const marcaOk = c.esquina === (["tl", "bl", "br", "tr"] as const)[r.giro];
    x.lineWidth = Math.max(3, W / 160); x.strokeStyle = marcaOk ? "#5fb37a" : c.esquina ? "#c8362e" : "#e8b94a";
    x.strokeRect(c.x - c.lado / 2, c.y - c.lado / 2, c.lado, c.lado);
    x.restore();
    // Número en el marco ya girado (derecho).
    const cx = c.x - W / 2, cy = c.y - H / 2, cs = Math.cos((q * Math.PI) / 2), sn = Math.sin((q * Math.PI) / 2);
    const nx = canvas.width / 2 + cx * cs - cy * sn, ny = canvas.height / 2 + cx * sn + cy * cs;
    x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 4; x.font = `bold ${Math.round(c.lado / 3)}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    const t = String(r.orden.indexOf(i) + 1); x.strokeText(t, nx, ny); x.fillText(t, nx, ny);
  });
}

/** Ruta de prueba: sube o haz una foto del tablero de imágenes y comprueba qué cartas, qué orden y qué giro detecta el lector (todo en el móvil). */
export function TableroFoto() {
  const [st, setSt] = useState<Estado>({ fase: "vacio" });
  const [girada, setGirada] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);

  async function leer(f: File | undefined) {
    if (!f) return;
    setSt({ fase: "leyendo" }); setGirada(false);
    await new Promise((r) => setTimeout(r, 30));
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
      const img = await aImg(bmp);
      const t0 = performance.now();
      const r = readBoard(img);
      setSt({ fase: "listo", r, bmp, img, ms: Math.round(performance.now() - t0) });
    } catch { setSt({ fase: "error", msg: "No se pudo abrir esa imagen. Prueba con otra." }); }
  }
  useEffect(() => { if (st.fase === "listo" && cv.current) pintar(cv.current, st.bmp, st.img, st.r, girada ? st.r.giro : 0); }, [st, girada]);

  const input = <input ref={file} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Elegir o hacer una foto del tablero" onChange={(e) => { void leer(e.target.files?.[0]); e.target.value = ""; }} />;
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[460px] flex-col gap-4 p-5">
      <div className="flex justify-between text-sm text-muted"><Link href="/">‹ Inicio</Link><span>Ruta de prueba</span></div>
      <h1 className="display text-4xl">Tablero de imágenes</h1>
      <p className="text-sm leading-relaxed text-muted">Pon las cartas en rejilla, separadas, con luz pareja y todas a la vista. La foto se lee en tu móvil y no se envía a ningún sitio. Esto solo comprueba la detección: aún no reconoce qué imagen es cada carta.</p>
      {input}
      <button className="btn btn-primary" onClick={() => file.current?.click()}>{st.fase === "vacio" ? "Hacer o elegir una foto" : "Probar otra foto"}</button>

      {st.fase === "leyendo" && (
        <div className="grid gap-3" role="status" aria-live="polite"><div className="skeleton" style={{ aspectRatio: "3 / 4", width: "100%" }} /><p className="font-semibold">Buscando las cartas…</p></div>
      )}
      {st.fase === "error" && <div className="card-panel" role="alert" style={{ borderColor: "#ff8f86" }}><p style={{ color: "#ff8f86" }}>{st.msg}</p></div>}
      {st.fase === "listo" && (
        <>
          <section className="card-panel grid gap-2" role="status" aria-live="polite" style={{ borderColor: st.r.ok ? "var(--ok)" : "#f6c453" }}>
            {st.r.cartas.length === 0 ? (
              <p className="display text-2xl" style={{ color: "#f6c453" }}>No he encontrado el tablero</p>
            ) : (
              <>
                <p className="display text-2xl" style={{ color: st.r.ok ? "var(--ok)" : "#f6c453" }}>{st.r.ok ? "✓ Tablero leído" : "Revisa la foto"}</p>
                <p data-testid="resumen">{st.r.cartas.length} cartas · {st.r.filas}×{st.r.cols} en la foto · hay que girar la foto {st.r.giro * 90}° → {st.r.filasFinal}×{st.r.colsFinal} · marca de orientación vista en {st.r.cartas.filter((c) => c.esquina).length} de {st.r.cartas.length}</p>
              </>
            )}
            {st.r.problemas.map((p) => <p key={p} className="text-sm" style={{ color: "#f6c453" }}>{p}</p>)}
            <p className="text-xs text-muted">Leído en {st.ms} ms · verde: marca donde toca · rojo: marca en otra esquina · ámbar: no se ve la marca</p>
          </section>
          {st.r.cartas.length > 0 && (
            <>
              <div className="flex justify-center gap-2" role="group" aria-label="Vista">
                <button className="btn" aria-pressed={!girada} onClick={() => setGirada(false)}>Como la hice</button>
                <button className="btn" aria-pressed={girada} onClick={() => setGirada(true)}>Girada ({st.r.giro * 90}°)</button>
              </div>
              <canvas ref={cv} data-testid="lienzo" aria-label="Foto con las cartas numeradas en orden de lectura" style={{ width: "100%", borderRadius: 10, background: "#12151b" }} />
              <p className="text-center text-sm text-muted">Los números son el orden de lectura con el tablero derecho (1 arriba a la izquierda).</p>
            </>
          )}
        </>
      )}
    </main>
  );
}
