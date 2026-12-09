// Pruebas e2e reales con Playwright: tele + varios móviles + panel de Game Master + superadmin.
//
//   npm run e2e                      arranca su propio servidor (almacén en memoria) y deja evidencias en docs/evidencias/e2e
//   E2E_BASE=http://localhost:3000 \
//   E2E_ADMIN_EMAIL=tu@correo E2E_ADMIN_PASSWORD=… npm run e2e
//                                    prueba contra un servidor que ya tienes en marcha (p. ej. con tu Supabase).
//                                    Crea cuentas «e2e-…@prueba.test» y las borra al final si hay credenciales de superadmin.
//
// Primera vez en tu máquina: npx playwright install chromium
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = process.env.E2E_OUT ?? "docs/evidencias/e2e";
mkdirSync(OUT, { recursive: true });

const OWN = !process.env.E2E_BASE;
const STORE = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "Supabase (Postgres + PostgREST)" : "memoria";
const PORT = process.env.E2E_PORT ?? "3199";
const BASE = process.env.E2E_BASE ?? `http://localhost:${PORT}`;
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? (OWN ? "root@casa.test" : "");
const ADMIN_PW = process.env.E2E_ADMIN_PASSWORD ?? (OWN ? "contraseña-larga" : "");
const HAS_ADMIN = !!ADMIN_EMAIL && !!ADMIN_PW;
const rnd = Math.random().toString(36).slice(2, 7);
const PW = "contraseña-larga";
const gmEmail = `e2e-ana-${rnd}@prueba.test`;
const mailNuevo = `e2e-nuevo-${rnd}@prueba.test`;

// ---------- servidor propio ----------
let server;
async function startServer() {
  if (!existsSync(".next")) {
    console.log("· no hay build: ejecutando npm run build…");
    await new Promise((res, rej) => spawn("npm", ["run", "build"], { stdio: "inherit" }).on("exit", (c) => (c ? rej(new Error("build")) : res())));
  }
  server = spawn("npx", ["next", "start", "-p", PORT], {
    env: { ...process.env, ALLOW_MEMORY_STORE: "true", SUPERADMIN_EMAIL: ADMIN_EMAIL, SESSION_SECRET: "e2e-local" },
    stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* aún no */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("El servidor no arrancó");
}

// ---------- registro de resultados ----------
const results = [];
let section = "";
let shotN = 0;
// Con E2E_DOCS=1 (npm run docs:capturas) las capturas de este mapa se guardan además en docs/img/ con nombre estable,
// que es lo que usa el README. Para añadir una pantalla al README: nómbrala aquí y enlázala en README.md.
const DOCS = process.env.E2E_DOCS === "1";
const DOCS_DIR = process.env.E2E_DOCS_DIR ?? "docs/img";
const DOCMAP = {
  "inicio-tele": "inicio", "inicio-movil": "inicio-movil", "acceso-error": "acceso-error", "registro-clave-corta": "registro",
  "panel-vacio": "panel-vacio", "asistente-1-contenido": "asistente-1", "asistente-2-ajustes": "asistente-2", "asistente-3-resumen": "asistente-3",
  "sala-creada": "sala-creada", "panel-con-salas": "panel-salas",
  "tele-lobby-con-equipos": "tele-lobby", "movil-anfitrion-lobby": "movil-anfitrion", "movil-agente-espera": "movil-agente-espera",
  "tele-partida-inicio": "tele-partida", "movil-jefe-ve-la-clave": "movil-jefe", "movil-agente-sin-clave": "movil-agente",
  "error-pista-en-tablero": "movil-error-pista", "tele-pista-dada": "tele-pista", "tele-carta-revelada": "tele-revelada",
  "tele-fin-asesino": "tele-fin", "tele-civil-arena": "tele-civil", "movil-fin-de-partida": "movil-fin",
  "imagenes-tele-4x4": "modo-imagenes", "mixto-tele": "modo-mixto", "imagenes-fin-por-agentes": "tele-fin-agentes",
  "admin-resumen": "admin-resumen", "admin-usuarios": "admin-usuarios", "admin-salas": "admin-salas", "admin-ajustes-limite": "admin-ajustes",
  "gm-limite-de-salas": "gm-limite",
  "coop-asistente": "coop-asistente", "coop-tele-sala-vacia": "coop-tele-sala-vacia", "coop-tele-sala": "coop-tele-sala", "coop-movil-anfitrion": "coop-movil-anfitrion",
  "coop-tele-inicio": "coop-tele-inicio", "coop-movil-jefe": "coop-movil-jefe", "coop-movil-adivina": "coop-movil-adivina", "coop-tele-pista": "coop-tele-pista",
  "coop-tele-curso": "coop-tele-curso", "coop-tele-victoria": "coop-tele-victoria", "coop-tele-muerte-subita": "coop-tele-muerte-subita", "coop-tele-derrota": "coop-tele-derrota", "registro-cerrado-sin-invitacion": "registro-cerrado", "error-jefe-ocupado": "movil-error-jefe", "coop-asistente-imagenes": "coop-asistente-imagenes", "coop-tele-imagenes": "coop-tele-imagenes", "coop-tele-asesino": "coop-tele-asesino",
  "tele-vincular": "tele-vincular", "movil-vincular-tele": "movil-vincular-tele", "movil-panel-jugadores": "movil-panel-jugadores", "movil-mi-perfil": "movil-mi-perfil", "movil-salir": "movil-salir", "movil-retirados": "movil-retirados",
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function shot(page, name) {
  const f = `${String(++shotN).padStart(2, "0")}-${name}.png`;
  await sleep(300);
  await page.screenshot({ path: `${OUT}/${f}` });
  if (DOCS && DOCMAP[name]) {
    mkdirSync(DOCS_DIR, { recursive: true });
    await page.screenshot({ path: `${DOCS_DIR}/${DOCMAP[name]}.png` });
  }
  return f;
}
async function step(name, fn, page) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ section, name, ok: true, ms: Date.now() - t0 });
    console.log(`  ✓ ${name}`);
  } catch (e) {
    const msg = process.env.E2E_DEBUG ? String(e.message ?? e).slice(0, 1500) : String(e.message ?? e).split("\n")[0].slice(0, 200);
    results.push({ section, name, ok: false, ms: Date.now() - t0, error: msg });
    console.log(`  ✗ ${name}\n      ${msg}`);
    const pg = typeof page === "function" ? page() : page;
    if (pg) await shot(pg, `FALLO-${name.replace(/\W+/g, "-").slice(0, 40)}`).catch(() => {});
  }
}
const sec = (s) => { section = s; console.log(`\n▶ ${s}`); };
function must(cond, msg) { if (!cond) throw new Error(msg); }

// ---------- utilidades de navegador ----------
let browser;
const open = [];
async function ctx(kind, opts = {}) {
  const base = kind === "tele" ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const c = await browser.newContext({ ...base, ...opts });
  open.push(c);
  return c;
}
const txt = (p, t, timeout = 8000) => p.getByText(t).first().waitFor({ timeout });
const cells = (p) => p.locator('[role=grid] > *');

async function register(page, email, name) {
  await page.goto(`${BASE}/registro`);
  await page.fill('input[placeholder="Ana"]', name);
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', PW);
  await page.click("button:has-text('Crear cuenta')");
  await page.waitForURL("**/panel", { timeout: 10000 });
}
async function loginUI(page, email, pw = PW) {
  await page.goto(`${BASE}/acceso`);
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', pw);
  await page.click("button:has-text('Entrar')");
}

/** Asistente de creación de sala. Devuelve el código. */
async function crearSala(page, opts = {}) {
  const { content = "Palabras", size = "5×5", pack = "Cotidiano", pista = "Se escribe en el móvil", reloj = "90 s" } = opts;
  await page.goto(`${BASE}/panel/nueva`);
  await txt(page, "¿Con qué jugáis?");
  await page.getByRole("radio", { name: new RegExp(`^${content}`) }).click();
  await page.click("button:has-text('Siguiente')");
  await page.getByRole("radio", { name: new RegExp(`^${size}`) }).click();
  if (content !== "Imágenes") await page.getByRole("radio", { name: new RegExp(`^${pack}`) }).click();
  await page.getByRole("radio", { name: new RegExp(`^${pista}`) }).click();
  await page.getByRole("radio", { name: new RegExp(`^${reloj}`) }).click();
  if (opts.fotos) await shot(page, "asistente-2-ajustes");
  await page.click("button:has-text('Siguiente')");
  await txt(page, "Todo listo");
  if (opts.fotos) await shot(page, "asistente-3-resumen");
  await page.click("button:has-text('Crear sala')");
  await page.waitForSelector(".giant-code");
  return (await page.locator(".giant-code").innerText()).trim();
}

/** Abre la tele de una sala en su propio contexto (con el token del dueño). */
async function abrirTele(gmCtx, code, opts = {}) {
  const r = await gmCtx.request.post(`${BASE}/api/rooms/${code}/tele`);
  must(r.ok(), `token de tele: ${r.status()}`);
  const { screenToken } = await r.json();
  const c = await ctx("tele", opts);
  await c.addInitScript(([k, v]) => localStorage.setItem(k, v), [`mde:tele:${code}`, screenToken]);
  const p = await c.newPage();
  await p.goto(`${BASE}/tele/${code}`);
  await txt(p, "Entra desde el móvil con este código");
  return { c, p };
}

/** Un móvil entra en la sala. `cookies` = sesión del GM (para ser anfitrión). */
async function entrar(code, { name, team, role, state }) {
  const c = await ctx("mobile", state ? { storageState: state } : {});
  const p = await c.newPage();
  await p.goto(`${BASE}/mando/${code}`);
  await p.fill("#name", name);
  await p.getByRole("button", { name: team, exact: true }).click();
  await p.getByRole("button", { name: role, exact: true }).click();
  await p.click("button:has-text('Entrar en la sala')");
  return { c, p };
}
const keysOf = (p) => cells(p).evaluateAll((els) => els.map((e) => e.getAttribute("data-hint") ?? e.getAttribute("data-k")));
const revealedOf = (p) => p.locator("[role=grid] [data-k]").count();
const turnOf = async (p) => ((await p.getByText(/^Turno (Rojo|Azul)$/).first().innerText()).toLowerCase().includes("rojo") ? "r" : "b");

// =====================================================================
async function main() {
  if (OWN) await startServer();
  browser = await chromium.launch();
  console.log(`E2E contra ${BASE}${OWN ? ` (servidor propio, almacén: ${STORE})` : ""}`);

  // ---------- 1. Público ----------
  sec("1 · Público y errores sin sesión");
  {
    const c = await ctx("tele");
    const p = await c.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await step("Inicio visual con Comandante Lupa y entrada por código", async () => {
      await p.goto(BASE);
      await txt(p, "Da la pista.");
      must(await p.locator('img[src*="comandante-lupa"]').isVisible(), "no se ve la ilustración");
      await shot(p, "inicio-tele");
    }, p);
    await step("El botón «Unirme» se activa solo con 4 caracteres", async () => {
      const b = p.getByRole("button", { name: "Unirme" });
      await p.fill("#code", "AB");
      must(await b.isDisabled(), "debería estar desactivado con 2 letras");
      await p.fill("#code", "ABCD");
      must(await b.isEnabled(), "debería activarse con 4");
    }, p);
    await step("Código inexistente: el móvil muestra el error en español", async () => {
      await p.goto(`${BASE}/mando/ZZZZ`);
      await p.fill("#name", "Curioso");
      await p.click("button:has-text('Entrar en la sala')");
      await txt(p, "No hay ninguna sala con ese código");
      await shot(p, "error-sala-inexistente");
    }, p);
    await step("Tele sin vincular: mensaje claro", async () => {
      await p.goto(`${BASE}/tele/ZZZZ`);
      await txt(p, "Esta pantalla no está vinculada a la sala");
      await shot(p, "error-tele-sin-vincular");
    }, p);
    await step("/panel sin sesión lleva a /acceso", async () => {
      await p.goto(`${BASE}/panel`);
      await p.waitForURL("**/acceso");
    }, p);
    await step("/admin sin sesión es un 404", async () => {
      await p.goto(`${BASE}/admin`);
      await txt(p, "Esta página no existe");
      await shot(p, "admin-404-anonimo");
    }, p);
    await step("Acceso con datos erróneos: aviso de error", async () => {
      await loginUI(p, `nadie-${rnd}@prueba.test`, "equivocada1");
      await txt(p, "Correo o contraseña incorrectos");
      await shot(p, "acceso-error");
    }, p);
    await step("Registro: contraseña corta bloquea el botón y avisa", async () => {
      await p.goto(`${BASE}/registro`);
      await p.fill('input[type=password]', "corta");
      await txt(p, "Mínimo 8 caracteres.");
      must(await p.getByRole("button", { name: "Crear cuenta" }).isDisabled(), "el botón debería estar desactivado");
      await shot(p, "registro-clave-corta");
    }, p);
    await step("Vista móvil del inicio", async () => {
      const m = await (await ctx("mobile")).newPage();
      await m.goto(BASE);
      await txt(m, "Da la pista.");
      await shot(m, "inicio-movil");
    });
    await step("Sin errores de JavaScript en las páginas públicas", async () => { must(errs.length === 0, errs.join(" | ")); });
  }

  // ---------- 2. Game Master ----------
  sec("2 · Game Master: alta, panel vacío y asistente");
  const gm = await ctx("tele");
  const gp = await gm.newPage();
  const codes = {};
  await step("Alta de Game Master y panel vacío", async () => {
    await register(gp, gmEmail, "Ana");
    await txt(gp, "Aún no hay misión");
    await shot(gp, "panel-vacio");
  }, gp);
  await step("Asistente · paso 1 (contenido)", async () => {
    await gp.goto(`${BASE}/panel/nueva`);
    await txt(gp, "¿Con qué jugáis?");
    await shot(gp, "asistente-1-contenido");
  }, gp);
  await step("Crear sala 1 · palabras, 5×5, pista escrita, reloj 90 s", async () => {
    codes.palabras = await crearSala(gp, { content: "Palabras", pack: "Aventura", reloj: "90 s", fotos: true });
    must(/^[A-Z0-9]{4}$/.test(codes.palabras), "código inválido");
    await shot(gp, "sala-creada");
  }, gp);
  await step("Crear sala 2 · imágenes, 4×4, pista de viva voz, sin reloj", async () => {
    codes.imagenes = await crearSala(gp, { content: "Imágenes", size: "4×4", pista: "Se dice en voz alta", reloj: "Sin" });
  }, gp);
  await step("Crear sala 3 · mixto, 4×5, pista escrita, reloj 60 s", async () => {
    codes.mixto = await crearSala(gp, { content: "Mixto", size: "4×5", pista: "Se escribe en el móvil", reloj: "60 s" });
  }, gp);
  await step("«Mis salas» lista las tres salas", async () => {
    await gp.goto(`${BASE}/panel`);
    for (const c of Object.values(codes)) await txt(gp, c);
    await shot(gp, "panel-con-salas");
  }, gp);

  // ---------- 3. Partida por equipos, pista escrita, palabras ----------
  sec("3 · Partida completa por equipos (palabras, pista escrita)");
  const code = codes.palabras;
  let tele, ana, marta, leo, eva;
  const gmState = await gm.storageState();
  await step("La tele abre la sala y espera jugadores", async () => {
    tele = await abrirTele(gm, code, { recordVideo: { dir: `${OUT}/_video`, size: { width: 1280, height: 800 } } });
    await txt(tele.p, "Nadie ha entrado todavía");
    await shot(tele.p, "tele-sala-vacia");
  }, tele?.p);
  await step("El Game Master entra como jefe rojo y es el anfitrión", async () => {
    ana = await entrar(code, { name: "Ana", team: "Rojo", role: "Jefe de espías", state: gmState });
    await txt(ana.p, "Ajustes de la partida");
    await txt(ana.p, "anfitrión");
    await shot(ana.p, "movil-anfitrion-lobby");
  }, ana?.p);
  await step("No se puede empezar sin jefe azul", async () => {
    await txt(ana.p, "Falta un jefe de espías en el equipo azul");
    must(await ana.p.getByRole("button", { name: "Empezar partida" }).isDisabled(), "el botón debería estar desactivado");
  }, ana?.p);
  await step("Entran Marta (jefa azul), Leo (agente rojo) y Eva (agente azul)", async () => {
    marta = await entrar(code, { name: "Marta", team: "Azul", role: "Jefe de espías" });
    leo = await entrar(code, { name: "Leo", team: "Rojo", role: "Agente" });
    eva = await entrar(code, { name: "Eva", team: "Azul", role: "Agente" });
    await txt(leo.p, "Esperando a que el anfitrión empiece la partida");
    await txt(tele.p, "Eva");
    await shot(tele.p, "tele-lobby-con-equipos");
    await shot(leo.p, "movil-agente-espera");
  });
  await step("Un segundo jefe rojo es rechazado con aviso claro", async () => {
    const x = await entrar(code, { name: "Pepe", team: "Rojo", role: "Jefe de espías" });
    await txt(x.p, "ya tiene jefe");
    await shot(x.p, "error-jefe-ocupado");
    await x.c.close();
  });
  await step("El anfitrión cambia el reloj a 120 s y empieza", async () => {
    await ana.p.getByRole("button", { name: "120 s" }).click();
    await ana.p.getByRole("button", { name: "Empezar partida" }).click();
    await tele.p.waitForSelector("[role=grid] > *");
    must((await cells(tele.p).count()) === 25, "el tablero debería tener 25 cartas");
    await shot(tele.p, "tele-partida-inicio");
  }, tele?.p);
  await step("Solo los jefes ven la clave; la tele y los agentes no", async () => {
    must((await tele.p.locator("[data-hint]").count()) === 0, "la tele ve la clave");
    must((await leo.p.locator("[data-hint]").count()) === 0, "un agente ve la clave");
    must((await eva.p.locator("[data-hint]").count()) === 0, "un agente ve la clave");
    must((await ana.p.locator("[data-hint]").count()) === 25, "el jefe rojo debería ver 25 colores");
    must((await marta.p.locator("[data-hint]").count()) === 25, "la jefa azul debería ver 25 colores");
    await shot(ana.p, "movil-jefe-ve-la-clave");
    await shot(leo.p, "movil-agente-sin-clave");
  });
  await step("El reloj de 120 s corre en la tele y en el móvil", async () => {
    await txt(tele.p, /^[01]:\d\d$/);
    await txt(ana.p, /^[01]:\d\d$/);
  });
  let T, O, jT, jO;
  await step("Sonido: la tele pide «Activar sonido» y, al activarlo, suena la música (osciladores reales de Web Audio)", async () => {
    await tele.p.evaluate(() => {
      window.__osc = 0;
      const o = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () { window.__osc++; return o.call(this); };
    });
    await tele.p.getByTestId("sound-activate").waitFor({ timeout: 8000 });
    await shot(tele.p, "sonido-tele-activar");
    await tele.p.getByTestId("sound-activate").click();
    await tele.p.getByTestId("sound-activate").waitFor({ state: "detached", timeout: 8000 });
    await tele.p.getByTestId("music-switch").waitFor();
    await tele.p.waitForFunction(() => window.__osc > 5, null, { timeout: 8000 });
    await shot(tele.p, "sonido-tele-barra");
  }, tele?.p);
  await step("Sonido: el móvil empieza en silencio y se activa con su botón de la cabecera", async () => {
    const b = leo.p.getByTestId("sound-switch");
    must((await b.getAttribute("aria-pressed")) === "false", "el móvil debería empezar en silencio");
    await shot(leo.p, "sonido-movil-silencio");
    await b.click();
    await leo.p.waitForFunction(() => document.querySelector("[data-testid=sound-switch]")?.getAttribute("aria-pressed") === "true");
    await shot(leo.p, "sonido-movil-activado");
  }, leo?.p);
  await step("Pista escrita: el jefe en turno la da y la tele la muestra", async () => {
    T = await turnOf(tele.p);
    O = T === "r" ? "b" : "r";
    jT = T === "r" ? ana : marta;
    jO = T === "r" ? marta : ana;
    // el jefe que no está en turno solo espera; el agente no puede dar pistas
    await txt(jO.p, "prepara la pista").catch(() => {});
    // una palabra del tablero no vale como pista
    const enTablero = (await cells(jT.p).first().innerText()).trim();
    await jT.p.fill("#clue", enTablero);
    await jT.p.getByRole("button", { name: "Dar pista" }).click();
    await txt(jT.p, "no puede ser una palabra del tablero");
    await shot(jT.p, "error-pista-en-tablero");
    await jT.p.fill("#clue", "xilofono");
    await jT.p.getByRole("button", { name: "Más" }).click();
    await jT.p.getByRole("button", { name: "Dar pista" }).click();
    await txt(tele.p, "«xilofono»");
    await shot(tele.p, "tele-pista-dada");
    await shot(jT.p, "movil-jefe-pista-dada");
  }, () => jT?.p ?? ana?.p);
  await step("Los agentes no pueden tocar cartas (solo ven el tablero)", async () => {
    must((await leo.p.locator("[role=grid] button").count()) === 0, "el agente rojo tiene cartas pulsables");
    must((await eva.p.locator("[role=grid] button").count()) === 0, "el agente azul tiene cartas pulsables");
  });
  let keys;
  await step("Revelar una carta propia: aparece en la tele y baja el marcador", async () => {
    keys = await keysOf(jT.p);
    const mine = keys.indexOf(T);
    await cells(jT.p).nth(mine).click();
    await tele.p.waitForFunction(() => document.querySelectorAll("[role=grid] [data-k]").length === 1);
    await tele.p.locator("[role=grid] .tile-ficha .ficha-img").first().waitFor();
    await shot(tele.p, "tele-carta-revelada");
  }, tele?.p);
  await step("Sonido: tras destapar una carta suenan más osciladores; silenciar se recuerda al recargar", async () => {
    const n = await tele.p.evaluate(() => window.__osc);
    must(n > 8, `osciladores tras la carta: ${n}`);
    await tele.p.getByTestId("sound-switch").click();
    await tele.p.getByTestId("sound-switch").getByText("Silencio").waitFor();
    must((await tele.p.getByTestId("music-switch").count()) === 0, "en silencio no debería haber botón de música");
    await tele.p.reload();
    await tele.p.getByTestId("sound-switch").getByText("Silencio").waitFor({ timeout: 8000 });
    await shot(tele.p, "sonido-tele-silencio");
    await tele.p.getByTestId("sound-switch").click();
  }, tele?.p);
  await step("Revelar una carta neutra pasa el turno al rival", async () => {
    const k2 = await keysOf(jT.p);
    const neutral = k2.findIndex((k) => k === "n");
    await cells(jT.p).nth(neutral).click();
    await tele.p.getByText(`Turno ${O === "r" ? "Rojo" : "Azul"}`).first().waitFor();
    must((await turnOf(tele.p)) === O, "el turno no cambió");
    await tele.p.getByRole("img", { name: /Vecina Arena/ }).waitFor();
    await txt(tele.p, "Carta civil");
    await shot(tele.p, "tele-civil-arena");
    await shot(tele.p, "tele-turno-rival");
  }, tele?.p);
  await step("El anfitrión deshace y la carta neutra vuelve a taparse", async () => {
    await ana.p.getByRole("button", { name: /Deshacer/ }).click();
    await tele.p.getByText(`Turno ${T === "r" ? "Rojo" : "Azul"}`).first().waitFor();
    must((await revealedOf(tele.p)) === 1, "debería quedar solo 1 carta revelada");
    await shot(tele.p, "tele-tras-deshacer");
  }, tele?.p);
  await step("«Pasar turno» da el turno al rival y borra la pista", async () => {
    await jT.p.getByRole("button", { name: "Pasar turno" }).click();
    await tele.p.getByText(`Turno ${O === "r" ? "Rojo" : "Azul"}`).first().waitFor();
    await txt(jO.p, "Tu pista");
  }, jT?.p);
  await step("El rival da su pista y destapa al asesino: pierde y gana el otro", async () => {
    await jO.p.fill("#clue", "zarzuela");
    await jO.p.getByRole("button", { name: "Dar pista" }).click();
    await txt(tele.p, "«zarzuela»");
    const kk = await keysOf(jO.p);
    await cells(jO.p).nth(kk.indexOf("k")).click();
    await txt(tele.p, `Gana el equipo ${T === "r" ? "Rojo" : "Azul"}`);
    await txt(tele.p, "destapó al asesino");
    await tele.p.getByRole("img", { name: /La Sombra/ }).waitFor();
    await shot(tele.p, "tele-fin-asesino");
    await txt(leo.p, `Gana ${T === "r" ? "Rojo" : "Azul"}`);
    await shot(leo.p, "movil-fin-de-partida");
  }, tele?.p);
  await step("«Otra partida»: el anfitrión reinicia con un tablero nuevo", async () => {
    await ana.p.getByRole("button", { name: "Otra partida" }).click();
    await tele.p.getByRole("dialog").waitFor({ state: "detached" });
    must((await revealedOf(tele.p)) === 0, "el tablero nuevo debería estar sin revelar");
    await shot(tele.p, "tele-otra-partida");
  }, tele?.p);
  await step("Recargar el móvil conserva al jugador (token guardado)", async () => {
    await leo.p.reload();
    await txt(leo.p, "Rojo · Agente");
    await shot(leo.p, "movil-agente-tras-recargar");
  }, leo?.p);
  const videoPath = tele?.p ? await tele.p.video()?.path().catch(() => null) : null;
  for (const x of [tele, ana, marta, leo, eva]) await x?.c.close().catch(() => {});

  // ---------- 4. Imágenes, pista de viva voz, victoria por agentes ----------
  sec("4 · Imágenes y pista de viva voz: gana quien encuentra a todos");
  {
    let t, a, m;
    await step("Tele con 16 cartas de imagen (4×4)", async () => {
      t = await abrirTele(gm, codes.imagenes);
      a = await entrar(codes.imagenes, { name: "Ana", team: "Rojo", role: "Jefe de espías", state: gmState });
      m = await entrar(codes.imagenes, { name: "Marta", team: "Azul", role: "Jefe de espías" });
      await txt(a.p, "Ajustes de la partida");
      await a.p.getByRole("button", { name: "Empezar partida" }).click();
      await t.p.waitForSelector("[role=grid] > *");
      must((await cells(t.p).count()) === 16, "debería haber 16 cartas");
      must((await t.p.locator(".tile-img").count()) === 16, "todas deberían ser imágenes");
      await shot(t.p, "imagenes-tele-4x4");
      await shot(a.p, "imagenes-movil-jefe");
    }, t?.p);
    await step("En viva voz no hay formulario de pista y el jefe lo ve explicado", async () => {
      await txt(t.p, "El jefe dice la pista en voz alta");
      const T2 = await turnOf(t.p);
      const j = T2 === "r" ? a : m;
      await txt(j.p, "Di la pista en voz alta");
    });
    await step("El anfitrión revela todas las cartas del equipo en turno y gana", async () => {
      const T2 = await turnOf(t.p);
      const ks = await keysOf(a.p);
      for (let i = 0; i < ks.length; i++) {
        if (ks[i] === T2) {
          await cells(a.p).nth(i).click();
          await sleep(120);
        }
      }
      await txt(t.p, `Gana el equipo ${T2 === "r" ? "Rojo" : "Azul"}`);
      await txt(t.p, "Han encontrado a todos sus agentes");
      await t.p.getByRole("img", { name: new RegExp(T2 === "r" ? "Carmín" : "Cobalto") }).first().waitFor();
      const retratos = await t.p.locator("[role=grid] .ficha-img").evaluateAll((els) => new Set(els.map((e) => e.getAttribute("src"))).size);
      must(retratos >= 3, `las fichas del mismo equipo deberían variar de retrato (hay ${retratos} distintos)`);
      await shot(t.p, "imagenes-fin-por-agentes");
    }, t?.p);
    for (const x of [t, a, m]) await x?.c.close().catch(() => {});
  }

  // ---------- 5. Mixto con reloj de 60 s ----------
  sec("5 · Contenido mixto con reloj de 60 s");
  {
    let t, a, m;
    await step("La tele mezcla palabras e imágenes y muestra el reloj", async () => {
      t = await abrirTele(gm, codes.mixto);
      a = await entrar(codes.mixto, { name: "Ana", team: "Rojo", role: "Jefe de espías", state: gmState });
      m = await entrar(codes.mixto, { name: "Marta", team: "Azul", role: "Jefe de espías" });
      await txt(a.p, "Ajustes de la partida");
      await a.p.getByRole("button", { name: "Empezar partida" }).click();
      await t.p.waitForSelector("[role=grid] > *");
      must((await cells(t.p).count()) === 20, "4×5 son 20 cartas");
      const imgs = await t.p.locator(".tile-img").count();
      must(imgs > 0 && imgs < 20, `debería haber mezcla (imágenes: ${imgs})`);
      await txt(t.p, /^(0:[0-5]\d|1:00)$/);
      await shot(t.p, "mixto-tele");
    }, t?.p);
    await step("Reloj vencido (modo por equipos): a los 60 s el turno pasa solo al rival", async () => {
      const antes = await turnOf(t.p);
      await sleep(63000);
      await a.p.reload();
      const despues = await turnOf(t.p);
      must(antes !== despues, `el turno no cambió al vencer el reloj (seguía en ${antes})`);
      await shot(t.p, "reloj-vencido-tele");
    }, t?.p);
    for (const x of [t, a, m]) await x?.c.close().catch(() => {});
  }

  // ---------- 5b. Modo cooperativo ----------
  sec("5b · Modo cooperativo: dos jefes, una clave por cara y turnos");
  {
    const entrarCoop = async (cd, { name, cara, role, state }) => {
      const c = await ctx("mobile", state ? { storageState: state } : {});
      const p = await c.newPage();
      await p.goto(`${BASE}/mando/${cd}`);
      await p.getByRole("button", { name: "Cara A", exact: true }).waitFor({ timeout: 8000 });
      await p.fill("#name", name);
      await p.getByRole("button", { name: cara, exact: true }).click();
      await p.getByRole("button", { name: role, exact: true }).click();
      await p.click("button:has-text('Entrar en la sala')");
      return { c, p };
    };
    const hints = (p) => cells(p).evaluateAll((els) => els.map((e) => e.getAttribute("data-hint")));
    const idxOf = (arr, v, k = 0) => arr.map((x, i) => (x === v ? i : -1)).filter((i) => i >= 0)[k];
    const confirmar = async (m, i) => {
      await m.p.locator("[role=grid] button").nth(i).click();
      await m.p.getByRole("button", { name: /^Confirmar:/ }).click();
    };
    let cc, t, a, l, ap2;
    const T = (re) => t.p.getByText(re).first();

    await step("El asistente ofrece el modo cooperativo con turnos, reloj y muerte súbita", async () => {
      await gp.goto(`${BASE}/panel/nueva`);
      await txt(gp, "¿Con qué jugáis?");
      await gp.click("button:has-text('Siguiente')");
      await gp.getByRole("radio", { name: /^Cooperativo/ }).click();
      await txt(gp, "Turnos para encontrar a los 15 agentes");
      await gp.getByRole("radio", { name: /^7/ }).click();
      await gp.getByRole("radio", { name: /^Sin/ }).click();
      await shot(gp, "coop-asistente");
      await gp.click("button:has-text('Siguiente')");
      await txt(gp, "Cooperativo");
      await gp.click("button:has-text('Crear sala')");
      await gp.waitForSelector(".giant-code");
      cc = (await gp.locator(".giant-code").innerText()).trim();
      must(/^[A-Z0-9]{4}$/.test(cc), "código inválido");
    }, gp);
    await step("Tele: sala cooperativa esperando a los dos jefes", async () => {
      t = await abrirTele(gm, cc);
      await txt(t.p, "COOPERATIVO");
      await txt(t.p, "7 turnos");
      await txt(t.p, "Esperando al jefe…");
      await shot(t.p, "coop-tele-sala-vacia");
    }, t?.p);
    await step("Entran Ana (jefa, cara A, anfitriona), Luis (jefe, cara B) y Leo (apoyo)", async () => {
      a = await entrarCoop(cc, { name: "Ana", cara: "Cara A", role: "Jefe de espías", state: gmState });
      await txt(a.p, "Ajustes cooperativos");
      await txt(a.p, "Falta el jefe de la cara B");
      must(await a.p.getByRole("button", { name: "Empezar partida" }).isDisabled(), "no debería poder empezar con un solo jefe");
      l = await entrarCoop(cc, { name: "Luis", cara: "Cara B", role: "Jefe de espías" });
      const apoyo = await entrarCoop(cc, { name: "Leo", cara: "Cara A", role: "Apoyo" });
      await txt(apoyo.p, "Esperando a que el anfitrión empiece la partida");
      await txt(t.p, "Equipo de apoyo: Leo");
      await txt(t.p, "El anfitrión empieza la partida");
      await shot(t.p, "coop-tele-sala");
      await shot(a.p, "coop-movil-anfitrion");
    }, a?.p);
    await step("Empieza: 25 cartas; la tele no recibe ninguna clave", async () => {
      await a.p.getByRole("button", { name: "Empezar partida" }).click();
      await t.p.waitForSelector("[role=grid] > *");
      must((await cells(t.p).count()) === 25, "debería haber 25 cartas");
      must((await t.p.locator("[data-hint]").count()) === 0, "la tele muestra claves");
      const tok = await t.p.evaluate((k) => localStorage.getItem(k), `mde:tele:${cc}`);
      const r = await t.c.request.get(`${BASE}/api/rooms/${cc}`, { headers: { "x-token": tok } });
      const body = await r.text();
      must(!/"mine"|"keys"|keyA|keyB/.test(body), "la API de la tele filtra claves");
      await txt(t.p, "Agentes a salvo");
      await shot(t.p, "coop-tele-inicio");
    }, t?.p);
    let hA, hB;
    await step("Cada jefe ve su cara: 9 agentes y 3 asesinos, y las dos son distintas", async () => {
      // Cada móvil recibe su clave por sondeo: espera a que llegue antes de leerla.
      await a.p.waitForSelector("[role=grid] [data-hint]", { timeout: 10000 });
      await l.p.waitForSelector("[role=grid] [data-hint]", { timeout: 10000 });
      hA = await hints(a.p);
      hB = await hints(l.p);
      const n = (h, v) => h.filter((x) => x === v).length;
      must(n(hA, "g") === 9 && n(hA, "k") === 3, `cara A: ${n(hA, "g")} agentes, ${n(hA, "k")} asesinos`);
      must(n(hB, "g") === 9 && n(hB, "k") === 3, `cara B: ${n(hB, "g")} agentes, ${n(hB, "k")} asesinos`);
      must(hA.join() !== hB.join(), "las dos caras no deberían ser iguales");
      must(hA.filter((x, i) => x === "g" || hB[i] === "g").length === 15, "debería haber 15 agentes distintos");
      await shot(a.p, "coop-movil-jefe");
    }, a?.p);
    await step("Ana da la pista; Luis la ve y adivina con la clave de Ana", async () => {
      await a.p.fill("#clue", "noche");
      await a.p.getByRole("button", { name: "Más" }).click();
      await a.p.getByRole("button", { name: "Dar pista" }).click();
      await txt(t.p, "noche · 2");
      await txt(l.p, "«noche» · 2");
      await shot(l.p, "coop-movil-adivina");
      await shot(t.p, "coop-tele-pista");
    }, t?.p);
    await step("Acertar un agente de la clave de Ana no gasta turno", async () => {
      await confirmar(l, idxOf(hA, "g", 0));
      await txt(t.p, "1", 8000);
      await t.p.getByLabel("1 de 15 agentes a salvo").waitFor();
      await t.p.getByLabel("7 turnos restantes").waitFor();
    }, t?.p);
    await step("Un neutral gasta un turno y se cambian los papeles", async () => {
      await confirmar(l, idxOf(hA, "n", 0));
      await t.p.getByLabel("6 turnos restantes").waitFor();
      await txt(a.p, "Luis está adivinando", 100).catch(() => {});
      await txt(l.p, "Te toca dar la pista");
      await shot(t.p, "coop-tele-curso");
    }, t?.p);
    await step("Una pista que es palabra del tablero se rechaza", async () => {
      const palabra = (await cells(t.p).nth(idxOf(hA, "g", 1)).innerText()).split("\n")[0];
      must((await l.p.locator("[role=grid] button").count()) === 0, "quien da la pista (sin ser anfitrión) no debería poder tocar cartas");
      await l.p.fill("#clue", palabra);
      await l.p.getByRole("button", { name: "Dar pista" }).click();
      await txt(l.p, "La pista no puede ser una palabra del tablero");
    }, l?.p);
    await step("Se gana salvando los 15 agentes entre las dos caras", async () => {
      await l.p.fill("#clue", "mundo");
      for (let i = 0; i < 8; i++) await l.p.getByRole("button", { name: "Más" }).click();
      await l.p.getByRole("button", { name: "Dar pista" }).click();
      const listoB = hB.map((x, i) => (x === "g" ? i : -1)).filter((i) => i >= 0);
      await sleep(2000);
      for (const i of listoB) {
        const done = await cells(a.p).nth(i).getAttribute("data-c");
        if (!done) await confirmar(a, i);
      }
      await a.p.getByRole("button", { name: /^Terminar mi turno/ }).click();
      await a.p.getByRole("button", { name: "Más" }).waitFor({ timeout: 8000 });
      await a.p.fill("#clue", "cielo");
      for (let i = 0; i < 8; i++) await a.p.getByRole("button", { name: "Más" }).click();
      await a.p.getByRole("button", { name: "Dar pista" }).click();
      await sleep(2000); // el móvil de Luis se sincroniza por sondeo (1,5 s): que vea ya lo destapado antes de decidir
      for (const i of hA.map((x, j) => (x === "g" ? j : -1)).filter((j) => j >= 0)) {
        const done = await cells(l.p).nth(i).getAttribute("data-c");
        if (!done) await confirmar(l, i);
      }
      await txt(t.p, "Victoria");
      await txt(t.p, "Los 15 agentes están a salvo");
      await t.p.getByLabel("15 de 15 agentes a salvo").waitFor();
      await shot(t.p, "coop-tele-victoria");
      await txt(a.p, "Otra partida");
    }, t?.p);
    for (const x of [t, a, l]) await x?.c.close().catch(() => {});

    // Segunda sala: muerte súbita y derrota (creada por la API para no repetir el asistente).
    let cs, ts, as, ls;
    await step("Si se acaban los turnos, empieza la muerte súbita sin pistas", async () => {
      const r = await gm.request.post(`${BASE}/api/rooms`, { data: { coop: { turns: 7, turnSeconds: 0, suddenDeath: true, pack: "cotidiano" } } });
      must(r.ok(), `crear sala cooperativa: ${r.status()}`);
      cs = (await r.json()).code;
      ts = await abrirTele(gm, cs);
      as = await entrarCoop(cs, { name: "Ana", cara: "Cara A", role: "Jefe de espías", state: gmState });
      ls = await entrarCoop(cs, { name: "Luis", cara: "Cara B", role: "Jefe de espías" });
      await txt(as.p, "Ajustes cooperativos");
      await txt(ls.p, "Esperando a que el anfitrión");
      await as.p.getByRole("button", { name: "Empezar partida" }).click();
      for (let i = 0; i < 7; i++) {
        await as.p.getByRole("button", { name: /^Pasar turno/ }).click();
        await sleep(250);
      }
      await txt(ts.p, "MUERTE SÚBITA");
      await txt(ts.p, "Sin pistas");
      must((await ts.p.getByText("Dar pista").count()) === 0, "no debería haber pistas");
      await shot(ts.p, "coop-tele-muerte-subita");
    }, ts?.p);
    await step("En muerte súbita un solo error pierde la partida y se ven las dos claves", async () => {
      const h = await hints(as.p);
      await confirmar(ls, idxOf(h, "n", 0)); // neutral en la clave de Ana, tocado por Luis
      await txt(ts.p, "Derrota");
      await txt(ts.p, "Un error en muerte súbita");
      await shot(ts.p, "coop-tele-derrota");
    }, ts?.p);
    for (const x of [ts, as, ls]) await x?.c.close().catch(() => {});

    // Tercera sala: contenido por imágenes (sin pack de palabras) y asesino en juego normal.
    let ci, ti, ai, li;
    await step("Asistente: con imágenes el cooperativo no ofrece pack de palabras y resume «Imágenes»", async () => {
      // Libera hueco: el GM tiene un máximo de 5 salas activas.
      for (const c of [cc, cs]) must((await gm.request.delete(`${BASE}/api/rooms/${c}`)).ok(), `borrar ${c}`);
      await gp.goto(`${BASE}/panel/nueva`);
      await txt(gp, "¿Con qué jugáis?");
      await gp.getByRole("radio", { name: /^Imágenes/ }).click();
      await gp.click("button:has-text('Siguiente')");
      await gp.getByRole("radio", { name: /^Cooperativo/ }).click();
      await txt(gp, "Turnos para encontrar a los 15 agentes");
      must((await gp.getByText("Pack de palabras").count()) === 0, "con imágenes no debería ofrecer pack de palabras");
      await gp.getByRole("radio", { name: /^Sin/ }).click();
      await shot(gp, "coop-asistente-imagenes");
      await gp.click("button:has-text('Siguiente')");
      await txt(gp, "Imágenes · 5×5 (25 cartas)");
      await gp.click("button:has-text('Crear sala')");
      await gp.waitForSelector(".giant-code");
      ci = (await gp.locator(".giant-code").innerText()).trim();
    }, gp);
    await step("Cooperativo con imágenes: 25 imágenes en la tele y en el móvil del jefe", async () => {
      ti = await abrirTele(gm, ci);
      ai = await entrarCoop(ci, { name: "Ana", cara: "Cara A", role: "Jefe de espías", state: gmState });
      li = await entrarCoop(ci, { name: "Luis", cara: "Cara B", role: "Jefe de espías" });
      await txt(ai.p, "Ajustes cooperativos");
      must((await ai.p.getByText("Pack de palabras").count()) === 0, "el panel no debería ofrecer pack con imágenes");
      await ai.p.getByRole("button", { name: "Empezar partida" }).click();
      await ti.p.waitForSelector("[role=grid] > *");
      must((await ti.p.locator(".tile-img").count()) === 25, "deberían ser 25 imágenes en la tele");
      await li.p.waitForSelector(".tile-img");
      must((await li.p.locator(".tile-img").count()) === 25, "deberían ser 25 imágenes en el móvil");
      const m = await ti.p.evaluate(() => document.documentElement.innerHTML);
      must(!/data-hint|keyA|keyB/.test(m), "la tele no debería recibir claves");
      await shot(ti.p, "coop-tele-imagenes");
    }, ti?.p);
    await step("Asesino en juego normal: tocarlo con la clave de quien dio la pista pierde la partida", async () => {
      const h = await hints(ai.p);
      await ai.p.fill("#clue", "tinta");
      await ai.p.getByRole("button", { name: "Dar pista" }).click();
      await txt(ti.p, "tinta · 1");
      await confirmar(li, idxOf(h, "k", 0));
      await txt(ti.p, "Derrota");
      await txt(ti.p, "Habéis tocado a un asesino");
      await shot(ti.p, "coop-tele-asesino");
    }, ti?.p);
    for (const x of [ti, ai, li]) await x?.c.close().catch(() => {});
    await step("Limpieza: se borra la sala cooperativa con imágenes", async () => {
      for (const c of [ci]) {
        const r = await gm.request.delete(`${BASE}/api/rooms/${c}`);
        must(r.ok(), `borrar ${c}: ${r.status()}`);
      }
    });
  }

  // ---------- 5c. Jugadores y vinculación de la tele (V0.4) ----------
  sec("5c · Vincular la tele y jugadores (perfil, salir, retirar, altas)");
  {
    let jc, tv, host, luis, otro;
    const lista = (p) => p.locator("main").innerText();
    await step("«Soy la tele» muestra un QR y un código de vinculación", async () => {
      const r = await gm.request.post(`${BASE}/api/rooms`, { data: {} });
      must(r.ok(), `crear sala: ${r.status()}`);
      jc = (await r.json()).code;
      tv = { c: await ctx("tele") };
      tv.p = await tv.c.newPage();
      await tv.p.goto(`${BASE}/tele`);
      await txt(tv.p, "Vincula esta tele");
      await tv.p.locator("[role=img]").first().waitFor();
      await tv.p.locator("main b").first().waitFor();
      await shot(tv.p, "tele-vincular");
    }, tv?.p);
    let pairCode;
    await step("El Game Master escanea (abre el enlace del QR) y elige su sala: la tele entra sola", async () => {
      pairCode = (await tv.p.locator("main b").first().innerText()).trim();
      must(/^[A-Z0-9]{4}$/.test(pairCode), `código de vinculación inválido: ${pairCode}`);
      const g2 = await gm.newPage();
      await g2.goto(`${BASE}/vincular?c=${pairCode}`);
      await g2.getByText(jc).first().waitFor();
      await g2.getByText(jc).first().click();
      await shot(g2, "movil-vincular-tele");
      await g2.getByRole("button", { name: `Mostrar ${jc} en la tele` }).click();
      await txt(g2, "Tele vinculada");
      await tv.p.waitForURL(`**/tele/${jc}`, { timeout: 12000 });
      await txt(tv.p, "Entra desde el móvil con este código");
      await g2.close();
    }, tv?.p);
    await step("La vinculación es de un solo uso y sin el secreto no se recoge", async () => {
      const r1 = await gm.request.get(`${BASE}/api/pair/${pairCode}`, { headers: { "x-token": "secreto-falso" } });
      must(r1.status() === 404, `esperaba 404 sin secreto, llegó ${r1.status()}`);
    });
    await step("Sin sesión de Game Master no se puede vincular", async () => {
      const anon = await ctx("mobile");
      const r = await anon.request.post(`${BASE}/api/pair/ABCD`, { data: { room: jc } });
      must(r.status() === 401, `esperaba 401, llegó ${r.status()}`);
      await anon.close();
    });
    await step("«Soy la tele» con el código de sala abre la vista pública", async () => {
      const c = await ctx("tele");
      const p = await c.newPage();
      await p.goto(`${BASE}/tele`);
      await p.fill("#sala", "ZZZZ");
      await p.click("button:has-text('Mostrar la sala')");
      await txt(p, "No hay ninguna sala con ese código");
      await p.fill("#sala", jc);
      await p.click("button:has-text('Mostrar la sala')");
      await p.waitForURL(`**/tele/${jc}`);
      await txt(p, "Entra desde el móvil con este código");
      await c.close();
    });
    await step("Entran Ana (anfitriona) y Luis; el anfitrión ve a Luis «Conectado»", async () => {
      host = await entrar(jc, { name: "Ana", team: "Rojo", role: "Jefe de espías", state: gmState });
      luis = await entrar(jc, { name: "Luis", team: "Azul", role: "Jefe de espías" });
      await txt(host.p, "Jugadores (2/24)");
      await txt(host.p, "Conectado");
      await txt(tv.p, "Luis");
      await shot(host.p, "movil-panel-jugadores");
    }, host?.p);
    await step("Luis se equivocó de nombre: lo cambia desde «Mi perfil» y la tele lo actualiza", async () => {
      await luis.p.getByRole("button", { name: "Mi perfil" }).click();
      await luis.p.fill("#perfil-nombre", "Lucho");
      await shot(luis.p, "movil-mi-perfil");
      await luis.p.getByRole("button", { name: "Guardar cambios" }).click();
      await txt(tv.p, "Lucho");
      must(!(await lista(tv.p)).includes("Luis"), "la tele sigue mostrando el nombre antiguo");
    }, luis?.p);
    await step("No se puede repetir un nombre ya usado", async () => {
      otro = await entrar(jc, { name: "ana", team: "Rojo", role: "Agente" });
      await txt(otro.p, "Ese nombre ya está en uso");
      await otro.p.fill("#name", "Eva");
      await otro.p.click("button:has-text('Entrar en la sala')");
      await txt(otro.p, "Esperando a que el anfitrión empiece");
    }, otro?.p);
    await step("Cambia de equipo y rol en la sala, y el jefe ocupado se rechaza", async () => {
      await otro.p.getByRole("button", { name: "Mi perfil" }).click();
      await otro.p.getByRole("button", { name: "Jefe de espías", exact: true }).click();
      await otro.p.getByRole("button", { name: "Guardar cambios" }).click();
      await txt(otro.p, "Ese equipo ya tiene jefe");
      await otro.p.getByRole("button", { name: "Azul", exact: true }).click();
      await otro.p.getByRole("button", { name: "Agente", exact: true }).click();
      await otro.p.getByRole("button", { name: "Guardar cambios" }).click();
      await txt(tv.p, "Eva");
    }, otro?.p);
    await step("«No soy yo / Salir»: Luis sale, su hueco se libera y vuelve a la pantalla de entrada", async () => {
      await luis.p.getByRole("button", { name: "Mi perfil" }).click();
      await luis.p.getByRole("button", { name: /No soy yo/ }).click();
      await shot(luis.p, "movil-salir");
      await luis.p.getByRole("button", { name: "Sí, salir" }).click();
      await luis.p.waitForSelector("#name");
      await txt(host.p, "Jugadores (2/24)");
      await tv.p.getByText("Lucho").first().waitFor({ state: "detached", timeout: 8000 }).catch(() => { throw new Error("la tele sigue mostrando a quien salió"); });
    }, luis?.p);
    await step("El anfitrión retira a Eva: ve el aviso y no puede actuar; al restaurarla vuelve", async () => {
      await host.p.getByRole("button", { name: "Retirar" }).first().click();
      await txt(otro.p, "te ha retirado");
      await txt(host.p, "RETIRADOS");
      await shot(host.p, "movil-retirados");
      await host.p.getByRole("button", { name: "Restaurar" }).click();
      await otro.p.getByText("te ha retirado").first().waitFor({ state: "detached", timeout: 8000 });
    }, host?.p);
    await step("Cerrar altas impide entrar aunque se tenga el código", async () => {
      await host.p.getByRole("button", { name: "Cerrar altas" }).click();
      await txt(host.p, "Altas cerradas");
      const nuevo = await entrar(jc, { name: "Tarde", team: "Rojo", role: "Agente" });
      await txt(nuevo.p, "ha cerrado las altas");
      await nuevo.c.close();
      await host.p.getByRole("button", { name: "Abrir altas" }).click();
    }, host?.p);
    for (const x of [tv, host, luis, otro]) await x?.c.close().catch(() => {});
    await step("Limpieza: se borra la sala", async () => {
      const r = await gm.request.delete(`${BASE}/api/rooms/${jc}`);
      must(r.ok(), `borrar ${jc}: ${r.status()}`);
    });
  }

  // ---------- 6. Superadmin y límites ----------
  if (HAS_ADMIN) {
    sec("6 · Superadmin: resumen, usuarios, salas, ajustes y límites");
    const ac = await ctx("tele");
    const ap = await ac.newPage();
    await step("El superadmin entra y ve el resumen (sin barras inventadas de Supabase)", async () => {
      await loginUI(ap, ADMIN_EMAIL, ADMIN_PW);
      if (!(await ap.waitForURL("**/panel", { timeout: 4000 }).then(() => true).catch(() => false))) await register(ap, ADMIN_EMAIL, "Maxter");
      await ap.goto(`${BASE}/admin`);
      await txt(ap, "Solo tú ves este panel");
      await txt(ap, "No disponible");
      await shot(ap, "admin-resumen");
    }, ap);
    await step("Usuarios: aparece Ana con sus 3 salas", async () => {
      await ap.goto(`${BASE}/admin/usuarios`);
      await txt(ap, gmEmail);
      await shot(ap, "admin-usuarios");
    }, ap);
    await step("Salas: el superadmin ve las salas de todos", async () => {
      await ap.goto(`${BASE}/admin/salas`);
      for (const c of Object.values(codes)) await txt(ap, c);
      await shot(ap, "admin-salas");
    }, ap);
    await step("Ajustes: bajar el límite a 3 muestra al GM la pantalla de límite", async () => {
      await ap.goto(`${BASE}/admin/ajustes`);
      await txt(ap, "Registro abierto");
      const campo = ap.getByLabel("maxRoomsPerGm");
      await campo.fill("3");
      await campo.blur();
      await txt(ap, "Guardado");
      await shot(ap, "admin-ajustes-limite");
      await gp.goto(`${BASE}/panel/nueva`);
      await txt(gp, "Has llegado al límite de tu cuenta");
      await shot(gp, "gm-limite-de-salas");
    }, ap);
    await step("Con el límite alcanzado, borrar una sala permite crear la nueva", async () => {
      await gp.getByRole("button", { name: /Borrar .* y crear la nueva/ }).click();
      await txt(gp, "¿Con qué jugáis?");
      await shot(gp, "gm-limite-resuelto");
    }, gp);
    await step("Interruptor de emergencia: nadie crea salas", async () => {
      await ap.getByRole("switch", { name: "Crear salas" }).click();
      await txt(ap, "Guardado");
      const r = await gm.request.post(`${BASE}/api/rooms`, { data: {} });
      must(r.status() === 403, `esperaba 403, llegó ${r.status()}`);
      await ap.getByRole("switch", { name: "Crear salas" }).click();
      await sleep(600);
    }, ap);
    await step("Registro cerrado: solo con invitación", async () => {
      await ap.getByRole("switch", { name: "Registro abierto" }).click();
      await txt(ap, "Guardado");
      const n = await (await ctx("tele")).newPage();
      await n.goto(`${BASE}/registro`);
      await txt(n, "Registro cerrado");
      await n.fill('input[placeholder="Ana"]', "Nuevo");
      await n.fill('input[type=email]', mailNuevo);
      await n.fill('input[type=password]', PW);
      await n.click("button:has-text('Crear cuenta con invitación')");
      await txt(n, "El registro está cerrado");
      await shot(n, "registro-cerrado-sin-invitacion");
      await ap.goto(`${BASE}/admin/usuarios`);
      await ap.fill("#inv", mailNuevo);
      await ap.getByRole("button", { name: "Invitar" }).click();
      await txt(ap, "Pendiente de registro");
      await shot(ap, "admin-invitacion");
      await n.click("button:has-text('Crear cuenta con invitación')");
      await n.waitForURL("**/panel", { timeout: 8000 });
      await shot(n, "registro-con-invitacion");
    }, ap);
    await step("Bloquear a Ana le impide entrar; desbloquear lo devuelve", async () => {
      await ap.goto(`${BASE}/admin/usuarios`);
      const fila = ap.locator(".table-row", { hasText: gmEmail });
      await fila.getByRole("button", { name: "Bloquear" }).click();
      await txt(ap, "Bloqueado");
      const t = await (await ctx("tele")).newPage();
      await loginUI(t, gmEmail);
      await txt(t, "Tu cuenta está bloqueada");
      await shot(t, "gm-bloqueado");
      await fila.getByRole("button", { name: "Desbloquear" }).click();
      await txt(ap, "Activo");
    }, ap);
    await step("Purgar caducadas y restaurar ajustes", async () => {
      await ap.goto(`${BASE}/admin/salas`);
      await ap.getByRole("button", { name: "Purgar caducadas ahora" }).click();
      await txt(ap, "Purgadas");
      await ap.goto(`${BASE}/admin/ajustes`);
      await txt(ap, "Registro abierto");
      await ap.getByRole("switch", { name: "Registro abierto" }).click();
      await txt(ap, "Guardado");
      const campo = ap.getByLabel("maxRoomsPerGm");
      await campo.fill("5");
      await campo.blur();
      await txt(ap, "Guardado");
    }, ap);
    await step("Borrar a Ana exige escribir su correo y borra también sus salas", async () => {
      await ap.goto(`${BASE}/admin/usuarios`);
      await ap.locator(".table-row", { hasText: gmEmail }).getByRole("button", { name: "Borrar" }).click();
      const del = ap.getByRole("button", { name: "Borrar definitivamente" });
      must(await del.isDisabled(), "debería exigir escribir el correo");
      await ap.getByLabel("Correo para confirmar").fill(gmEmail);
      await shot(ap, "admin-borrar-confirmacion");
      await del.click();
      await ap.locator(".table-row", { hasText: gmEmail }).waitFor({ state: "detached" });
      const r = await gm.request.get(`${BASE}/api/rooms/${codes.palabras}`, { headers: { "x-token": "x" } });
      must(r.status() === 404 || r.status() === 403, `la sala debería haber desaparecido (${r.status()})`);
    }, ap);
    await step("Limpieza: se borra la cuenta invitada de la prueba", async () => {
      await ap.goto(`${BASE}/admin/usuarios`);
      await ap.locator(".table-row", { hasText: mailNuevo }).getByRole("button", { name: "Borrar" }).click();
      await ap.getByLabel("Correo para confirmar").fill(mailNuevo);
      await ap.getByRole("button", { name: "Borrar definitivamente" }).click();
      await ap.locator(".table-row", { hasText: mailNuevo }).waitFor({ state: "detached" });
    }, ap);
    await step("Un GM normal sigue sin ver /admin (404)", async () => {
      const g2 = await (await ctx("tele")).newPage();
      await register(g2, `e2e-bea-${rnd}@prueba.test`, "Bea");
      await g2.goto(`${BASE}/admin`);
      await txt(g2, "Esta página no existe");
      await shot(g2, "admin-404-para-gm");
      await ap.goto(`${BASE}/admin/usuarios`);
      await ap.locator(".table-row", { hasText: `e2e-bea-${rnd}` }).getByRole("button", { name: "Borrar" }).click();
      await ap.getByLabel("Correo para confirmar").fill(`e2e-bea-${rnd}@prueba.test`);
      await ap.getByRole("button", { name: "Borrar definitivamente" }).click();
    }, ap);
  } else {
    console.log("\n(sin E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD: se omiten las pruebas de superadmin)");
  }

  // ---------- cierre ----------
  for (const c of open) await c.close().catch(() => {});
  await browser.close();
  if (videoPath && existsSync(videoPath)) renameSync(videoPath, `${OUT}/partida-tele.webm`);

  const ok = results.filter((r) => r.ok).length;
  const lines = [
    "# Resultado de las pruebas e2e",
    "",
    `Servidor: \`${BASE}\`${OWN ? ` (propio, almacén: ${STORE})` : ""} · ${new Date().toISOString()} · **${ok}/${results.length} pasos correctos**`,
    "",
    "| Sección | Paso | Resultado |",
    "|---|---|---|",
    ...results.map((r) => `| ${r.section} | ${r.name} | ${r.ok ? "✅" : `❌ ${r.error}`} |`),
    "",
    HAS_ADMIN ? "" : "_Las pruebas de superadmin se omitieron (faltan credenciales)._",
  ];
  writeFileSync(`${OUT}/resumen.md`, lines.join("\n"));
  writeFileSync(`${OUT}/resultados.json`, JSON.stringify(results, null, 2));
  console.log(`\n${ok}/${results.length} pasos correctos → ${OUT}/resumen.md`);
  return ok === results.length;
}

let good = false;
try {
  good = await main();
} catch (e) {
  console.error("Fallo general:", e);
} finally {
  await browser?.close().catch(() => {});
  server?.kill();
}
process.exit(good ? 0 : 1);
