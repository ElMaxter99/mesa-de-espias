// Prueba real en navegador (Chromium) del visor en directo de /foto-tablero (V-57 a V-59) con una cámara simulada que reproduce vídeo
// hecho con la foto real del tablero (completo, recortado y sin tablero). La cámara es falsa (flag de Chromium); el resto (lector, página, API) es real.
// Uso: PORT=3057 npx next start -p 3057 &  BASE=http://localhost:3057 node scripts/prueba-tablero-directo.mjs /ruta/a/y4m
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3057";
const DIR = process.argv[2] ?? "/tmp/cam";
const OUT = process.env.OUT ?? "docs/evidencias/tablero-imagenes/directo";
mkdirSync(OUT, { recursive: true });
const log = []; const ok = (n, p, x = "") => { log.push(`${p ? "✓" : "✗"} ${n} ${x}`); console.log(log.at(-1)); };
const errs = [];
async function sesion(video, fn) {
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${DIR}/${video}.y4m`] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ["camera"] });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/foto-tablero`);
  await fn(p); await b.close();
}
const chip = (p) => p.locator("[data-testid=chip-tablero]");
// V-57 sin tablero
await sesion("vacio", async (p) => {
  await p.waitForSelector("[data-testid=chip-tablero]"); await p.waitForTimeout(2500);
  ok("V-57: sin tablero dice «Buscando el tablero…» y no hay contador", (await chip(p).innerText()).includes("Buscando") && (await p.locator("[data-testid=contador]").count()) === 0, await chip(p).innerText());
  await p.screenshot({ path: `${OUT}/01-v57-buscando.png` });
});
// V-58 tablero a medias
await sesion("parcial", async (p) => {
  await p.waitForSelector("[data-testid=chip-tablero][data-fase=contando]", { timeout: 15000 }); await p.waitForTimeout(800);
  const t = await chip(p).innerText(); const n = Number(await p.locator("[data-testid=contador] .display").innerText());
  ok("V-58: con el tablero recortado cuenta cartas y dice cuántas faltan", /Veo \d+ cartas · faltan \d+/.test(t) && n > 0 && n < 20, `${t} (contador ${n}, cartas dibujadas ${await p.locator("[data-testid=carta-viva]").count()})`);
  ok("V-58: el botón de disparar sigue disponible pero atenuado", (await p.locator("button[aria-label='Hacer foto']").count()) === 1);
  await p.screenshot({ path: `${OUT}/02-v58-contando.png` });
});
// V-59 tablero completo + disparar y leer
await sesion("completo", async (p) => {
  await p.waitForSelector("[data-testid=chip-tablero][data-fase=listo]", { timeout: 20000 }); await p.waitForTimeout(500);
  const t = await chip(p).innerText();
  ok("V-59: tablero completo → «Tablero detectado · 20 cartas»", /Tablero detectado · 20 cartas/.test(t), t);
  ok("V-59: se dibujan 20 cartas numeradas sobre el vídeo", (await p.locator("[data-testid=carta-viva]").count()) === 20);
  await p.screenshot({ path: `${OUT}/03-v59-listo.png` });
  const m = await p.evaluate(() => { const b = document.querySelector("button[aria-label='Hacer foto']").getBoundingClientRect(); return { sh: document.documentElement.scrollHeight, ih: innerHeight, bottom: b.bottom, textos: document.querySelectorAll("p,h1").length }; });
  ok("V-60/V-61: pantalla completa, sin scroll, el disparador a la vista y sin párrafos", m.sh <= m.ih && m.bottom <= m.ih && m.textos === 0, JSON.stringify(m));
  await p.click("button[aria-label='Hacer foto']");
  await p.waitForSelector("[data-testid=resumen]", { timeout: 30000 });
  const r = await p.locator("[data-testid=resumen]").innerText();
  ok("al disparar lee el mismo tablero (20 cartas, 5×4, giro 270° → 4×5)", /20 cartas · 5×4 en la foto · hay que girar la foto 270° → 4×5/.test(r), r);
  await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/04-leido-tras-disparar.png`, fullPage: true });
});
// Regresión: captura real del iPhone de Maxter (luz tenue, tapete verde, teclado, madera, cartas casi pegadas); antes contaba 10 y decía «faltan 6».
await sesion("iphone", async (p) => {
  await p.waitForSelector("[data-testid=chip-tablero][data-fase=listo]", { timeout: 20000 }); await p.waitForTimeout(500);
  ok("iPhone (regresión): cuenta las 20 cartas y dice «Tablero detectado»", /Tablero detectado · 20 cartas/.test(await chip(p).innerText()) && (await p.locator("[data-testid=carta-viva]").count()) === 20, await chip(p).innerText());
  await p.screenshot({ path: `${OUT}/05-iphone-regresion-20-cartas.png` });
});
ok("sin errores de JS", errs.length === 0, errs.join(" | "));
writeFileSync(`${OUT}/resumen.md`, `# Prueba · visor en directo del tablero\n\nBase: ${BASE} (next start). Cámara SIMULADA (vídeo hecho con la foto real; no es la cámara de un iPhone).\n\n${log.join("\n")}\n`);
process.exit(log.some((l) => l.startsWith("✗")) ? 1 : 0);
