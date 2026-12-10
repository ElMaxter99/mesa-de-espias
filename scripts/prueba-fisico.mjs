// Prueba real en navegador (Chromium) del flujo «Tablero físico», de extremo a extremo contra `next start` con la API real (almacén en memoria):
// registro de GM → Nueva partida → Tablero físico → foto REAL de la carta clave → crear sala → móvil del GM (V-52) y tele (V-53) → destapar → fin → nueva ronda.
// Uso: ALLOW_MEMORY_STORE=true PORT=3056 npx next start -p 3056 &  BASE=http://localhost:3056 node scripts/prueba-fisico.mjs
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3056";
const OUT = process.env.OUT ?? "docs/evidencias/tablero-fisico";
const FOTO = "docs/evidencias/foto-carta/reales/iphone-mano-teclado-azul-empieza-azul.jpg"; // verdad: R A A A R / R C A A A / A R R C X / R R A C C, empieza azul
mkdirSync(OUT, { recursive: true });
const log = []; const ok = (n, p, x = "") => { log.push(`${p ? "✓" : "✗"} ${n} ${x}`); console.log(log.at(-1)); };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const gm = await ctx.newPage();
const errs = []; gm.on("pageerror", (e) => errs.push(e.message));
const shot = async (p, n) => { await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${n}.png` }); };

// 1) Cuenta de Game Master (registro real)
const email = `gm${Date.now()}@prueba.test`;
await gm.goto(`${BASE}/registro`);
await gm.fill('input[autocomplete="nickname"]', "Maxter"); await gm.fill('input[type=email]', email); await gm.fill('input[type=password]', "contraseña-larga-1");
await gm.click("button:has-text('Crear cuenta')");
await gm.waitForURL(/\/panel/, { timeout: 15000 }); ok("registro de Game Master y entrada al panel", true);

// 2) V-49 · elegir Tablero físico
await gm.goto(`${BASE}/panel/nueva`);
await gm.click("text=Tablero físico"); await shot(gm, "01-v49-elegir-tablero-fisico");
ok("el contenido en pantalla se oculta al elegir físico", (await gm.locator("text=Palabras propias en español").count()) === 0);
await gm.click("button:has-text('Siguiente')"); await gm.waitForSelector("text=Ajusta la partida");
ok("ajustes de físico: solo reloj (sin pista ni packs)", (await gm.locator("text=La pista").count()) === 0 && (await gm.locator("text=Reloj por turno").count()) === 1);
await gm.click("button:has-text('Siguiente')");

// 3) V-50/V-51 · carta clave dentro del flujo, con la foto real
await gm.waitForSelector('input[type=file]', { state: "attached" }); await shot(gm, "02-v50-clave-en-el-flujo");
await gm.setInputFiles('input[type=file]', FOTO);
await gm.waitForSelector("text=Revisa la clave", { timeout: 20000 });
const rec = await gm.locator('[aria-live=polite]').last().innerText();
ok("la clave real se lee dentro del flujo (recuento correcto, empieza azul)", rec.includes("✓") && rec.includes("azul"), rec); await shot(gm, "03-v51-confirmar-clave");
ok("«Usar esta clave y seguir» (no la guarda suelta en el móvil)", (await gm.locator("button:has-text('Usar esta clave y seguir')").count()) === 1);
await gm.click("button:has-text('Usar esta clave y seguir')");
await gm.waitForSelector("text=Clave leída"); await gm.click("button:has-text('Seguir')");
await gm.waitForSelector("text=Todo listo"); await shot(gm, "04-resumen");
ok("resumen muestra Tablero físico y clave leída", (await gm.locator("text=Tablero físico").count()) > 0 && (await gm.locator("text=Leída").count()) > 0);
await gm.click("button:has-text('Crear sala')");
await gm.waitForSelector("text=Sala creada"); const code = (await gm.locator(".giant-code").innerText()).trim(); ok("sala creada", /^[A-Z0-9]{4}$/.test(code), code);

// 4) Tele (en otra pestaña del mismo navegador: el GM la abre aquí) y móvil del GM
const tele = await ctx.newPage(); await tele.setViewportSize({ width: 1280, height: 720 });
const teleBodies = []; tele.on("response", async (r) => { if (r.url().includes(`/api/rooms/${code}`) && r.request().method() === "GET") { try { teleBodies.push(await r.text()); } catch {} } });
await tele.goto(`${BASE}/tele/${code}`); await tele.waitForSelector("text=Esperando la carta clave"); ok("tele: esperando la carta clave", true); await shot(tele, "05-tele-esperando");
await gm.click("text=Gestionar desde mi móvil");
await gm.waitForSelector("#name");
ok("V-55: el GM de la sala física ve «Entrar como Game Master», sin equipo ni rol", (await gm.locator("text=Entrar como Game Master").count()) > 0 && (await gm.locator("text=Rol").count()) === 0 && (await gm.locator("text=Equipo").count()) === 0); await shot(gm, "05b-v55-entrada-gm");
await gm.fill("#name", "Maxter GM");
await gm.click("button:has-text('Entrar en la sala')");
await gm.waitForSelector("button:has-text('Empezar partida')"); ok("móvil del GM: clave guardada de la ronda lista para empezar", true); await shot(gm, "06-sala-lista");
await gm.click("button:has-text('Empezar partida')");
await gm.waitForSelector("text=¿Qué carta han destapado?"); await shot(gm, "07-v52-partida");
await tele.waitForSelector("text=agentes por encontrar · Azul", { timeout: 15000 });
const marc = async () => (await tele.locator('[role=group][aria-label=Marcador]').innerText()).replace(/\s+/g, " ");
ok("tele: marcador 7 rojos / 8 azules, turno azul", /7.*Rojo|7 agentes/.test(await marc()) && (await marc()).includes("8") && (await marc()).includes("turno"), await marc()); await shot(tele, "08-v53-tele-marcador");

// V-56: otro jugador (sin cuenta, otro contexto) entra en la sala física: solo elige equipo
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const pj = await ctx2.newPage(); await pj.goto(`${BASE}/mando/${code}`); await pj.waitForSelector("#name");
ok("V-56: el jugador ve «Equipo» pero no «Rol» ni «Game Master»", (await pj.locator("text=Equipo").count()) > 0 && (await pj.locator("text=Rol").count()) === 0 && (await pj.locator("text=Entrar como Game Master").count()) === 0); await shot(pj, "05c-v56-entrada-jugador");
await ctx2.close();

// 5) Destapar: C3 (rojo) en turno azul → pasa al rojo y el marcador baja
await gm.click('button[aria-label="Destapar C3"]');
await gm.waitForSelector("text=pasa al equipo rojo", { timeout: 10000 }); ok("C3 es un agente rojo: el turno pasa al equipo rojo", true); await shot(gm, "09-v52-c3-rojo");
await tele.waitForSelector("text=C3", { timeout: 10000 });
ok("tele: avisa de la carta y del turno", (await tele.locator("body").innerText()).includes("pasa al equipo rojo")); await shot(tele, "10-v53-tele-c3");
// Deshacer
await gm.click("button:has-text('Deshacer la última')"); await gm.waitForSelector('button[aria-label="Destapar C3"]'); ok("deshacer devuelve C3 sin destapar", true);
// Asesino E3 (índice 14): pierde el equipo en turno (azul) → gana rojo
await gm.click('button[aria-label="Destapar E3"]');
await gm.waitForSelector("text=Gana el equipo rojo", { timeout: 10000 }); ok("el asesino (E3) termina la partida: gana el rojo", true); await shot(gm, "11-v52-fin");
await tele.waitForSelector("text=Gana el equipo rojo"); await shot(tele, "12-v53-tele-fin");
// Nueva ronda → pide otra carta
await gm.click("button:has-text('Nueva ronda')");
await gm.waitForSelector("text=Carta clave", { timeout: 10000 }); ok("nueva ronda vuelve a pedir la carta clave", (await gm.locator('input[type=file]').count()) === 1); await shot(gm, "13-nueva-ronda");

// 6) Privacidad: la tele nunca recibió el color de una carta sin destapar
const filtrada = teleBodies.filter((b) => b.includes('"cards"')).every((b) => { const v = JSON.parse(b); return v.game.phase === "over" || v.game.cards.every((c) => c.revealed || c.key === undefined); }); // al terminar la partida la clave se enseña (regla de siempre)
ok("durante la partida la tele nunca recibió el color de cartas sin destapar (respuestas reales de la API)", teleBodies.length > 0 && filtrada, `${teleBodies.length} respuestas revisadas`);
ok("sin errores de JS", errs.length === 0, errs.join(" | "));
writeFileSync(`${OUT}/resumen.md`, `# Prueba real · tablero físico\n\nBase: ${BASE} (next start, almacén en memoria). Foto: ${FOTO}\n\n${log.join("\n")}\n`);
await browser.close();
process.exit(log.some((l) => l.startsWith("✗")) ? 1 : 0);
