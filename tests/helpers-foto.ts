import type { Img } from "../src/lib/vision/keycard";
import { SIZES, type Size } from "../src/lib/vision/keycard";
import { rng, shuffle } from "../src/lib/rules/rng";

export type K = "r" | "b" | "n" | "k";
/** Colores medidos en la foto real de la caja de imágenes (rojo y azul lavados por la luz, civil amarillo pálido, cuerpo malva y marco oscuro). */
export const BASE = { r: [190, 100, 105], b: [95, 120, 205], n: [208, 218, 176], k: [55, 54, 62] } as const;

export function randomKey(seed: number, size: Size = "5x5"): { grid: K[]; start: "r" | "b"; cols: number; rows: number } {
  const rand = rng(seed), L = SIZES[size];
  const start = rand() < 0.5 ? "r" : "b";
  const other = start === "r" ? "b" : "r";
  const g: K[] = [...Array(L.starter).fill(start), ...Array(L.other).fill(other), ...Array(L.civil).fill("n"), ...Array(L.assassin).fill("k")];
  return { grid: shuffle(g, rand) as K[], start, cols: L.cols, rows: L.rows };
}

export interface Opts { rot: number; tilt?: number; noise?: number; light?: number; bg?: "dark" | "wood" | "white"; scale?: number; w?: number; h?: number; seed?: number; cols?: number; rows?: number }

/** Foto sintética de una carta clave: giro, inclinación, luz desigual, sombra, ruido y fondo. Imita la carta real: cuerpo malva, marco oscuro, casillas con símbolo claro y luces laterales del equipo que empieza. */
export function renderPhoto(grid: K[], start: "r" | "b", o: Opts): Img {
  const cols = o.cols ?? 5, rows = o.rows ?? 5;
  const W = o.w ?? 800, H = o.h ?? 600, rand = rng(o.seed ?? 1);
  const data = new Uint8ClampedArray(W * H * 4);
  const cellPx = (o.scale ?? 0.62) * Math.min(W, H) / Math.max(cols, rows) * 0.8; // lado de casilla
  const gw = cols * cellPx, gh = rows * cellPx, pad = cellPx * 0.7; // medio ancho/alto de la carta = rejilla + marco
  const a = (o.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), tilt = o.tilt ?? 0, light = o.light ?? 0.25, noise = o.noise ?? 6;
  const bg = o.bg === "wood" ? [150, 110, 70] : o.bg === "white" ? [235, 235, 232] : [58, 60, 66];
  const led = start === "r" ? [200, 80, 80] : [110, 200, 245];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = x - W / 2, dy = y - H / 2;
      let u = dx * c + dy * s, v = -dx * s + dy * c;
      const k = 1 + (tilt * v) / cellPx / 6;
      u /= k; v /= k;
      let rgb: readonly number[] = bg;
      if (Math.abs(u) <= gw / 2 + pad && Math.abs(v) <= gh / 2 + pad) {
        rgb = [150, 143, 160]; // cuerpo de la carta
        if (Math.abs(u) <= gw / 2 + pad * 0.45 && Math.abs(v) <= gh / 2 + pad * 0.45) rgb = [40, 38, 46]; // marco oscuro
        if (Math.abs(v) < cellPx * 0.18 && Math.abs(Math.abs(u) - (gw / 2 + pad * 0.72)) < cellPx * 0.1) rgb = led; // luces laterales
        const gx = (u + gw / 2) / cellPx, gy = (v + gh / 2) / cellPx;
        if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
          const lx = gx - Math.floor(gx), ly = gy - Math.floor(gy);
          if (lx > 0.05 && lx < 0.95 && ly > 0.05 && ly < 0.95) {
            const cell = grid[Math.floor(gy) * cols + Math.floor(gx)];
            rgb = BASE[cell];
            const d = Math.hypot(lx - 0.5, ly - 0.5);
            if (cell !== "n" && cell !== "k" && d < 0.2 && d > 0.13) rgb = [240, 240, 245]; // símbolo claro
          }
        }
      }
      const shade = 1 - light * (x / W) * 0.8 - 0.1 * light * Math.sin(y / 40) + (x > W * 0.7 && y < H * 0.25 ? -0.25 * light : 0);
      const i = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) data[i + ch] = rgb[ch] * shade + (rand() - 0.5) * 2 * noise;
      data[i + 3] = 255;
    }
  return { width: W, height: H, data };
}
