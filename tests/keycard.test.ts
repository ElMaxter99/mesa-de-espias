import { describe, expect, it } from "vitest";
import { readKeyCard, rotateGrid, SIZES, type Size } from "../src/lib/vision/keycard";
import { randomKey, renderPhoto, type K } from "./helpers-foto";
import { readPng } from "./helpers-png";

/** La orientación la confirma la persona: vale cualquiera de los 4 giros. */
function sameUpToRotation(a: K[], ac: number, ar: number, b: K[], bc: number, br: number) {
  return [0, 1, 2, 3].some((t) => {
    const swap = t % 2 === 1;
    const [c, r] = swap ? [br, bc] : [bc, br];
    return c === ac && r === ar && rotateGrid(b, bc, br, t).every((v, i) => v === a[i]);
  });
}
const ver = (g: string) => g.split("") as K[];

describe("lectura de la carta clave: fotos REALES (caja de imágenes, 4×5)", () => {
  // Verdad leída a ojo de la foto de Maxter (filas de arriba abajo, 5 columnas).
  const reales: [string, string, "r" | "b"][] = [
    ["caja-imagenes-empieza-rojo", "bnbbr" + "rbbbr" + "nnrrn" + "kbrrr", "r"],
    ["caja-imagenes-empieza-azul", "rnbbr" + "rrrrb" + "bbnbb" + "krnbn", "b"],
  ];
  // Cartas de inicio azul fotografiadas con iPhone (9-dic): la foto original (carta pequeña sobre madera y un tapete celeste, EXIF girado) y un fotograma de la cámara en directo.
  reales.push(["iphone-original-empieza-azul", "rbbbr" + "rnbbb" + "brrnk" + "rrbnn", "b"], ["iphone-camara-fotograma-empieza-azul", "rbbbr" + "rnbbb" + "brrnk" + "rrbnn", "b"],
    // Carta en la mano delante de un teclado retroiluminado en azul, con luz fría: los azules salen lavanda (s ≈ .38) y la piel y el teclado confundían la lectura.
    ["iphone-mano-teclado-azul-empieza-azul", "rbbbr" + "rnbbb" + "brrnk" + "rrbnn", "b"]);
  for (const [f, verdad, start] of reales)
    it(`lee ${f}`, () => {
      const r = readKeyCard(readPng(`tests/fixtures/${f}.png`));
      expect(r.ok).toBe(true);
      expect(r.size).toBe("4x5");
      expect([r.cols, r.rows]).toEqual([5, 4]);
      expect(r.start).toBe(start);
      expect(r.grid.join("")).toBe(verdad);
      expect(r.counts).toEqual(start === "r" ? { r: 8, b: 7, n: 4, k: 1 } : { r: 7, b: 8, n: 4, k: 1 });
    });
});

describe("lectura de la carta clave (fotos sintéticas)", () => {
  it("lee una carta recta 5×5", () => {
    const { grid, start } = randomKey(7);
    const r = readKeyCard(renderPhoto(grid, start, { rot: 0 }));
    expect(r.ok).toBe(true);
    expect(sameUpToRotation(r.grid, r.cols, r.rows, grid, 5, 5)).toBe(true);
    expect(r.start).toBe(start);
  });
  it("rechaza una foto sin carta", () => {
    const img = renderPhoto(randomKey(1).grid, "r", { rot: 0, scale: 0.0001 });
    const r = readKeyCard(img);
    expect(r.ok).toBe(false);
    expect(r.problems.length).toBeGreaterThan(0);
  });
  it("rotateGrid da la vuelta tras 4 giros y gira filas por columnas", () => {
    const g = randomKey(3, "4x5").grid;
    expect(rotateGrid(rotateGrid(g, 5, 4, 3), 4, 5, 1)).toEqual(g);
    expect(rotateGrid(g, 5, 4, 1)).toHaveLength(20);
  });
  it("exactitud en 180 fotos de 5×5, 4×5 y 4×4 con giro, inclinación, luz, ruido y fondos distintos", () => {
    let ok = 0;
    const n = 180, fails: string[] = [];
    for (let i = 0; i < n; i++) {
      const size = (["5x5", "4x5", "4x4"] as Size[])[i % 3];
      const { grid, start, cols, rows } = randomKey(100 + i, size);
      const bg = (["dark", "wood", "white"] as const)[Math.floor(i / 3) % 3];
      const r = readKeyCard(renderPhoto(grid, start, {
        rot: (i * 37) % 360, tilt: ((i % 5) - 2) * 0.05, noise: 4 + (i % 4) * 3, light: 0.1 + (i % 4) * 0.1,
        bg, scale: 0.5 + (i % 4) * 0.06, seed: i + 1, cols, rows,
      }));
      if (r.ok && r.size === size && sameUpToRotation(r.grid, r.cols, r.rows, grid, cols, rows) && r.start === start) ok++;
      else fails.push(`#${i} ${size} ${bg}`);
    }
    console.log(`exactitud ${ok}/${n}`, fails.slice(0, 15).join(" "));
    expect(ok / n).toBeGreaterThanOrEqual(0.95);
    expect(SIZES["4x5"].starter).toBe(8);
  }, 180000);
});
