// Lee carta(s) clave desde fotos reales con el mismo motor que la app (sin IA ni red).
// Uso: node scripts/probar-foto.mjs foto1.jpg [foto2.jpg …]  → imprime la cuadrícula y deja docs/evidencias/foto-carta/resultados.json
// Requiere Node ≥ 22.18 (ejecuta TypeScript directamente) y Playwright (ya es dependencia) para decodificar la imagen.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, extname } from "node:path";
import { chromium } from "playwright";
import { readKeyCard } from "../src/lib/vision/keycard.ts";

const files = process.argv.slice(2);
if (!files.length) { console.error("Uso: node scripts/probar-foto.mjs foto.jpg [...]"); process.exit(1); }
const mime = { ".png": "image/png", ".webp": "image/webp" };
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const page = await browser.newPage();
const icon = { r: "🟥", b: "🟦", n: "🟨", k: "⬛" };
const out = [];
for (const f of files) {
  const url = `data:${mime[extname(f).toLowerCase()] ?? "image/jpeg"};base64,${readFileSync(f).toString("base64")}`;
  const px = await page.evaluate(async (u) => {
    const im = new Image(); im.src = u; await im.decode();
    const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height);
    return { width: c.width, height: c.height, data: Array.from(x.getImageData(0, 0, c.width, c.height).data) };
  }, url);
  const t0 = performance.now();
  const r = readKeyCard({ width: px.width, height: px.height, data: Uint8ClampedArray.from(px.data) });
  const ms = Math.round(performance.now() - t0);
  console.log(`\n${basename(f)} · ${r.ok ? "OK" : "REVISAR"} · confianza ${r.confidence.toFixed(2)} · ${r.cols}×${r.rows} (${r.size ?? "?"}) · empieza ${r.start ?? "?"} · ${ms} ms`);
  for (let i = 0; i < r.rows; i++) console.log("  " + r.grid.slice(i * r.cols, i * r.cols + r.cols).map((c) => icon[c]).join(""));
  r.problems.forEach((p) => console.log("  ! " + p));
  out.push({ foto: basename(f), ok: r.ok, confianza: r.confidence, empieza: r.start, grid: r.grid.join(""), recuentos: r.counts, dudosas: r.doubtful, problemas: r.problems, ms });
}
await browser.close();
mkdirSync("docs/evidencias/foto-carta", { recursive: true });
writeFileSync("docs/evidencias/foto-carta/resultados.json", JSON.stringify(out, null, 2));
console.log("\nGuardado docs/evidencias/foto-carta/resultados.json (envíame este archivo, no las fotos si no quieres).");
