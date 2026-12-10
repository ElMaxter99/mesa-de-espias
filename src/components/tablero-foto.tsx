"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Img } from "@/lib/vision/keycard";
import { readBoard, type LecturaTablero } from "@/lib/vision/tablero";
import { DemoPartida, Rejilla, type Fotos } from "@/components/demo-partida";
import { ENCUADRE_TABLERO_INICIAL, faltan, siguienteEncuadreTablero, type EncuadreTablero } from "@/lib/vision/encuadre-tablero";

type Estado = { fase: "vacio" } | { fase: "camara" } | { fase: "permiso" } | { fase: "leyendo" } | { fase: "error"; msg: string } | { fase: "listo"; r: LecturaTablero; bmp: ImageBitmap; img: Img; ms: number };

async function aImg(bmp: CanvasImageSource & { width: number; height: number }, max = 1600): Promise<Img> {
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(bmp, 0, 0, c.width, c.height);
  return { width: c.width, height: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
}

/** Recorta cada carta de la foto, enderezada (se quita la inclinación y se aplica el giro), en orden de lectura. */
function recortar(bmp: ImageBitmap, img: Img, r: LecturaTablero): Fotos {
  const W = img.width, H = img.height, T = 160, ang = (r.inclinacion * Math.PI) / 180, giro = (r.giro * Math.PI) / 2;
  const urls = r.orden.map((i) => {
    const q = r.cartas[i], c = document.createElement("canvas"); c.width = T; c.height = T;
    const x = c.getContext("2d")!, k = T / (q.lado * 1.08);
    x.translate(T / 2, T / 2); x.scale(k, k); x.rotate(giro); x.rotate(-ang); x.drawImage(bmp, -q.x, -q.y, W, H);
    return c.toDataURL("image/jpeg", 0.8);
  });
  return { urls, cols: r.colsFinal, filas: r.filasFinal };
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
  const [st, setSt] = useState<Estado>({ fase: "camara" });
  const [enc, setEnc] = useState<EncuadreTablero>(ENCUADRE_TABLERO_INICIAL);
  const [vdim, setVdim] = useState({ w: 4, h: 3 });
  const [camOk, setCamOk] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [girada, setGirada] = useState(false);
  const [demo, setDemo] = useState<Fotos | null>(null);
  const [fotos, setFotos] = useState<Fotos | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);

  const parar = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCamOk(false); }, []);
  const abrir = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) { setSt({ fase: "permiso" }); return; }
    try {
      const m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1600 } }, audio: false });
      stream.current = m;
      if (video.current) { video.current.srcObject = m; await video.current.play().catch(() => {}); }
      setCamOk(true);
    } catch { setSt({ fase: "permiso" }); }
  }, []);
  useEffect(() => { if (st.fase === "camara") void abrir(); return parar; }, [st.fase, abrir, parar]);

  // Guía en directo (V-57 a V-59): lectura ligera ~3 veces por segundo; cuenta las cartas y las dibuja sobre el vídeo.
  useEffect(() => {
    if (st.fase !== "camara" || !camOk) { setEnc(ENCUADRE_TABLERO_INICIAL); return; }
    let busy = false;
    const t = window.setInterval(async () => {
      const v = video.current;
      if (busy || !v || !v.videoWidth) return;
      busy = true;
      try {
        const c = document.createElement("canvas"); const k = 480 / Math.max(v.videoWidth, v.videoHeight);
        c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
        const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(v, 0, 0, c.width, c.height);
        const r = readBoard({ width: c.width, height: c.height, data: x.getImageData(0, 0, c.width, c.height).data });
        setVdim({ w: v.videoWidth, h: v.videoHeight });
        setEnc((e) => siguienteEncuadreTablero(e, { ok: r.cartas.length > 0, cartas: (r.cartas.length ? r.cartas : r.candidatas).map((q) => ({ x: q.x / k, y: q.y / k, lado: q.lado / k })) }));
      } catch { setEnc((e) => siguienteEncuadreTablero(e, { ok: false, cartas: [] })); }
      busy = false;
    }, 330);
    return () => window.clearInterval(t);
  }, [st.fase, camOk]);

  async function disparar() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const c = document.createElement("canvas"); const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height); // antes de parar la cámara
    const bmp = await createImageBitmap(c);
    parar(); await leerBmp(bmp);
  }
  async function leerBmp(bmp: ImageBitmap) {
    setSt({ fase: "leyendo" }); setGirada(false);
    await new Promise((r) => setTimeout(r, 30));
    try {
      const img = await aImg(bmp);
      const t0 = performance.now();
      const r = readBoard(img);
      setSt({ fase: "listo", r, bmp, img, ms: Math.round(performance.now() - t0) });
    } catch { setSt({ fase: "error", msg: "No se pudo leer esa imagen. Prueba con otra." }); }
  }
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
  useEffect(() => { setFotos(st.fase === "listo" && st.r.cartas.length ? recortar(st.bmp, st.img, st.r) : null); }, [st]);
  useEffect(() => { if (st.fase === "listo" && cv.current) pintar(cv.current, st.bmp, st.img, st.r, girada ? st.r.giro : 0); }, [st, girada]);

  const input = <input ref={file} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Elegir o hacer una foto del tablero" onChange={(e) => { void leer(e.target.files?.[0]); e.target.value = ""; }} />;
  if (demo) return <DemoPartida fotos={demo} onSalir={() => setDemo(null)} />;
  if (st.fase === "camara" || st.fase === "permiso") {
    const C = enc.fase === "listo" ? "#6fd08c" : enc.fase === "contando" ? "#f5c542" : "#f1ead8";
    const chip = enc.fase === "listo" ? `✓ Tablero detectado · ${enc.n} cartas` : enc.fase === "contando" ? (enc.n > 25 ? `Veo ${enc.n} cartas · sobran ${enc.n - 25}` : `Veo ${enc.n} cartas · faltan ${faltan(enc.n)}`) : "Buscando el tablero…";
    // V-60 / V-61: la cámara ocupa toda la pantalla (sin scroll); encima solo Cancelar, el estado, el contador y el disparador.
    return (
      <div style={{ position: "fixed", inset: 0, height: "100dvh", background: "#05060a", overflow: "hidden", overscrollBehavior: "none" }}>
        {input}
        {st.fase === "camara" ? (
          <>
            <video ref={video} playsInline muted aria-label="Vista de la cámara" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
            <svg viewBox={`0 0 ${vdim.w} ${vdim.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              {enc.cartas.length === 0 ? (
                <rect className="marco-busca" x={vdim.w * 0.06} y={vdim.h * 0.14} width={vdim.w * 0.88} height={vdim.h * 0.72} rx={vdim.w / 40} fill="none" stroke="#f1ead8" strokeWidth={Math.max(vdim.w, vdim.h) / 200} strokeDasharray="14 10" />
              ) : enc.cartas.map((c, i) => (
                <g key={i} data-testid="carta-viva">
                  <rect x={c.x - c.lado / 2} y={c.y - c.lado / 2} width={c.lado} height={c.lado} rx={c.lado / 10} fill="rgba(241,234,216,.10)" stroke={C} strokeWidth={Math.max(vdim.w, vdim.h) / 220} />
                  <text x={c.x} y={c.y} textAnchor="middle" dominantBaseline="central" fontSize={c.lado / 3} fontWeight="700" fill={C}>{i + 1}</text>
                </g>
              ))}
            </svg>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 120, background: "linear-gradient(rgba(5,6,10,.75),transparent)" }} />
            <Link href="/" style={{ position: "absolute", left: 16, top: "calc(env(safe-area-inset-top) + 16px)", background: "rgba(16,19,24,.7)", borderRadius: 999, padding: "8px 14px", fontSize: 14 }}>‹ Cancelar</Link>
            <div role="status" aria-live="polite" style={{ position: "absolute", left: 0, right: 0, top: "calc(env(safe-area-inset-top) + 62px)", display: "flex", justifyContent: "center" }}>
              <span data-testid="chip-tablero" data-fase={enc.fase} style={{ background: "rgba(16,19,24,.86)", border: `1px solid ${C}`, color: C, borderRadius: 999, padding: "8px 16px", fontWeight: 700, fontSize: 14 }}>{chip}</span>
            </div>
            {enc.n > 0 && (
              <div data-testid="contador" style={{ position: "absolute", right: 16, top: "calc(env(safe-area-inset-top) + 112px)", minWidth: 70, textAlign: "center", background: "rgba(16,19,24,.86)", border: `1px solid ${C}`, borderRadius: 14, padding: "6px 12px" }}>
                <div className="display" style={{ fontSize: 34, lineHeight: 1, color: C }}>{enc.n}</div>
                <div className="text-xs text-muted">cartas</div>
              </div>
            )}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 160, background: "linear-gradient(transparent,rgba(5,6,10,.8))" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: "calc(env(safe-area-inset-bottom) + 30px)", display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}>
              <button className="btn" style={{ width: 52, height: 52, padding: 0, background: "rgba(16,19,24,.7)" }} aria-label="Galería" onClick={() => file.current?.click()}>🖼</button>
              <button className="btn" disabled={!camOk} aria-label="Hacer foto" onClick={() => void disparar()} style={{ width: 76, height: 76, borderRadius: "50%", border: "5px solid var(--ink)", background: "var(--ink)", padding: 0, opacity: enc.fase === "listo" ? 1 : 0.55 }} />
              <span style={{ width: 52 }} />
            </div>
          </>
        ) : (
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 24 }}>
            <div className="card-panel grid gap-3 text-center" style={{ borderColor: "#ff8f86" }} role="alert">
              <p className="display text-3xl" style={{ color: "#ff8f86" }}>No puedo usar la cámara</p>
              <p className="text-muted">Permite el acceso a la cámara en el navegador, o elige una foto que ya tengas.</p>
              <button className="btn" onClick={() => setSt({ fase: "camara" })}>Volver a intentarlo</button>
              <button className="btn btn-primary" onClick={() => file.current?.click()}>Elegir una foto</button>
              <Link href="/" className="text-sm text-muted">‹ Cancelar</Link>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[460px] flex-col gap-4 p-5">
      <div className="flex justify-between text-sm text-muted"><Link href="/">‹ Inicio</Link><span>Ruta de prueba</span></div>
      <h1 className="display text-4xl">Tablero de imágenes</h1>
      <p className="text-sm leading-relaxed text-muted">Pon las cartas en rejilla, separadas, con luz pareja y todas a la vista. La foto se lee en tu móvil y no se envía a ningún sitio. Esto solo comprueba la detección: aún no reconoce qué imagen es cada carta.</p>
      {input}
      <button className="btn btn-primary" onClick={() => setSt({ fase: "camara" })}>Probar otra vez con la cámara</button>
      <button className="btn" onClick={() => file.current?.click()}>Elegir una foto</button>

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
          {fotos && (
            <section className="grid gap-3" aria-label="Cartas recortadas">
              <div className="card-panel" style={{ padding: 12 }}><Rejilla fotos={fotos} /></div>
              <p className="text-sm text-muted">Cada recuadro es una carta recortada de tu foto, en orden de lectura (A1 arriba a la izquierda).</p>
              <button className="btn btn-primary" onClick={() => setDemo(fotos)}>Importar y ver la partida</button>
            </section>
          )}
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
