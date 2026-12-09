// Prueba real en navegador (Chromium) de /foto-clave: sube fotos de una carta clave y comprueba la lectura de extremo a extremo.
// Uso: BASE=http://localhost:3055 OUT=docs/evidencias/foto-carta/ui node scripts/prueba-foto-clave.mjs [foto-con-verdad.png ...]
// Sin argumentos usa las fotos sintéticas de docs/evidencias/foto-carta/sinteticas (su verdad está en el .verdad.txt).
import { createRequire } from "node:module";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3055";
const OUT = process.env.OUT ?? "docs/evidencias/foto-carta/ui";
const DIR = "docs/evidencias/foto-carta/sinteticas";
const REALES = "docs/evidencias/foto-carta/reales";
const VERDAD_REAL = { "caja-imagenes-empieza-rojo": "bnbbrrbbbrnnrrnkbrrr", "caja-imagenes-empieza-azul": "rnbbrrrrrbbbnbbkrnbn", "iphone-original-empieza-azul": "rbbbrrnbbbbrrnkrrbnn", "iphone-mano-teclado-azul-empieza-azul": "rbbbrrnbbbbrrnkrrbnn" }; // 4×5 leído a ojo de la foto
const files = process.argv.length > 2 ? process.argv.slice(2) : [...readdirSync(REALES).filter((f) => f.endsWith(".jpg") && f in {} || f.replace(/\.jpg$/, "") in VERDAD_REAL).map((f) => `${REALES}/${f}`), ...readdirSync(DIR).filter((f) => f.endsWith(".png")).map((f) => `${DIR}/${f}`)];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const log = []; const ok = (name, pass, extra = "") => { log.push(`${pass ? "✓" : "✗"} ${name} ${extra}`); console.log(log.at(-1)); };
const shot = async (n) => { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${n}.png` }); };
// Giros de la verdad (cols×rows) para aceptar cualquier orientación.
const rotations = (g, cols = 5, rows = 5) => { let c = cols, r = rows, x = g.split(""); const o = []; for (let t = 0; t < 4; t++) { o.push(x.join("")); const n = []; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) n[j * r + (r - 1 - i)] = x[i * c + j]; x = n; [c, r] = [r, c]; } return o; };

await page.goto(`${BASE}/foto-clave`);
await page.waitForSelector("text=No puedo usar la cámara"); // Chromium sin cámara: estado de permiso (V-37 error)
ok("sin cámara muestra el aviso y la salida por galería", true); await shot("01-sin-camara");

let i = 2;
for (const f of files) {
  const nombre = f.split("/").pop().replace(/\.(png|jpg)$/, "");
  await page.goto(`${BASE}/foto-clave`); await page.waitForSelector('input[type=file]', { state: "attached" });
  await page.setInputFiles('input[type=file]', f);
  await page.waitForSelector("text=Revisa la clave");
  const cells = await page.$$eval('[role=gridcell]', (els) => els.map((e) => e.getAttribute("aria-label")));
  const letra = { rojo: "r", azul: "b", civil: "n", asesino: "k" };
  const leida = cells.map((l) => letra[/: (\w+)/.exec(l)[1]]).join("");
  let verdad = VERDAD_REAL[nombre]; try { verdad ??= readFileSync(f.replace(/\.png$/, ".verdad.txt"), "utf8").split(" ")[0]; } catch {}
  const bien = verdad ? rotations(verdad, verdad.length === 20 ? 5 : 5, verdad.length / 5).includes(leida) : undefined;
  const msg = await page.locator("[aria-live=polite]").last().innerText();
  ok(`${nombre}: lectura`, verdad ? bien : msg.includes("✓"), msg);
  await shot(`${String(i++).padStart(2, "0")}-confirmar-${nombre}`);
  if (verdad) {
    await page.click("text=Girar 90°"); await page.click("text=Dar la vuelta");
    // Cambiar una casilla puede dar otra clave válida (p. ej. 7/8 en vez de 8/7): se toca hasta que el recuento falle y luego se deshace.
    let clicks = 0, tras = "";
    do { await page.click('[role=gridcell] >> nth=0'); clicks++; tras = await page.locator("[aria-live=polite]").last().innerText(); } while (tras.includes("✓") && clicks < 3);
    ok(`${nombre}: tocar casillas rompe el recuento y se avisa`, !tras.includes("✓"), tras);
    await shot(`${String(i++).padStart(2, "0")}-aviso-${nombre}`);
    for (let k = clicks; k < 4; k++) await page.click('[role=gridcell] >> nth=0');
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
const guardado = await page.evaluate(() => sessionStorage.getItem("mesa.claveFoto")); ok("sessionStorage con la clave (20 casillas de la caja de imágenes)", JSON.parse(guardado).grid.length === 20);
// Cámara simulada de Chromium (patrón de prueba, no es una carta): comprueba permiso, vista, disparador y paso a «error» al no haber carta.
const b2 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ["camera"] });
const p2 = await c2.newPage(); await p2.goto(`${BASE}/foto-clave`);
await p2.waitForSelector("video"); await p2.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
await p2.waitForSelector(`button[aria-label="Hacer foto"]:not([disabled])`, { timeout: 10000 }).catch(() => {});
ok("cámara simulada: vista y disparador activos", await p2.locator(`button[aria-label="Hacer foto"]`).isEnabled());
await p2.waitForTimeout(1500);
ok("guías: sin carta, chip «Buscando la carta…» y marco guía sin borde detectado", (await p2.locator('[data-testid=chip-encuadre]').innerText()).includes("Buscando") && (await p2.locator('[data-testid=borde-carta]').count()) === 0);
await p2.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-captura-camara-simulada.png` });
await p2.click('button[aria-label="Hacer foto"]'); await p2.waitForSelector("text=No he encontrado la carta"); ok("disparo sobre un patrón sin carta → error con salida", true);
await b2.close();
// Cámara con la carta REAL (fotograma de la cámara del iPhone de Maxter servido como cámara falsa de Chromium): vista previa → «Carta encuadrada» → disparar → debe leerla.
const b3 = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=tests/fixtures/camara-iphone-empieza-azul.y4m"] });
const c3 = await b3.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ["camera"] });
const p3 = await c3.newPage(); await p3.goto(`${BASE}/foto-clave`);
await p3.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
// Fases en directo: se registran los cambios del chip y si ya había borde dibujado.
await p3.evaluate(() => { window.__fases = []; const chip = () => document.querySelector("[data-testid=chip-encuadre]"); new MutationObserver(() => { const t = chip()?.textContent?.trim(); const f = window.__fases; if (t && f.at(-1) !== t) f.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
await p3.waitForSelector("[data-testid=borde-carta]", { timeout: 15000 }); await p3.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-camara-borde-detectado.png` });
await p3.waitForSelector("text=Carta encuadrada", { timeout: 15000 });
const fases = await p3.evaluate(() => window.__fases); ok("guías: recorre Buscando → Ajustando → Encuadrada con el borde dibujado", fases.some((f) => f.includes("Ajustando")) && fases.at(-1).includes("encuadrada"), fases.join(" → "));
ok("guías: el borde pasa a verde al encuadrar", (await p3.locator("[data-testid=borde-carta]").getAttribute("data-fase")) === "encuadrada"); ok("cámara con carta real: aviso «Carta encuadrada» en directo", true);
const m3 = await p3.evaluate(() => { const b = document.querySelector("button[aria-label=\"Hacer foto\"]").getBoundingClientRect(); return { sh: document.documentElement.scrollHeight, ih: innerHeight, bottom: b.bottom, textos: document.querySelectorAll("p,h1").length }; });
ok("V-62: pantalla completa, sin scroll, disparador a la vista y sin párrafos", m3.sh <= m3.ih && m3.bottom <= m3.ih && m3.textos === 0, JSON.stringify(m3));
await p3.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-camara-carta-real-encuadrada.png` });
await p3.click('button[aria-label="Hacer foto"]');
const res = await Promise.race([p3.waitForSelector("text=Revisa la clave", { timeout: 15000 }).then(() => "leida"), p3.waitForSelector("text=No he encontrado la carta", { timeout: 15000 }).then(() => "no-carta")]).catch(() => "nada");
ok("cámara con carta real: al disparar la lee (empieza azul, 4×5)", res === "leida", res);
if (res === "leida") { const t = await p3.locator("[aria-live=polite]").last().innerText(); ok("cámara con carta real: recuento correcto", t.includes("✓") && t.includes("azul"), t); }
await p3.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-camara-carta-real-resultado.png` });
await b3.close();
ok("sin errores de JS", errs.length === 0, errs.join("|"));
writeFileSync(`${OUT}/resumen.md`, "# Prueba real de /foto-clave\n\n" + log.join("\n") + "\n");
await browser.close();
process.exit(log.some((l) => l.startsWith("✗")) ? 1 : 0);
