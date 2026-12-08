// Recorrido real en navegador (Playwright) con capturas. Uso: BASE=http://localhost:3000 OUT=docs/evidencias node scripts/prueba-navegador.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.OUT ?? "docs/evidencias";
const ROOT = process.env.SUPERADMIN_EMAIL ?? "root@casa.test";
const pw = "contraseña-larga";
const rnd = Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch();
const shot = async (page, name) => { await page.waitForTimeout(350); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log("captura", name); };

const gm = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const p = await gm.newPage();
p.on("pageerror", (e) => console.log("ERROR DE PÁGINA", e.message));
await p.goto(BASE); await shot(p, "01-inicio-tele");
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const pm = await m.newPage(); await pm.goto(BASE); await shot(pm, "02-inicio-movil"); await m.close();

await p.goto(`${BASE}/acceso`); await p.fill('input[type=email]', `x-${rnd}@casa.test`); await p.fill('input[type=password]', "equivocada1");
await p.click("text=Entrar >> nth=-1"); await p.waitForSelector('[role=alert]'); await shot(p, "03-acceso-error");

await p.goto(`${BASE}/registro`); await p.fill('input[placeholder="Ana"]', "Ana"); await p.fill('input[type=email]', `ana-${rnd}@casa.test`); await p.fill('input[type=password]', "corta"); await shot(p, "04-registro-clave-corta");
await p.fill('input[type=password]', pw); await p.click("button:has-text('Crear cuenta')"); await p.waitForURL("**/panel"); await p.waitForSelector("text=Aún no hay misión"); await shot(p, "05-panel-vacio");

await p.click("text=Crear mi primera sala"); await p.waitForURL("**/panel/nueva"); await p.waitForSelector("text=¿Con qué jugáis?"); await shot(p, "06-asistente-1-contenido");
await p.click("text=Mixto"); await p.click("button:has-text('Siguiente')"); await shot(p, "07-asistente-2-ajustes");
await p.click("button:has-text('Siguiente')"); await shot(p, "08-asistente-3-resumen");
await p.click("button:has-text('Crear sala')"); await p.waitForSelector("text=Sala creada"); await shot(p, "09-sala-creada");
const code = (await p.locator(".giant-code").innerText()).trim();
console.log("código", code);
await p.click("text=Abrir la tele aquí"); await p.waitForURL(`**/tele/${code}`); await p.waitForTimeout(800); await shot(p, "10-tele-de-la-sala");

await p.goto(`${BASE}/panel`); await p.waitForSelector(`text=${code}`); await shot(p, "11-panel-con-sala");
await p.goto(`${BASE}/admin`); await p.waitForSelector("text=Página no encontrada, text=This page could not be found, text=404").catch(() => {}); await shot(p, "12-admin-no-existe-para-GM");

const su = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const s = await su.newPage();
await s.goto(`${BASE}/acceso`); await s.fill('input[type=email]', ROOT); await s.fill('input[type=password]', pw);
await s.click("button:has-text('Entrar')");
await s.waitForURL("**/panel").catch(async () => { await s.goto(`${BASE}/registro`); await s.fill('input[placeholder="Ana"]', "Maxter"); await s.fill('input[type=email]', ROOT); await s.fill('input[type=password]', pw); await s.click("button:has-text('Crear cuenta')"); await s.waitForURL("**/panel"); });
await s.goto(`${BASE}/admin`); await s.waitForSelector("text=Solo tú ves este panel"); await shot(s, "13-admin-resumen");
await s.goto(`${BASE}/admin/usuarios`); await s.waitForSelector(`text=ana-${rnd}@casa.test`); await shot(s, "14-admin-usuarios");
await s.click(`text=Borrar >> nth=0`); await s.waitForSelector("[role=dialog]"); await shot(s, "15-admin-borrar-confirmacion");
await s.goto(`${BASE}/admin/salas`); await s.waitForSelector(`text=${code}`); await shot(s, "16-admin-salas");
await s.goto(`${BASE}/admin/ajustes`); await s.waitForSelector("text=Registro abierto"); await shot(s, "17-admin-ajustes");
await browser.close();
