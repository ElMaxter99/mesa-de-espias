import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (f: string) => readFileSync(f, "utf8");
const guias = ["README.md", ...readdirSync("docs").filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`)];
const docs = [...guias, "docs/pruebas/README.md", "design/README.md", "CHANGELOG.md"].filter(existsSync);

/** Rutas locales de imágenes y enlaces (md y html) de un documento. */
function localRefs(file: string): string[] {
  const t = read(file);
  const refs = [...t.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]);
  refs.push(...[...t.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]));
  return refs
    .filter((r) => !/^(https?:|mailto:|#)/.test(r))
    .map((r) => join(dirname(file), r.split("#")[0]))
    .filter((r) => !r.endsWith("/") && r !== dirname(file));
}

describe("documentación", () => {
  it("todos los enlaces e imágenes locales existen", () => {
    const missing = docs.flatMap((f) => localRefs(f).filter((p) => !existsSync(p)).map((p) => `${f} → ${p}`));
    expect(missing).toEqual([]);
  });
  it("la portada enlaza todas las secciones de docs/ (navegación completa)", () => {
    const enlazadas = new Set(localRefs("README.md").map((p) => p.replace(/\\/g, "/")));
    const faltan = ["recorrido", "como-se-juega", "diseno", "arquitectura", "contenido-y-creditos"].map((n) => `docs/${n}.md`).filter((f) => !enlazadas.has(f));
    expect(faltan).toEqual([]);
  });
  it("cada captura de docs/img se usa en alguna guía (no quedan huérfanas)", () => {
    const used = new Set(guias.flatMap((f) => localRefs(f)).map((p) => p.replace(/\\/g, "/")));
    const orphans = readdirSync("docs/img").filter((f) => f.endsWith(".png") && !used.has(`docs/img/${f}`));
    expect(orphans).toEqual([]);
  });
});
