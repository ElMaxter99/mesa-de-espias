/**
 * Lectura de la carta clave física a partir de una foto. Sin IA ni servicios externos:
 * clasificación de píxeles por color, ajuste del rectángulo (rotación) y muestreo de la cuadrícula 5×5.
 * Funciona sobre RGBA en bruto, así que sirve en el navegador (canvas) y en Node (pruebas).
 * No depende de las medidas exactas de la carta: solo de que sea (casi) cuadrada, de cuatro colores
 * y de que los recuentos oficiales (9 + 8 agentes, 7 civiles, 1 asesino) sirvan de validación.
 */
export type Cell = "r" | "b" | "n" | "k";
export interface Img {
  width: number;
  height: number;
  /** RGBA, 4 bytes por píxel. */
  data: Uint8ClampedArray | Uint8Array;
}
export interface KeyReading {
  ok: boolean;
  /** 25 celdas, fila a fila. La orientación (cuál es «arriba») la confirma la persona. */
  grid: Cell[];
  /** Equipo con 9 agentes (el que empieza), o null si los recuentos no cuadran. */
  start: "r" | "b" | null;
  /** 0..1: pureza media de las celdas y validez de los recuentos. */
  confidence: number;
  /** Celdas dudosas (índices) para resaltarlas en la pantalla de confirmación. */
  doubtful: number[];
  counts: Record<Cell, number>;
  /** Esquinas del rectángulo hallado, en píxeles de la foto original (sentido horario desde arriba-izquierda). */
  corners: [number, number][];
  problems: string[];
}

type Cls = Cell | "w" | "x"; // w = blanco/fondo claro, x = otro
const N = 5;

function toCls(r: number, g: number, b: number): Cls {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const v = mx / 255, d = mx - mn, s = mx === 0 ? 0 : d / mx;
  if (v < 0.3 && s < 0.6) return "k";
  if (s < 0.1) return v > 0.72 ? "w" : v < 0.38 ? "k" : "x";
  let h: number;
  if (d === 0) h = 0;
  else if (mx === r) h = (60 * ((g - b) / d) + 360) % 360;
  else if (mx === g) h = 60 * ((b - r) / d) + 120;
  else h = 60 * ((r - g) / d) + 240;
  if (s > 0.38 && (h < 22 || h > 335) && v > 0.3) return "r";
  if (s > 0.3 && h >= 185 && h <= 265 && v > 0.25) return "b";
  if (s >= 0.08 && s <= 0.5 && h >= 22 && h <= 65 && v > 0.5) return "n";
  return "x";
}

/** Reduce la imagen (promedio por bloques) a un lado máximo. */
function shrink(img: Img, max: number) {
  const f = Math.max(1, Math.ceil(Math.max(img.width, img.height) / max));
  const w = Math.floor(img.width / f), h = Math.floor(img.height / f);
  const out = new Uint8ClampedArray(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < f; dy++)
        for (let dx = 0; dx < f; dx++) {
          const i = ((y * f + dy) * img.width + x * f + dx) * 4;
          r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2];
        }
      const o = (y * w + x) * 3, k = f * f;
      out[o] = r / k; out[o + 1] = g / k; out[o + 2] = b / k;
    }
  return { w, h, f, rgb: out };
}

function dilate(mask: Uint8Array, w: number, h: number, rad: number) {
  const ii = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += mask[y * w + x];
      ii[(y + 1) * (w + 1) + x + 1] = ii[y * (w + 1) + x + 1] + row;
    }
  }
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rad), x1 = Math.min(w, x + rad + 1);
      const y0 = Math.max(0, y - rad), y1 = Math.min(h, y + rad + 1);
      const s = ii[y1 * (w + 1) + x1] - ii[y0 * (w + 1) + x1] - ii[y1 * (w + 1) + x0] + ii[y0 * (w + 1) + x0];
      out[y * w + x] = s > 0 ? 1 : 0;
    }
  return out;
}

/** Componente conexa con más píxeles ancla dentro de la máscara dilatada. */
function bestComponent(dil: Uint8Array, anchor: Uint8Array, w: number, h: number) {
  const lab = new Int32Array(w * h);
  let best = 0, bestScore = 0, id = 0;
  const stack: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!dil[s] || lab[s]) continue;
    id++; lab[s] = id; stack.push(s);
    let score = 0;
    while (stack.length) {
      const p = stack.pop()!;
      score += anchor[p];
      const x = p % w, y = (p - x) / w;
      if (x > 0 && dil[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack.push(p - 1); }
      if (x < w - 1 && dil[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack.push(p + 1); }
      if (y > 0 && dil[p - w] && !lab[p - w]) { lab[p - w] = id; stack.push(p - w); }
      if (y < h - 1 && dil[p + w] && !lab[p + w]) { lab[p + w] = id; stack.push(p + w); }
    }
    if (score > bestScore) { bestScore = score; best = id; }
  }
  return { lab, best, score: bestScore };
}

interface Rect { cx: number; cy: number; a: number; x0: number; x1: number; y0: number; y1: number }

/** Rectángulo orientado de área mínima (recortando el 1 % de valores extremos). */
function fitRect(pts: Float32Array): Rect {
  const n = pts.length / 2;
  const at = (ang: number) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const us = new Float32Array(n), vs = new Float32Array(n);
    for (let i = 0; i < n; i++) { us[i] = pts[2 * i] * c + pts[2 * i + 1] * s; vs[i] = -pts[2 * i] * s + pts[2 * i + 1] * c; }
    const q = (a: Float32Array, p: number) => { const t = Float32Array.from(a).sort(); return t[Math.min(n - 1, Math.max(0, Math.floor(p * (n - 1))))]; };
    const x0 = q(us, 0.01), x1 = q(us, 0.99), y0 = q(vs, 0.01), y1 = q(vs, 0.99);
    return { area: (x1 - x0) * (y1 - y0), x0, x1, y0, y1 };
  };
  let bestA = 0, best = at(0);
  for (let d = -45; d < 45; d += 1.5) {
    const r = at((d * Math.PI) / 180);
    if (r.area < best.area || d === -45) { best = r; bestA = d; }
  }
  for (let d = bestA - 1.5; d <= bestA + 1.5; d += 0.25) {
    const r = at((d * Math.PI) / 180);
    if (r.area < best.area) { best = r; bestA = d; }
  }
  return { cx: 0, cy: 0, a: (bestA * Math.PI) / 180, x0: best.x0, x1: best.x1, y0: best.y0, y1: best.y1 };
}

interface Sample { cls: Cell | null; purity: number }

export function readKeyCard(img: Img): KeyReading {
  const sm = shrink(img, 360);
  const { w, h, rgb } = sm;
  const cls: Cls[] = new Array(w * h);
  const anchor = new Uint8Array(w * h);
  const card = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const c = toCls(rgb[3 * i], rgb[3 * i + 1], rgb[3 * i + 2]);
    cls[i] = c;
    // El negro no ancla ni cuenta para hallar el borde: una mesa oscura lo confundiría.
    if (c === "r" || c === "b") anchor[i] = 1;
    if (c === "r" || c === "b" || c === "n") card[i] = 1;
  }
  const fail = (problems: string[]): KeyReading => ({
    ok: false, grid: Array(25).fill("n"), start: null, confidence: 0, doubtful: [], corners: [],
    counts: { r: 0, b: 0, n: 0, k: 0 }, problems,
  });

  const rad = Math.max(3, Math.round(Math.max(w, h) * 0.025));
  const dil = dilate(anchor, w, h, rad);
  const comp = bestComponent(dil, anchor, w, h);
  if (comp.score < 40) return fail(["No se ve la carta: encuádrala completa, con luz pareja y sobre un fondo liso."]);

  // Píxeles de carta (ancla + beige) cerca de la componente.
  const near = dilate(dil.map((v, i) => (comp.lab[i] === comp.best && v ? 1 : 0)) as Uint8Array, w, h, rad);
  const pts: number[] = [];
  for (let i = 0; i < w * h; i++) if (card[i] && near[i]) pts.push(i % w, Math.floor(i / w));
  const stride = Math.max(1, Math.floor(pts.length / 2 / 12000));
  const sub: number[] = [];
  for (let i = 0; i < pts.length / 2; i += stride) sub.push(pts[2 * i], pts[2 * i + 1]);
  const rect = fitRect(Float32Array.from(sub));

  const sampleCell = (x0: number, x1: number, y0: number, y1: number, r: number, c: number): Sample => {
    const cu = x0 + ((c + 0.5) * (x1 - x0)) / N, cv = y0 + ((r + 0.5) * (y1 - y0)) / N;
    const hu = ((x1 - x0) / N) * 0.25, hv = ((y1 - y0) / N) * 0.25;
    const cn = Math.cos(rect.a), sn = Math.sin(rect.a);
    const cnt = { r: 0, b: 0, n: 0, k: 0 }; let tot = 0;
    const steps = 5;
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < steps; j++) {
        const u = cu - hu + ((2 * hu) * (i + 0.5)) / steps, v = cv - hv + ((2 * hv) * (j + 0.5)) / steps;
        const x = Math.round(u * cn - v * sn), y = Math.round(u * sn + v * cn);
        tot++;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const k = cls[y * w + x];
        if (k === "r" || k === "b" || k === "n" || k === "k") cnt[k]++;
      }
    let bk: Cell = "n", bv = -1;
    (Object.keys(cnt) as Cell[]).forEach((k) => { if (cnt[k] > bv) { bv = cnt[k]; bk = k; } });
    return { cls: bv > 0 ? bk : null, purity: bv / tot };
  };
  const evaluate = (o: number[]) => {
    const x0 = rect.x0 + o[0] * (rect.x1 - rect.x0), x1 = rect.x1 - o[1] * (rect.x1 - rect.x0);
    const y0 = rect.y0 + o[2] * (rect.y1 - rect.y0), y1 = rect.y1 - o[3] * (rect.y1 - rect.y0);
    if (x1 - x0 < 10 || y1 - y0 < 10) return { score: -1, cells: [] as Sample[], x0, x1, y0, y1 };
    const cells: Sample[] = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells.push(sampleCell(x0, x1, y0, y1, r, c));
    const pur = cells.reduce((s, c) => s + c.purity, 0) / 25;
    const cn = { r: 0, b: 0, n: 0, k: 0 };
    cells.forEach((c) => c.cls && cn[c.cls]++);
    const t = cn.r + cn.b;
    const valid = cn.k === 1 && cn.n === 7 && t === 17 && (cn.r === 9 || cn.b === 9);
    const near = Math.abs(cn.k - 1) + Math.abs(cn.n - 7) + Math.abs(t - 17);
    return { score: pur + (valid ? 0.4 : 0) - 0.02 * near, cells, x0, x1, y0, y1 };
  };
  // Descenso por coordenadas sobre los 4 márgenes (el ajuste del rectángulo puede sobrar o faltar).
  const off = [0, 0, 0, 0];
  let cur = evaluate(off);
  for (let pass = 0; pass < 3; pass++)
    for (let side = 0; side < 4; side++)
      for (let d = -0.22; d <= 0.1001; d += 0.01) {
        const t = off.slice(); t[side] = d;
        const e = evaluate(t);
        if (e.score > cur.score + 1e-6) { cur = e; off[side] = d; }
      }

  const grid = cur.cells.map((c) => c.cls ?? "n") as Cell[];
  const counts = { r: 0, b: 0, n: 0, k: 0 };
  grid.forEach((c) => counts[c]++);
  const problems: string[] = [];
  const valid = counts.k === 1 && counts.n === 7 && counts.r + counts.b === 17 && (counts.r === 9 || counts.b === 9);
  if (!valid) problems.push(`Recuento inesperado (rojo ${counts.r}, azul ${counts.b}, civiles ${counts.n}, asesino ${counts.k}): revisa las celdas marcadas.`);
  const pur = cur.cells.reduce((s, c) => s + c.purity, 0) / 25;
  const doubtful = cur.cells.map((c, i) => (c.purity < 0.75 ? i : -1)).filter((i) => i >= 0);
  const f = sm.f, cn = Math.cos(rect.a), sn = Math.sin(rect.a);
  const corners = [[cur.x0, cur.y0], [cur.x1, cur.y0], [cur.x1, cur.y1], [cur.x0, cur.y1]].map(
    ([u, v]) => [(u * cn - v * sn) * f, (u * sn + v * cn) * f] as [number, number],
  );
  const aspect = (cur.x1 - cur.x0) / (cur.y1 - cur.y0);
  if (aspect < 0.7 || aspect > 1.4) problems.push("La carta se ve muy deformada: haz la foto de frente.");
  const conf = Math.max(0, Math.min(1, pur * (valid ? 1 : 0.6)));
  return {
    ok: valid && pur > 0.7, grid, start: valid ? (counts.r === 9 ? "r" : "b") : null,
    confidence: conf, doubtful, counts, corners, problems,
  };
}

/** Gira la cuadrícula 90° en sentido horario (para que la persona la ponga como tiene la carta). */
export function rotateGrid<T>(g: T[], times = 1): T[] {
  let out = g.slice();
  for (let t = 0; t < ((times % 4) + 4) % 4; t++) {
    const n: T[] = new Array(25);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) n[c * N + (N - 1 - r)] = out[r * N + c];
    out = n;
  }
  return out;
}
