// Lee el tablero de imágenes desde una foto real (sin IA ni red): cartas, rejilla y orientación. Deja un PNG con lo detectado.
// Uso: node scripts/probar-tablero.mjs foto.jpg [carpeta-salida]   (Node ≥ 22.18; Playwright decodifica y dibuja)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, extname } from "node:path";
import { createRequire } from "node:module";
import { readBoard } from "../src/lib/vision/tablero.ts";
const { chromium } = createRequire(import.meta.url)("playwright");
const f = process.argv[2]; const OUT = process.argv[3] ?? "docs/evidencias/tablero-imagenes";
if (!f) { console.error("Uso: node scripts/probar-tablero.mjs foto.jpg [carpeta-salida]"); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const page = await b.newPage();
const url = `data:${extname(f).toLowerCase() === ".png" ? "image/png" : "image/jpeg"};base64,${readFileSync(f).toString("base64")}`;
// Misma reducción que la app: ≤1600 px. Las coordenadas de salida están en esa imagen.
const px = await page.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height); return { width: c.width, height: c.height, data: Array.from(x.getImageData(0, 0, c.width, c.height).data) }; }, url);
const t0 = performance.now();
const r = readBoard({ width: px.width, height: px.height, data: Uint8ClampedArray.from(px.data) });
const ms = Math.round(performance.now() - t0);
console.log(`${basename(f)} · ${r.ok ? "OK" : "REVISAR"} · ${r.cartas.length} cartas · ${r.filas}×${r.cols} en la foto · giro ${r.giro * 90}° → ${r.filasFinal}×${r.colsFinal} · inclinación ${r.inclinacion}° · ${ms} ms`);
console.log("  marcas por carta (en orden de detección):", r.cartas.map((c) => c.esquina ?? "?").join(" "));
r.problemas.forEach((p) => console.log("  ! " + p));
console.log("  orden de lectura tras el giro (índices):", r.orden.join(","));
const png = await page.evaluate(async ({ u, r, W }) => {
  const im = new Image(); im.src = u; await im.decode(); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
  const k = im.naturalWidth / W;
  (r.cartas.length ? r.cartas : r.candidatas).forEach((q, i) => { x.lineWidth = Math.max(3, c.width / 200); x.strokeStyle = q.esquina === "tl" || q.esquina === r.dom ? "#5fb37a" : "#e8b94a"; x.strokeRect((q.x - q.lado / 2) * k, (q.y - q.lado / 2) * k, q.lado * k, q.lado * k); x.fillStyle = "#c8362e"; x.font = `bold ${c.width / 16}px sans-serif`; x.fillText(String(r.cartas.length ? r.orden.indexOf(i) + 1 : i + 1), (q.x - q.lado / 4) * k, (q.y + q.lado / 8) * k); });
  return c.toDataURL("image/png");
}, { u: url, r: { ...r, dom: ["tl", "bl", "br", "tr"][r.giro] }, W: px.width });
writeFileSync(`${OUT}/${basename(f, extname(f))}-detectado.png`, Buffer.from(png.split(",")[1], "base64"));
await b.close();
