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
export type Size = "5x5" | "4x5" | "4x4";
/** Mismos recuentos que `src/lib/rules/presets.ts` (filas × columnas; 4×5 = 4 filas y 5 columnas, como la caja de imágenes). */
export const SIZES: Record<Size, { rows: number; cols: number; starter: number; other: number; civil: number; assassin: number }> = {
  "5x5": { rows: 5, cols: 5, starter: 9, other: 8, civil: 7, assassin: 1 },
  "4x5": { rows: 4, cols: 5, starter: 8, other: 7, civil: 4, assassin: 1 },
  "4x4": { rows: 4, cols: 4, starter: 6, other: 5, civil: 5, assassin: 0 },
};
export interface KeyReading {
  ok: boolean;
  /** Celdas fila a fila (`rows` × `cols`). La orientación (cuál es «arriba») la confirma la persona. */
  grid: Cell[];
  cols: number;
  rows: number;
  /** Tamaño de tablero reconocido (por recuentos y forma), o null si no cuadra con ninguno. */
  size: Size | null;
  /** Equipo que empieza (el que tiene un agente más), o null si los recuentos no cuadran. */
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

/** Umbrales de color (HSV). Exportados solo para el script de ajuste con fotos reales (`scripts/ajustar-colores.mjs`). */
export const TUNE = { redS: 0.38, redHMax: 12, blueS: 0.3, blueHMin: 208, nHMin: 48, nSMax: 0.45 };

function toCls(r: number, g: number, b: number): Cls {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const v = mx / 255, d = mx - mn, s = mx === 0 ? 0 : d / mx;
  if (v < 0.37 && s < 0.5) return "k";
  if (s < 0.08) return v > 0.72 ? "w" : "x";
  let h: number;
  if (d === 0) h = 0;
  else if (mx === r) h = (60 * ((g - b) / d) + 360) % 360;
  else if (mx === g) h = 60 * ((b - r) / d) + 120;
  else h = 60 * ((r - g) / d) + 240;
  // Valores medidos en fotos reales de la caja de imágenes: rojo ≈ 355–6° (s .43–.59), azul ≈ 225–233° (s .38–.6; lavanda con luz fría), civil amarillo pálido ≈ 45–90° (s .13–.35 según la luz), negro v < .37. Los umbrales de TUNE salen de `scripts/ajustar-colores.mjs` (una combinación en el interior de las que leen todas las fotos reales).
  // La piel (≈ 10–25°, s ≈ .3–.45) y un tapete celeste (≈ 200°, s ≈ .3) no cuentan.
  if (s > TUNE.redS && (h <= TUNE.redHMax || h > 335) && v > 0.3) return "r";
  if (s > TUNE.blueS && h >= TUNE.blueHMin && h <= 262 && v > 0.4) return "b";
  if (s <= TUNE.nSMax && h >= TUNE.nHMin && h <= 110 && v > 0.5) return "n";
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

/** Componente conexa más parecida a una carta: la que tiene a la vez rojo y azul (anchor: 1 = rojo, 2 = azul). Un fondo de un solo color no vale. */
function bestComponent(dil: Uint8Array, anchor: Uint8Array, w: number, h: number) {
  const lab = new Int32Array(w * h);
  let best = 0, bestScore = 0, bestTotal = 0, id = 0;
  const stack: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!dil[s] || lab[s]) continue;
    id++; lab[s] = id; stack.push(s);
    let nr = 0, nb = 0;
    while (stack.length) {
      const p = stack.pop()!;
      if (anchor[p] === 1) nr++; else if (anchor[p] === 2) nb++;
      const x = p % w, y = (p - x) / w;
      if (x > 0 && dil[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack.push(p - 1); }
      if (x < w - 1 && dil[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack.push(p + 1); }
      if (y > 0 && dil[p - w] && !lab[p - w]) { lab[p - w] = id; stack.push(p - w); }
      if (y < h - 1 && dil[p + w] && !lab[p + w]) { lab[p + w] = id; stack.push(p + w); }
    }
    const score = 2 * Math.min(nr, nb) + 0.01 * (nr + nb);
    if (score > bestScore) { bestScore = score; best = id; bestTotal = nr + nb; }
  }
  return { lab, best, score: bestScore, total: bestTotal };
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
    if (c === "r") anchor[i] = 1;
    else if (c === "b") anchor[i] = 2;
    if (c === "r" || c === "b" || c === "n") card[i] = 1;
  }
  const fail = (problems: string[]): KeyReading => ({
    ok: false, grid: Array(25).fill("n"), cols: 5, rows: 5, size: null, start: null, confidence: 0, doubtful: [], corners: [],
    counts: { r: 0, b: 0, n: 0, k: 0 }, problems,
  });

  const rad = Math.max(3, Math.round(Math.max(w, h) * 0.025));
  const dil = dilate(anchor.map((v) => (v ? 1 : 0)) as Uint8Array, w, h, rad);
  const comp = bestComponent(dil, anchor, w, h);
  if (comp.total < 40 || comp.score < 20) return fail(["No se ve la carta: encuádrala completa, con luz pareja y sobre un fondo liso."]);

  // Píxeles de carta (ancla + beige) cerca de la componente.
  const near = dilate(dil.map((v, i) => (comp.lab[i] === comp.best && v ? 1 : 0)) as Uint8Array, w, h, rad);
  const pts: number[] = [];
  for (let i = 0; i < w * h; i++) if (card[i] && near[i]) pts.push(i % w, Math.floor(i / w));
  const stride = Math.max(1, Math.floor(pts.length / 2 / 12000));
  const sub: number[] = [];
  for (let i = 0; i < pts.length / 2; i += stride) sub.push(pts[2 * i], pts[2 * i + 1]);
  const rect = fitRect(Float32Array.from(sub));

  const layouts: Size[] = ["5x5", "4x5", "4x4"];
  type Cand = { size: Size; cols: number; rows: number; score: number; cells: Sample[]; x0: number; x1: number; y0: number; y1: number; valid: boolean };
  const sampleCell = (cols: number, rows: number, x0: number, x1: number, y0: number, y1: number, r: number, c: number): Sample => {
    const cu = x0 + ((c + 0.5) * (x1 - x0)) / cols, cv = y0 + ((r + 0.5) * (y1 - y0)) / rows;
    const hu = ((x1 - x0) / cols) * 0.25, hv = ((y1 - y0) / rows) * 0.25;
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
    // Los símbolos claros de la carta (círculo, rombo) no son de ningún color: se ignoran, pero tiene que haber color suficiente.
    const classified = cnt.r + cnt.b + cnt.n + cnt.k;
    return { cls: bv > 0 ? bk : null, purity: classified ? (bv / classified) * Math.min(1, classified / (0.45 * tot)) : 0 };
  };
  const isValid = (size: Size, cn: Record<Cell, number>) => {
    const L = SIZES[size], t = cn.r + cn.b;
    return cn.k === L.assassin && cn.n === L.civil && t === L.starter + L.other && (cn.r === L.starter || cn.b === L.starter) && (cn.r === L.other || cn.b === L.other);
  };
  const evaluate = (size: Size, cols: number, rows: number, o: number[]): Cand => {
    const x0 = rect.x0 + o[0] * (rect.x1 - rect.x0), x1 = rect.x1 - o[1] * (rect.x1 - rect.x0);
    const y0 = rect.y0 + o[2] * (rect.y1 - rect.y0), y1 = rect.y1 - o[3] * (rect.y1 - rect.y0);
    if (x1 - x0 < 10 || y1 - y0 < 10) return { size, cols, rows, score: -1, cells: [], x0, x1, y0, y1, valid: false };
    const cells: Sample[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push(sampleCell(cols, rows, x0, x1, y0, y1, r, c));
    const pur = cells.reduce((a, c) => a + c.purity, 0) / cells.length;
    const cn = { r: 0, b: 0, n: 0, k: 0 };
    cells.forEach((c) => c.cls && cn[c.cls]++);
    const L = SIZES[size];
    const valid = isValid(size, cn);
    const near = Math.abs(cn.k - L.assassin) + Math.abs(cn.n - L.civil) + Math.abs(cn.r + cn.b - L.starter - L.other);
    // Las casillas son casi cuadradas: una cuadrícula muy alargada es sospechosa.
    const sq = Math.abs(Math.log((x1 - x0) / cols / ((y1 - y0) / rows)));
    return { size, cols, rows, score: pur + (valid ? 0.4 : 0) - 0.02 * near - 0.5 * sq, cells, x0, x1, y0, y1, valid };
  };
  // Para cada tamaño (y su traspuesta si no es cuadrado): descenso por coordenadas sobre los 4 márgenes.
  let cur: Cand | null = null;
  for (const size of layouts) {
    const L = SIZES[size];
    for (const [cols, rows] of L.cols === L.rows ? [[L.cols, L.rows]] : [[L.cols, L.rows], [L.rows, L.cols]]) {
      const off = [0, 0, 0, 0];
      let best = evaluate(size, cols, rows, off);
      for (let pass = 0; pass < 3; pass++)
        for (let side = 0; side < 4; side++)
          for (let d = -0.22; d <= 0.1001; d += 0.01) {
            const t = off.slice(); t[side] = d;
            const e = evaluate(size, cols, rows, t);
            if (e.score > best.score + 1e-6) { best = e; off[side] = d; }
          }
      if (!cur || best.score > cur.score) cur = best;
    }
  }
  const best = cur!;
  let grid = best.cells.map((c) => c.cls ?? "n") as Cell[];
  let cols = best.cols, rows = best.rows;
  const counts = { r: 0, b: 0, n: 0, k: 0 };
  grid.forEach((c) => counts[c]++);
  const problems: string[] = [];
  const valid = best.valid;
  if (!valid) problems.push(`Recuento inesperado (rojo ${counts.r}, azul ${counts.b}, civiles ${counts.n}, asesino ${counts.k}): revisa las celdas marcadas.`);
  const pur = best.cells.reduce((a, c) => a + c.purity, 0) / best.cells.length;
  let doubtful = best.cells.map((c, i) => (c.purity < 0.75 ? i : -1)).filter((i) => i >= 0);
  const f = sm.f, cn = Math.cos(rect.a), sn = Math.sin(rect.a);
  const corners = [[best.x0, best.y0], [best.x1, best.y0], [best.x1, best.y1], [best.x0, best.y1]].map(
    ([u, v]) => [(u * cn - v * sn) * f, (u * sn + v * cn) * f] as [number, number],
  );
  const aspect = (best.x1 - best.x0) / (best.y1 - best.y0);
  if (aspect < 0.6 || aspect > 1.7) problems.push("La carta se ve muy deformada: haz la foto de frente.");
  // Los tableros rectangulares se devuelven apaisados (más columnas que filas), como en las reglas.
  if (cols < rows) {
    grid = rotateGrid(grid, cols, rows, 1);
    const t = cols; cols = rows; rows = t;
    // Casillas dudosas: se recalculan por posición tras girar.
    doubtful = doubtful.map((i) => { const y = Math.floor(i / best.cols), x = i % best.cols; return x * best.rows + (best.rows - 1 - y); });
  }
  const conf = Math.max(0, Math.min(1, pur * (valid ? 1 : 0.6)));
  const L = SIZES[best.size];
  return {
    ok: valid && pur > 0.7, grid, cols, rows, size: valid ? best.size : null,
    start: valid ? (counts.r === L.starter ? "r" : "b") : null,
    confidence: conf, doubtful, counts, corners, problems,
  };
}

/** Gira la cuadrícula (`cols` × `rows`) 90° en sentido horario `times` veces; con giros impares cambian filas y columnas. */
export function rotateGrid<T>(g: T[], cols: number, rows: number, times = 1): T[] {
  let out = g.slice(), c = cols, r = rows;
  for (let t = 0; t < ((times % 4) + 4) % 4; t++) {
    const n: T[] = new Array(out.length);
    for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) n[x * r + (r - 1 - y)] = out[y * c + x];
    out = n; [c, r] = [r, c];
  }
  return out;
}
