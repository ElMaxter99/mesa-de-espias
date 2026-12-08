// Busca claves y secretos en archivos versionables. Falla (exit 1) si encuentra alguno.
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

const patterns = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, "clave de Anthropic"],
  [/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, "JWT (posible clave de Supabase)"],
  [/sb_secret_[A-Za-z0-9_-]{10,}/, "clave secreta de Supabase"],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, "token de GitHub"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "clave privada"],
];
let files;
try {
  files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" }).split("\n").filter(Boolean);
} catch {
  console.error("scan:secrets necesita git.");
  process.exit(1);
}
let bad = 0;
for (const f of files) {
  if (!existsSync(f) || /\.(png|jpe?g|webp|ico|lock)$|package-lock\.json$/.test(f)) continue;
  const t = readFileSync(f, "utf8");
  for (const [re, name] of patterns) if (re.test(t)) { console.error(`✗ ${f}: ${name}`); bad++; }
  if (/\.env(\.|$)/.test(f) && !/\.env\.example$/.test(f)) { console.error(`✗ ${f}: archivo .env versionable`); bad++; }
}
if (bad) process.exit(1);
console.log(`✓ Sin secretos en ${files.length} archivos.`);
