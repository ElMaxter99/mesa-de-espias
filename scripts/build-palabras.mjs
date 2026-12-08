// Genera src/data/palabras.json a partir del banco de palabras en Markdown.
// Uso: node scripts/build-palabras.mjs ruta/palabras-es.md
import fs from "node:fs";

const src = process.argv[2];
if (!src) {
  console.error("Falta la ruta del Markdown del banco de palabras.");
  process.exit(1);
}
const md = fs.readFileSync(src, "utf8");
const out = {};
const re = /## Pack (\w+) \(\d+\)\n([^\n]+)/g;
let m;
while ((m = re.exec(md))) {
  const id = m[1].toLowerCase();
  const words = [...new Set(m[2].split(",").map((w) => w.trim()).filter(Boolean))];
  out[id] = words;
}
fs.writeFileSync(new URL("../src/data/palabras.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(", "));
