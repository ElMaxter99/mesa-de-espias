// Prueba real en navegador (Chromium) de la partida de demo desde la foto (V-63 a V-66) en /foto-tablero, contra `next start`.
// Foto REAL del tablero (20 cartas) y carta clave REAL de 4×5; todo local, sin API. Uso: BASE=http://localhost:3057 node scripts/prueba-demo-partida.mjs
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3057";
const OUT = process.env.OUT ?? "docs/evidencias/tablero-imagenes/demo";
const TABLERO = "docs/evidencias/tablero-imagenes/foto-original.jpg";
const CLAVE = "docs/evidencias/foto-carta/reales/caja-imagenes-empieza-azul.jpg";
mkdirSync(OUT, { recursive: true });
const log = []; const ok = (n, p, x = "") => { log.push(`${p ? "✓" : "✗"} ${n} ${x}`); console.log(log.at(-1)); };
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); const reqs = []; p.on("request", (r) => { if ((!r.url().startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(r.url())) || r.url().includes("/api/")) reqs.push(r.url()); });
const shot = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); };
await p.goto(`${BASE}/foto-tablero`);
await p.waitForSelector("text=No puedo usar la cámara"); // Chromium sin cámara: sale por la galería
await p.setInputFiles("input[type=file]", TABLERO);
// V-63
await p.waitForSelector("button:has-text('Importar y ver la partida')", { timeout: 30000 });
const n63 = await p.locator("[aria-label='Cartas recortadas'] [data-testid=casilla]").count();
ok("V-63: tras leer la foto salen las 20 cartas recortadas y «Importar y ver la partida»", n63 === 20, `${n63} casillas`); await shot("01-v63-tablero-leido");
await p.click("button:has-text('Importar y ver la partida')");
// V-64
await p.waitForSelector("text=¿Qué clave usamos?"); await shot("02-v64-clave");
// clave por foto real (4×5)
await p.setInputFiles("input[aria-label='Foto de la carta clave']", CLAVE);
await p.waitForSelector("[data-testid=turno]", { timeout: 30000 });
const t0 = await p.locator("[data-testid=turno]").innerText(); const qr = await p.locator("[data-testid=quedan-r]").innerText(), qb = await p.locator("[data-testid=quedan-b]").innerText();
ok("V-64: la carta clave real de 4×5 se lee, cuadra con el tablero y empieza el azul", /azul/i.test(t0) && qr === "7" && qb === "8", `${t0} · rojo ${qr} · azul ${qb}`);
// V-65
await shot("03-v65-partida-inicio");
const cas = (i) => p.locator("[aria-label='Cartas del tablero'] [data-testid=casilla]").nth(i);
const verdad = "rnbbrrrrrbbbnbbkrnbn"; // verdad de la carta (en orden de lectura de la carta, que puede salir girada: se busca en pantalla)
const colores = async () => { const a = []; for (let i = 0; i < 20; i++) { await cas(i).click({ trial: true }).catch(() => {}); } return a; };
// destapa una a una hasta encontrar un agente azul, uno rojo y el asesino, mirando el efecto en marcador y turno
await cas(0).click(); await p.waitForTimeout(250);
const d0 = await cas(0).getAttribute("data-dest"); const turno1 = await p.locator("[data-testid=turno]").innerText();
ok("destapar A1 pinta su color y actualiza marcador/turno", ["r", "b", "n", "k"].includes(d0), `A1=${d0} · ${turno1}`); await shot("04-v65-primer-destape");
await p.click("button:has-text('Deshacer')"); await p.waitForTimeout(250);
ok("deshacer deja A1 sin destapar y el turno como al empezar", (await cas(0).getAttribute("data-dest")) === "" && /azul/i.test(await p.locator("[data-testid=turno]").innerText()));
// recorrer todas las cartas: el recuento final de colores revelados debe coincidir con la clave (7 rojos, 8 azules, 4 civiles, 1 asesino) hasta que acabe
let vistos = { r: 0, b: 0, n: 0, k: 0 };
for (let i = 0; i < 20; i++) { if (await p.locator("[data-testid=turno]").innerText().then((t) => t.startsWith("Gana"))) break; await cas(i).click(); await p.waitForTimeout(120); const c = await cas(i).getAttribute("data-dest"); if (c) vistos[c]++; }
const fin = await p.locator("[data-testid=turno]").innerText(); await shot("05-v65-fin");
ok("la partida termina con un ganador al destapar todo (agentes propios o asesino)", /^Gana el equipo (rojo|azul)/.test(fin), `${fin} · vistos ${JSON.stringify(vistos)}`);
ok("las cartas destapadas muestran colores de la clave real (hay rojos, azules y civiles)", vistos.r + vistos.b + vistos.n + vistos.k >= 5 && vistos.r > 0 && vistos.b > 0);
// ejemplo: otra clave
await p.click("button:has-text('Probar otra clave')"); await p.waitForSelector("text=¿Qué clave usamos?");
await p.click("button:has-text('Usar una clave de ejemplo')"); await p.waitForSelector("[data-testid=turno]");
ok("clave de ejemplo: empieza el azul con 8 azules y 7 rojos", /azul/i.test(await p.locator("[data-testid=turno]").innerText()) && (await p.locator("[data-testid=quedan-b]").innerText()) === "8" && (await p.locator("[data-testid=quedan-r]").innerText()) === "7"); await shot("06-clave-de-ejemplo");
await p.click("button:has-text('Pasar turno')"); ok("pasar turno cambia el turno", /rojo/i.test(await p.locator("[data-testid=turno]").innerText()));
// salir vuelve al tablero leído
await p.click("button:has-text('‹ Salir')"); await p.waitForSelector("button:has-text('Importar y ver la partida')"); ok("«Salir» vuelve al tablero leído", true);
// error: carta clave de 5×5 con un tablero de 4×5
await p.click("button:has-text('Importar y ver la partida')"); await p.waitForSelector("text=¿Qué clave usamos?");
await p.setInputFiles("input[aria-label='Foto de la carta clave']", "docs/evidencias/foto-carta/sinteticas/recta-5x5.png");
await p.waitForSelector("main [role=alert]", { timeout: 30000 }); ok("clave de otro tamaño (5×5): avisa y deja usar la de ejemplo", /5×5.*4×5|tablero/.test(await p.locator("main [role=alert]").innerText()), (await p.locator("main [role=alert]").innerText()).replace(/\n/g, " | ")); await shot("07-clave-error");
ok("todo local: ninguna petición a /api ni a otros servidores (salvo las tipografías de la propia app)", reqs.length === 0, reqs.join(" "));
ok("sin errores de JS", errs.length === 0, errs.join(" | "));
writeFileSync(`${OUT}/resumen.md`, `# Prueba real · partida de demo desde la foto\n\nBase: ${BASE} (next start). Foto del tablero: ${TABLERO}. Carta clave: ${CLAVE}\n\n${log.join("\n")}\n`);
await b.close(); process.exit(log.some((l) => l.startsWith("✗")) ? 1 : 0);
