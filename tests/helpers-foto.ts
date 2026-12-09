import type { Img } from "../src/lib/vision/keycard";
import { rng, shuffle } from "../src/lib/rules/rng";

export type K = "r" | "b" | "n" | "k";
export const BASE = { r: [200, 54, 46], b: [43, 108, 176], n: [227, 211, 176], k: [34, 34, 36] } as const;

export function randomKey(seed: number): { grid: K[]; start: "r" | "b" } {
  const rand = rng(seed);
  const start = rand() < 0.5 ? "r" : "b";
  const other = start === "r" ? "b" : "r";
  const g: K[] = [...Array(9).fill(start), ...Array(8).fill(other), ...Array(7).fill("n"), "k"];
  return { grid: shuffle(g, rand) as K[], start };
}

export interface Opts { rot: number; tilt?: number; noise?: number; light?: number; bg?: "dark" | "wood" | "white"; scale?: number; w?: number; h?: number; border?: boolean; seed?: number }

/** Foto sintética de una carta clave: giro, inclinación, luz desigual, sombra, ruido y fondo. */
export function renderPhoto(grid: K[], start: "r" | "b", o: Opts): Img {
  const W = o.w ?? 800, H = o.h ?? 600, rand = rng(o.seed ?? 1);
  const data = new Uint8ClampedArray(W * H * 4);
  const side = (o.scale ?? 0.62) * Math.min(W, H), a = (o.rot * Math.PI) / 180;
  const c = Math.cos(a), s = Math.sin(a), tilt = o.tilt ?? 0, light = o.light ?? 0.25, noise = o.noise ?? 6;
  const bg = o.bg === "wood" ? [150, 110, 70] : o.bg === "white" ? [235, 235, 232] : [58, 60, 66];
  const margin = 0.07; // margen blanco de la carta
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = x - W / 2, dy = y - H / 2;
      let u = dx * c + dy * s, v = -dx * s + dy * c;
      const k = 1 + tilt * (v / side);
      u /= k; v /= k;
      const fx = u / side + 0.5, fy = v / side + 0.5;
      let rgb: readonly number[] = bg;
      if (fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1) {
        rgb = [244, 241, 232];
        const gx = (fx - margin) / (1 - 2 * margin), gy = (fy - margin) / (1 - 2 * margin);
        if (o.border !== false && (fx < 0.03 || fx > 0.97 || fy < 0.03)) rgb = BASE[start];
        if (gx >= 0 && gx < 1 && gy >= 0 && gy < 1) {
          const cx = gx * 5, cy = gy * 5, lx = cx - Math.floor(cx), ly = cy - Math.floor(cy);
          if (lx > 0.06 && lx < 0.94 && ly > 0.06 && ly < 0.94) rgb = BASE[grid[Math.floor(cy) * 5 + Math.floor(cx)]];
        }
      }
      const shade = 1 - light * (x / W) * 0.8 - 0.1 * light * Math.sin(y / 40) + (x > W * 0.7 && y < H * 0.25 ? -0.25 * light : 0);
      const i = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) data[i + ch] = rgb[ch] * shade + (rand() - 0.5) * 2 * noise;
      data[i + 3] = 255;
    }
  return { width: W, height: H, data };
}
