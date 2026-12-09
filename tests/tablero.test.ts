import { describe, expect, it } from "vitest";
import { readBoard } from "@/lib/vision/tablero";
import { readPng } from "./helpers-png";
import type { Img } from "@/lib/vision/keycard";

/** Foto real de Maxter: 20 cartas de imagen sobre la mesa, el tablero sale girado 90° (5 filas de 4 a la vista); todas las cartas están bien orientadas entre sí. */
const foto = () => readPng("tests/fixtures/tablero-imagenes-girado-90.png");

describe("tablero de imágenes · foto real", () => {
  const r = readBoard(foto());
  it("encuentra las 20 cartas en una rejilla de 5 filas × 4 columnas casi sin inclinación", () => {
    expect(r.cartas).toHaveLength(20);
    expect([r.filas, r.cols]).toEqual([5, 4]);
    expect(Math.abs(r.inclinacion)).toBeLessThan(3);
  });
  it("detecta que la marca de orientación está arriba a la derecha y pide girar la foto 90° a la izquierda", () => {
    const tr = r.cartas.filter((c) => c.esquina === "tr").length;
    expect(tr).toBeGreaterThanOrEqual(14); // la marca es muy tenue: se ve en la gran mayoría, no en todas
    expect(r.giro).toBe(3); // 3 giros horarios = 90° antihorario
    expect([r.filasFinal, r.colsFinal]).toEqual([4, 5]);
    expect(r.ok).toBe(true);
  });
  it("ordena las cartas como se leerían con el tablero derecho (de arriba a abajo por la columna de la derecha de la foto)", () => {
    // Tras girar 90° a la izquierda, la fila 1 del tablero es la columna derecha de la foto, de arriba a abajo; y así hasta la izquierda.
    const colsFoto = Array.from({ length: 4 }, (_, k) => r.orden.slice(k * 5, k * 5 + 5).map((i) => r.cartas[i]));
    colsFoto.forEach((fila, k) => {
      const xs = fila.map((c) => c.x), ys = fila.map((c) => c.y);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(fila[0].lado * 0.5); // misma columna de la foto
      expect([...ys].sort((a, b) => a - b)).toEqual(ys); // de arriba a abajo
      if (k > 0) expect(fila[0].x).toBeLessThan(colsFoto[k - 1][0].x); // cada fila nueva queda a la izquierda de la anterior
    });
  });
  it("no se confunde con el resto de la mesa (bolígrafo, teclado, tapete)", () => {
    r.cartas.forEach((c) => { expect(c.lado).toBeGreaterThan(70); expect(c.lado).toBeLessThan(130); });
  });
});

/** Gira la foto `q` cuartos de vuelta en sentido horario (como si se hubiera hecho con el móvil en otra posición). */
function girar(img: Img, q: number): Img {
  let { width: w, height: h, data } = img;
  for (let t = 0; t < q; t++) {
    const out = new Uint8ClampedArray(data.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = (x * h + (h - 1 - y)) * 4; out.set(data.subarray(a, a + 4), b); }
    data = out; [w, h] = [h, w];
  }
  return { width: w, height: h, data };
}

describe("tablero de imágenes · la misma foto con el móvil en otra posición", () => {
  // El tablero derecho se consigue girando la foto original 270° (horario). Si la foto ya viene girada q cuartos, faltan (3 − q) mod 4.
  it.each([[0, 3], [1, 2], [2, 1], [3, 0]])("foto girada %i cuartos → hay que girarla %i", (q, falta) => {
    const r = readBoard(girar(foto(), q));
    expect(r.cartas).toHaveLength(20);
    expect(r.giro).toBe(falta);
    expect([r.filasFinal, r.colsFinal]).toEqual([4, 5]);
  });
});

describe("tablero de imágenes · sin tablero", () => {
  it("una imagen sin cartas se rechaza con un aviso útil", () => {
    const w = 320, h = 240, data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { data[i * 4] = 150; data[i * 4 + 1] = 110; data[i * 4 + 2] = 60; data[i * 4 + 3] = 255; }
    const r = readBoard({ width: w, height: h, data });
    expect(r.ok).toBe(false);
    expect(r.problemas[0]).toMatch(/cartas/);
  });
});

/** Captura del visor en directo en el iPhone de Maxter (PR 18, primera versión): luz tenue, tapete verde pálido arriba, teclado, mesa de madera, cartas casi pegadas
 *  y cajas amarillas del propio visor dibujadas encima de 10 cartas. Entonces solo contaba 10 y decía «faltan 6». Debe contar las 20. */
describe("tablero de imágenes · captura del iPhone en directo (regresión)", () => {
  const r = readBoard(readPng("tests/fixtures/tablero-iphone-captura-directo.png"));
  it("cuenta las 20 cartas en una rejilla de 4 filas × 5 columnas", () => {
    expect(r.cartas).toHaveLength(20);
    expect([r.filas, r.cols]).toEqual([4, 5]);
  });
  it("no mete teclado, tapete ni madera: todas las cartas tienen tamaño de carta", () => {
    const m = [...r.cartas.map((c) => c.lado)].sort((a, b) => a - b)[10];
    r.cartas.forEach((c) => { expect(c.lado).toBeGreaterThan(m * 0.7); expect(c.lado).toBeLessThan(m * 1.4); });
  });
});
