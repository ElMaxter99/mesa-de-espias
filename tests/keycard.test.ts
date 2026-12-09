import { describe, expect, it } from "vitest";
import { readKeyCard, rotateGrid } from "../src/lib/vision/keycard";
import { randomKey, renderPhoto, type K } from "./helpers-foto";

/** La orientación la confirma la persona: vale cualquiera de los 4 giros. */
function sameUpToRotation(a: K[], b: K[]) {
  return [0, 1, 2, 3].some((t) => rotateGrid(b, t).every((v, i) => v === a[i]));
}

describe("lectura de la carta clave (fotos sintéticas)", () => {
  it("lee una carta recta", () => {
    const { grid, start } = randomKey(7);
    const r = readKeyCard(renderPhoto(grid, start, { rot: 0 }));
    expect(r.ok).toBe(true);
    expect(sameUpToRotation(r.grid, grid)).toBe(true);
    expect(r.start).toBe(start);
  });
  it("rechaza una foto sin carta", () => {
    const img = renderPhoto(randomKey(1).grid, "r", { rot: 0, scale: 0.0001 });
    const r = readKeyCard(img);
    expect(r.ok).toBe(false);
    expect(r.problems.length).toBeGreaterThan(0);
  });
  it("rotateGrid da la vuelta tras 4 giros", () => {
    const g = randomKey(3).grid;
    expect(rotateGrid(rotateGrid(g, 3), 1)).toEqual(g);
  });
  it("exactitud en 120 fotos con giro, inclinación, luz, ruido y fondos distintos", () => {
    let ok = 0, n = 120;
    const fails: string[] = [];
    for (let i = 0; i < n; i++) {
      const { grid, start } = randomKey(100 + i);
      const bg = (["dark", "wood", "white"] as const)[i % 3];
      const r = readKeyCard(renderPhoto(grid, start, {
        rot: (i * 37) % 360, tilt: ((i % 5) - 2) * 0.05, noise: 4 + (i % 4) * 3, light: 0.1 + (i % 4) * 0.1,
        bg, scale: 0.5 + (i % 4) * 0.06, seed: i + 1, border: i % 6 !== 0,
      }));
      if (r.ok && sameUpToRotation(r.grid, grid) && r.start === start) ok++; else fails.push(`#${i} ${bg}`);
    }
    console.log(`exactitud ${ok}/${n}`, fails.slice(0, 12).join(" "));
    expect(ok / n).toBeGreaterThanOrEqual(0.95);
  }, 120000);
});
