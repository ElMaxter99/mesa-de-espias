// Prueba real en navegador (Chromium) de /foto-tablero contra `next start`: sube fotos reales del tablero de imágenes y comprueba lectura, giro y orden de extremo a extremo.
// Uso: PORT=3057 npx next start -p 3057 &  BASE=http://localhost:3057 node scripts/prueba-tablero-ui.mjs [foto.jpg ...]
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3057";
const OUT = process.env.OUT ?? "docs/evidencias/tablero-imagenes/ui";
const fotos = process.argv.length > 2 ? process.argv.slice(2) : ["docs/evidencias/tablero-imagenes/foto-original.jpg", "tests/fixtures/tablero-imagenes-girado-90.png"];
mkdirSync(OUT, { recursive: true });
const log = []; const ok = (n, p, x = "") => { log.push(`${p ? "✓" : "✗"} ${n} ${x}`); console.log(log.at(-1)); };
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`${BASE}/foto-tablero`);
await p.waitForSelector("text=Buscando el tablero"); await p.screenshot({ path: `${OUT}/00-vacio.png` }); ok("estado inicial: visor en directo (sin cámara aquí → «No puedo usar la cámara» o «Buscando»)", true);
let i = 1;
for (const f of fotos) {
  const n = f.split("/").pop();
  await p.setInputFiles('input[type=file]', f);
  await p.waitForSelector('[data-testid=resumen], :text("No he encontrado el tablero")', { timeout: 30000 });
  const t = await p.locator('[data-testid=resumen]').innerText();
  ok(`${n}: lee 20 cartas, 5×4 en la foto, giro 270° → 4×5`, /20 cartas · 5×4 en la foto · hay que girar la foto 270° → 4×5/.test(t), t);
  ok(`${n}: marca de orientación vista en al menos 14 de 20`, Number(/vista en (\d+) de/.exec(t)?.[1]) >= 14);
  await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-leido-${n.replace(/\.\w+$/, "")}.png`, fullPage: true });
  await p.click("button:has-text('Girada')"); await p.waitForTimeout(400);
  const dim = await p.locator('[data-testid=lienzo]').evaluate((c) => [c.width, c.height]);
  ok(`${n}: la vista girada es apaisada (cartas 4×5 de lado a lado)`, dim[0] > dim[1], dim.join("×"));
  await p.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-girada-${n.replace(/\.\w+$/, "")}.png`, fullPage: true });
  await p.click("button:has-text('Como la hice')");
}
// Sin tablero: una foto que no lo es (la propia captura vacía) → aviso, no un fallo.
await p.setInputFiles('input[type=file]', `${OUT}/00-vacio.png`);
await p.waitForSelector("text=No he encontrado el tablero", { timeout: 30000 }); ok("una imagen sin cartas muestra «No he encontrado el tablero» y un aviso", true); await p.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}-sin-tablero.png` });
ok("sin errores de JS", errs.length === 0, errs.join(" | "));
writeFileSync(`${OUT}/resumen.md`, `# Prueba real · /foto-tablero\n\nBase: ${BASE} (next start)\n\n${log.join("\n")}\n`);
await b.close(); process.exit(log.some((l) => l.startsWith("✗")) ? 1 : 0);
