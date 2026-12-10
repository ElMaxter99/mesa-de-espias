/**
 * Lectura del tablero de cartas de imagen a partir de una foto (sin IA, todo en el móvil).
 * Encuentra las cartas (papel claro sobre la mesa), las ordena en una rejilla y detecta, por carta, en qué esquina está la marca crema
 * de orientación. En las cartas reales esa marca va arriba a la izquierda cuando la carta está derecha.
 */
import type { Img } from "./keycard";

export type Esquina = "tl" | "tr" | "br" | "bl";
export interface CartaVista {
  /** Centro y lado aproximado (píxeles de la imagen leída). */
  x: number; y: number; lado: number;
  /** Esquina donde está la marca crema (null si no se ve). */
  esquina: Esquina | null;
  /** Posición en la rejilla tal como sale en la foto (fila, columna). */
  fila: number; col: number;
}
export interface LecturaTablero {
  ok: boolean;
  cartas: CartaVista[];
  /** Filas × columnas tal como salen en la foto. */
  filas: number; cols: number;
  /** Giros de 90° en sentido horario que hay que dar a la foto para que la marca quede arriba a la izquierda. */
  giro: 0 | 1 | 2 | 3;
  /** Rejilla tras el giro: índice de `cartas` que va en cada casilla, en orden de lectura. */
  orden: number[];
  filasFinal: number; colsFinal: number;
  /** Cartas cuya marca no coincide con la del resto del tablero. */
  malOrientadas: number[];
  /** Inclinación de la rejilla en grados (positivo = girada en sentido horario). */
  inclinacion: number;
  problemas: string[];
  /** Cartas que se ven aunque no se haya podido leer el tablero (recuento no válido): sirven para contar en directo. */
  candidatas: { x: number; y: number; lado: number }[];
}

const TAMANOS = [20, 25, 16];

function hsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx / 255];
}

function reducir(img: Img, max: number): { w: number; h: number; d: Uint8ClampedArray; f: number } {
  const f = Math.max(1, Math.max(img.width, img.height) / max);
  const w = Math.floor(img.width / f), h = Math.floor(img.height / f);
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx0 = Math.floor(x * f), sx1 = Math.max(sx0 + 1, Math.floor((x + 1) * f)), sy0 = Math.floor(y * f), sy1 = Math.max(sy0 + 1, Math.floor((y + 1) * f));
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = sy0; yy < sy1; yy++) for (let xx = sx0; xx < sx1; xx++) { const i = (yy * img.width + xx) * 4; r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
    const o = (y * w + x) * 4; d[o] = r / n; d[o + 1] = g / n; d[o + 2] = b / n; d[o + 3] = 255;
  }
  return { w, h, d, f };
}

/** Papel de la carta: claro y casi sin color (la madera tiene más saturación; un tapete verde pálido se descarta por tono). Umbrales holgados para luz tenue: con poca luz el papel llega a v≈0.65. */
const esPapel = (r: number, g: number, b: number) => { const [h, s, v] = hsv(r, g, b); return v > 0.62 && s < 0.2 && !(s > 0.07 && h > 70 && h < 170); };
/** Marca crema: tono entre naranja y amarillo, saturación media-baja, muy clara. */
const esCrema = (r: number, g: number, b: number) => { const [h, s, v] = hsv(r, g, b); return v > 0.8 && s > 0.1 && s < 0.4 && h > 18 && h < 55; };

export function readBoard(img: Img): LecturaTablero {
  const { w, h, d, f } = reducir(img, 480);
  // Papel o marca crema: las dos forman parte de la carta (la esquina crema muerde el borde).
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = esPapel(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) || esCrema(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) ? 1 : 0;
  // Cierre morfológico suave para unir el dibujo oscuro del interior con el borde claro.
  const dil = (m: Uint8Array, r: number) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let dy = -r; dy <= r && !v; dy++) for (let dx = -r; dx <= r; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < h && xx >= 0 && xx < w && m[yy * w + xx]) { v = 1; break; } } o[y * w + x] = v; } return o; };
  const ero = (m: Uint8Array, r: number) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 1; for (let dy = -r; dy <= r && v; dy++) for (let dx = -r; dx <= r; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || yy >= h || xx < 0 || xx >= w || !m[yy * w + xx]) { v = 0; break; } } o[y * w + x] = v; } return o; };
  // Se rellenan los huecos encerrados (el dibujo negro dentro del borde claro de la carta) y se vuelve al tamaño original.
  const m1 = dil(mask, 1);
  const fuera = new Uint8Array(w * h);
  const q0: number[] = [];
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = y * w + x; if (!m1[i] && !fuera[i]) { fuera[i] = 1; q0.push(i); } }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = y * w + x; if (!m1[i] && !fuera[i]) { fuera[i] = 1; q0.push(i); } }
  while (q0.length) {
    const p = q0.pop()!; const x = p % w, y = (p - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && xx < w && yy >= 0 && yy < h) { const j = yy * w + xx; if (!m1[j] && !fuera[j]) { fuera[j] = 1; q0.push(j); } } }
  }
  const lleno = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) lleno[i] = fuera[i] ? 0 : 1;
  const closed = ero(lleno, 1);
  // Componentes conexas.
  const lab = new Int32Array(w * h).fill(-1);
  const comps: { id: number; n: number; x0: number; y0: number; x1: number; y1: number; sx: number; sy: number }[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!closed[s] || lab[s] >= 0) continue;
    const id = comps.length; const c = { id, n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    const q = [s]; lab[s] = id;
    while (q.length) {
      const p = q.pop()!; const x = p % w, y = (p - x) / w;
      c.n++; c.sx += x; c.sy += y; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && xx < w && yy >= 0 && yy < h && closed[yy * w + xx] && lab[yy * w + xx] < 0) { lab[yy * w + xx] = id; q.push(yy * w + xx); } }
    }
    comps.push(c);
  }
  const cand = (l: typeof comps) => l.map((c) => { const { bw, bh } = { bw: c.x1 - c.x0 + 1, bh: c.y1 - c.y0 + 1 }; return { x: ((c.x0 + c.x1) / 2) * f, y: ((c.y0 + c.y1) / 2) * f, lado: ((bw + bh) / 2) * f }; });
  const fallo = (problemas: string[], candidatas: LecturaTablero["candidatas"] = []): LecturaTablero => ({ ok: false, cartas: [], filas: 0, cols: 0, giro: 0, orden: [], filasFinal: 0, colsFinal: 0, malOrientadas: [], inclinacion: 0, problemas, candidatas });
  // Cartas: casi cuadradas y con tamaño parecido al de la mayoría.
  const bb = (c: (typeof comps)[number]) => ({ bw: c.x1 - c.x0 + 1, bh: c.y1 - c.y0 + 1 });
  // Cartas pegadas por una sombra o un hueco muy fino salen como una sola mancha alargada: se parte en trozos iguales (largo/alto ÷ lado de una carta normal), en fila, columna o bloque.
  {
    const sq = comps.filter((c) => { const { bw, bh } = bb(c); return c.n > 100 && bw > 12 && bw / bh > 0.7 && bw / bh < 1.43 && c.n / (bw * bh) > 0.6; });
    if (sq.length >= 4) {
      const lados = sq.map((c) => Math.sqrt(bb(c).bw * bb(c).bh)).sort((a, b) => a - b); const L = lados[Math.floor(lados.length / 2)];
      for (const c of comps.slice()) {
        const { bw, bh } = bb(c);
        if (c.n < 100 || bw <= 12 || bh <= 12) continue;
        const kx = Math.round(bw / L), ky = Math.round(bh / L), k = kx * ky;
        if (k < 2 || k > 6 || kx > 5 || ky > 5 || bw / kx < L * 0.7 || bw / kx > L * 1.4 || bh / ky < L * 0.7 || bh / ky > L * 1.4 || c.n / (bw * bh) < 0.5) continue;
        const nuevos = Array.from({ length: k }, (_, j) => ({ id: comps.length + j, n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 }));
        for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) {
          if (lab[y * w + x] !== c.id) continue;
          const j = Math.min(ky - 1, Math.floor(((y - c.y0) / bh) * ky)) * kx + Math.min(kx - 1, Math.floor(((x - c.x0) / bw) * kx)), q = nuevos[j];
          lab[y * w + x] = q.id; q.n++; q.sx += x; q.sy += y; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y;
        }
        c.n = 0; comps.push(...nuevos);
      }
    }
  }
  const cuadradas = comps.filter((c) => { const { bw, bh } = bb(c); return c.n > 100 && bw > 12 && bw / bh > 0.6 && bw / bh < 1.6 && c.n / (bw * bh) > 0.3; });
  // Cartas de tamaño parecido al mediano (se usa también para contar en directo cuando aún no hay tablero válido).
  const parecidas = (l: typeof cuadradas) => { if (l.length < 2) return []; const ar = l.map((c) => bb(c).bw * bb(c).bh).sort((a, b) => a - b); const m = ar[Math.floor(ar.length / 2)]; return l.filter((c) => { const a = bb(c).bw * bb(c).bh; return a > m * 0.6 && a < m * 1.6; }); };
  if (cuadradas.length < 12) return fallo(["No veo suficientes cartas. Pon todas las cartas a la vista, separadas y con luz pareja."], cand(parecidas(cuadradas)));
  // El tamaño se juzga por la caja (las cartas con mucho dibujo oscuro tienen menos papel visible).
  const areas = cuadradas.map((c) => bb(c).bw * bb(c).bh).sort((a, b) => a - b);
  const med = areas[Math.floor(areas.length / 2)];
  const cartasC = cuadradas.filter((c) => { const a = bb(c).bw * bb(c).bh; return a > med * 0.6 && a < med * 1.6; });
  const n = cartasC.length;
  if (!TAMANOS.includes(n)) return fallo([`He encontrado ${n} cartas y debería haber 16, 20 o 25. Revisa que estén todas a la vista y separadas.`], cand(cartasC));
  const lado = Math.sqrt(med) * 1.1;
  const pts = cartasC.map((c) => ({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }));

  // Rejilla: se prueba cada inclinación y se agrupan los centros por filas y columnas.
  const agrupar = (v: number[]) => {
    const idx = v.map((_, i) => i).sort((a, b) => v[a] - v[b]); const g: number[][] = [[idx[0]]];
    for (let k = 1; k < idx.length; k++) { if (v[idx[k]] - v[idx[k - 1]] > lado * 0.5) g.push([idx[k]]); else g[g.length - 1].push(idx[k]); }
    return g;
  };
  let mejor: { ang: number; filasG: number[][]; colsG: number[][]; costo: number } | null = null;
  for (let a = -25; a <= 25; a += 0.5) {
    const cs = Math.cos((a * Math.PI) / 180), sn = Math.sin((a * Math.PI) / 180);
    const u = pts.map((p) => p.x * cs + p.y * sn), v = pts.map((p) => -p.x * sn + p.y * cs);
    const fg = agrupar(v), cg = agrupar(u);
    if (fg.length * cg.length !== n || fg.some((g) => g.length !== cg.length) || cg.some((g) => g.length !== fg.length)) continue;
    const dispersion = (gs: number[][], z: number[]) => gs.reduce((t, g) => { const m = g.reduce((s, i) => s + z[i], 0) / g.length; return t + g.reduce((s, i) => s + (z[i] - m) ** 2, 0); }, 0);
    const costo = dispersion(fg, v) + dispersion(cg, u);
    if (!mejor || costo < mejor.costo) mejor = { ang: a, filasG: fg, colsG: cg, costo };
  }
  if (!mejor) return fallo(["No consigo ordenar las cartas en filas y columnas. Colócalas en rejilla, sin solaparse."], cand(cartasC));
  const cs = Math.cos((mejor.ang * Math.PI) / 180), sn = Math.sin((mejor.ang * Math.PI) / 180);
  const filas = mejor.filasG.length, cols = mejor.colsG.length;
  // Caja ajustada de cada carta en el marco de la rejilla (así las ventanas de las esquinas quedan sobre el borde real de la carta).
  const ids = new Map<number, number>(); cartasC.forEach((c, i) => ids.set(c.id, i));
  const cajas = cartasC.map(() => ({ u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity }));
  for (let i = 0; i < w * h; i++) {
    const k = lab[i] >= 0 ? ids.get(lab[i]) : undefined;
    if (k === undefined) continue;
    const x = i % w, y = (i - x) / w, u = x * cs + y * sn, v = -x * sn + y * cs, b = cajas[k];
    if (u < b.u0) b.u0 = u; if (u > b.u1) b.u1 = u; if (v < b.v0) b.v0 = v; if (v > b.v1) b.v1 = v;
  }
  const fila = new Array<number>(n), col = new Array<number>(n);
  mejor.filasG.forEach((g, r) => g.forEach((i) => (fila[i] = r)));
  mejor.colsG.forEach((g, c) => g.forEach((i) => (col[i] = c)));

  // Marca crema de cada carta: se cuenta el crema en una ventana sobre cada esquina de su caja y gana la esquina con más.
  const cartas: CartaVista[] = pts.map((p, i) => {
    const bx = cajas[i], cu = (bx.u0 + bx.u1) / 2, cv = (bx.v0 + bx.v1) / 2;
    const ancho = bx.u1 - bx.u0, alto = bx.v1 - bx.v0, ven = Math.min(ancho, alto) * 0.30;
    const cuenta: Record<Esquina, number> = { tl: 0, tr: 0, br: 0, bl: 0 };
    for (const [e, u0, v0] of [["tl", bx.u0, bx.v0], ["tr", bx.u1 - ven, bx.v0], ["br", bx.u1 - ven, bx.v1 - ven], ["bl", bx.u0, bx.v1 - ven]] as [Esquina, number, number][]) {
      for (let vv = v0 - 2; vv <= v0 + ven + 2; vv += 1) for (let uu = u0 - 2; uu <= u0 + ven + 2; uu += 1) {
        const px = Math.round(uu * cs - vv * sn), py = Math.round(uu * sn + vv * cs);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const o = (py * w + px) * 4;
        if (esCrema(d[o], d[o + 1], d[o + 2])) cuenta[e]++;
      }
    }
    const orden = (Object.entries(cuenta) as [Esquina, number][]).sort((x, y) => y[1] - x[1]);
    const esquina = orden[0][1] >= Math.max(6, ven * ven * 0.03) && orden[0][1] > orden[1][1] * 1.6 ? orden[0][0] : null;
    // Centro de la carta en la imagen: la caja ajustada, de vuelta al marco de la foto.
    const cx = cu * cs + cv * sn, cy = -cu * sn + cv * cs;
    void p; void ancho; void alto;
    return { x: cx * f, y: cy * f, lado: ((ancho + alto) / 2) * f, esquina, fila: fila[i], col: col[i] };
  });

  // Orientación del tablero: la esquina más común. Giro horario de la foto que la deja arriba a la izquierda.
  const votos: Record<Esquina, number> = { tl: 0, tr: 0, br: 0, bl: 0 };
  cartas.forEach((c) => c.esquina && votos[c.esquina]++);
  const [dom, nDom] = (Object.entries(votos) as [Esquina, number][]).sort((a, b) => b[1] - a[1])[0];
  const problemas: string[] = [];
  if (nDom < n * 0.6) problemas.push("No distingo bien la marca de orientación de las cartas: haz la foto de más cerca y con luz pareja.");
  const GIRO: Record<Esquina, 0 | 1 | 2 | 3> = { tl: 0, bl: 1, br: 2, tr: 3 };
  const giro = GIRO[dom];
  const malOrientadas = cartas.map((c, i) => (c.esquina !== dom ? i : -1)).filter((i) => i >= 0);
  if (malOrientadas.length && nDom >= n * 0.6) problemas.push(`${malOrientadas.length} ${malOrientadas.length === 1 ? "carta parece girada" : "cartas parecen giradas o no se ve su marca"}.`);

  // Rejilla tras el giro (índice de carta en cada casilla, en orden de lectura).
  const grid: number[] = Array(n).fill(-1);
  cartas.forEach((c, i) => (grid[c.fila * cols + c.col] = i));
  let g = grid, fr = filas, cc = cols;
  for (let t = 0; t < giro; t++) { const out = Array<number>(g.length); for (let y = 0; y < fr; y++) for (let x = 0; x < cc; x++) out[x * fr + (fr - 1 - y)] = g[y * cc + x]; g = out; [fr, cc] = [cc, fr]; }
  return { ok: nDom >= n * 0.6, cartas, filas, cols, giro, orden: g, filasFinal: fr, colsFinal: cc, malOrientadas, inclinacion: mejor.ang, problemas, candidatas: [] };
}
