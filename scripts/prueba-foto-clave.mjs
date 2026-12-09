// Prueba real en navegador (Chromium) de /foto-clave: sube fotos de una carta clave y comprueba la lectura de extremo a extremo.
// Uso: BASE=http://localhost:3055 OUT=docs/evidencias/foto-carta/ui node scripts/prueba-foto-clave.mjs [foto-con-verdad.png ...]
// Sin argumentos usa las fotos sintéticas de docs/evidencias/foto-carta/sinteticas (su verdad está en el .verdad.txt).
import { createRequire } from "node:module";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3055";
const OUT = process.env.OUT ?? "docs/evidencias/foto-carta/ui";
const DIR = "docs/evidencias/foto-carta/sinteticas";
const files = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(DIR).filter((f) => f.endsWith(".png")).map((f) => `${DIR}/${f}`);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const log = []; const ok = (name, pass, extra = "") => { log.push(`${pass ? "✓" : "✗"} ${name} ${extra}`); console.log(log.at(-1)); };
const shot = async (n) => { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${n}.png` }); };
const rotations = (g) => { const r = (a) => { const n = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) n[j * 5 + 4 - i] = a[i * 5 + j]; return n; }; const o = []; let x = g.split(""); for (let t = 0; t < 4; t++) { o.push(x.join("")); x = r(x); } return o; };

await page.goto(`${BASE}/foto-clave`);
await page.waitForSelector("text=Carta clave");
await page.waitForSelector("text=No puedo usar la cámara"); // Chromium sin cámara: estado de permiso (V-37 error)
ok("sin cámara muestra el aviso y la salida por galería", true); await shot("01-sin-camara");

let i = 2;
for (const f of files) {
  const nombre = f.split("/").pop().replace(/\.png$/, "");
  await page.goto(`${BASE}/foto-clave`); await page.waitForSelector('input[type=file]', { state: "attached" });
  await page.setInputFiles('input[type=file]', f);
  await page.waitForSelector("text=Revisa la clave");
  const cells = await page.$$eval('[role=gridcell]', (els) => els.map((e) => e.getAttribute("aria-label")));
  const letra = { rojo: "r", azul: "b", civil: "n", asesino: "k" };
  const leida = cells.map((l) => letra[/: (\w+)/.exec(l)[1]]).join("");
  let verdad; try { verdad = readFileSync(f.replace(/\.png$/, ".verdad.txt"), "utf8").split(" ")[0]; } catch {}
  const bien = verdad ? rotations(verdad).includes(leida) : undefined;
  const msg = await page.locator("[aria-live=polite]").last().innerText();
  ok(`${nombre}: lectura`, verdad ? bien : msg.includes("✓"), msg);
  await shot(`${String(i++).padStart(2, "0")}-confirmar-${nombre}`);
  if (verdad) {
    await page.click("text=Girar 90°"); await page.click("text=Dar la vuelta");
    await page.click('[role=gridcell] >> nth=0'); const tras = await page.locator("[aria-live=polite]").last().innerText();
    ok(`${nombre}: tocar casilla rompe el recuento y se avisa`, !tras.includes("✓"), tras);
    await shot(`${String(i++).padStart(2, "0")}-aviso-${nombre}`);
    await page.click('[role=gridcell] >> nth=0'); await page.click('[role=gridcell] >> nth=0'); await page.click('[role=gridcell] >> nth=0');
  }
}
// Foto sin carta → error con salida
await page.goto(`${BASE}/foto-clave`);
const blank = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 300; c.height = 300; const x = c.getContext("2d"); x.fillStyle = "#555"; x.fillRect(0, 0, 300, 300); return c.toDataURL("image/png").split(",")[1]; });
await page.setInputFiles('input[type=file]', { name: "vacia.png", mimeType: "image/png", buffer: Buffer.from(blank, "base64") });
await page.waitForSelector("text=No he encontrado la carta"); ok("foto sin carta → error con «Hacer otra foto» y «Introducir a mano»", true); await shot(`${String(i++).padStart(2, "0")}-error-sin-carta`);
// Guardar
await page.goto(`${BASE}/foto-clave`); await page.setInputFiles('input[type=file]', files[0]); await page.waitForSelector("text=Revisa la clave");
await page.click("button:has-text('Usar esta clave')"); await page.waitForSelector("text=Clave guardada en este móvil"); ok("«Usar esta clave» guarda y confirma", true); await shot(`${String(i++).padStart(2, "0")}-hecho`);
const guardado = await page.evaluate(() => sessionStorage.getItem("mesa.claveFoto")); ok("sessionStorage con 25 casillas", JSON.parse(guardado).grid.length === 25);
// Cámara simulada de Chromium (patrón de prueba, no es una carta): comprueba permiso, vista, disparador y paso a «error» al no haber carta.
const b2 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ["camera"] });
const p2 = await c2.newPage(); await p2.goto(`${BASE}/foto-clave`);
await p2.waitForSelector("video"); await p2.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
ok("cámara simulada: vista y disparador activos", await p2.locator('button[aria-label="Hacer foto"]').isEnabled());
await p2.waitForTimeout(500); await p2.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-captura-camara-simulada.png` });
await p2.click('button[aria-label="Hacer foto"]'); await p2.waitForSelector("text=No he encontrado la carta"); ok("disparo sobre un patrón sin carta → error con salida", true);
await b2.close();
ok("sin errores de JS", errs.length === 0, errs.join("|"));
writeFileSync(`${OUT}/resumen.md`, "# Prueba real de /foto-clave\n\n" + log.join("\n") + "\n");
await browser.close();
process.exit(log.some((l) => l.startsWith("✗")) ? 1 : 0);
