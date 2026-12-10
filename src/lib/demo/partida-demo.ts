// Partida de DEMO de «Tablero físico» a partir de la foto del tablero (V-63 a V-66).
// Vive solo en el móvil (ruta de pruebas): no crea sala, ni tele, ni jugadores. Las reglas de color, turno y victoria son las de siempre
// (agente propio: sigue; civil o agente rival: pasa el turno; asesino: pierde el equipo en turno; gana quien destapa todos sus agentes).
// Las reglas «de verdad» del modo físico están en `src/lib/rules` (PR del tablero físico); esto es una copia mínima para probar, no un segundo motor de juego.
import { SIZES, type Cell, type Size } from "../vision/keycard";

export type Equipo = "r" | "b";
export interface Demo {
  clave: Cell[];
  cols: number; filas: number;
  turno: Equipo;
  /** Orden en que se destapó cada carta (índices). */
  destapadas: number[];
  ganador: Equipo | null;
  /** Estado anterior a cada destape o paso de turno, para deshacer. */
  historial: { destapadas: number[]; turno: Equipo; ganador: Equipo | null }[];
  aviso: string;
}

export const etiqueta = (i: number, cols: number) => `${"ABCDE"[i % cols]}${Math.floor(i / cols) + 1}`;
export const NOMBRE: Record<Equipo, string> = { r: "rojo", b: "azul" };
const otro = (e: Equipo): Equipo => (e === "r" ? "b" : "r");

/** Tamaño de tablero (filas × columnas) → tipo conocido, o null. */
export function tamanoDe(filas: number, cols: number): Size | null {
  return (Object.keys(SIZES) as Size[]).find((s) => SIZES[s].rows === filas && SIZES[s].cols === cols) ?? null;
}

/** Comprueba que la clave cuadra con el tablero y devuelve quién empieza; si no, lanza un error legible. */
export function validarClave(clave: Cell[], filas: number, cols: number): Equipo {
  const size = tamanoDe(filas, cols);
  if (!size || clave.length !== filas * cols) throw new Error("La clave no tiene el mismo tamaño que el tablero.");
  const L = SIZES[size], c = { r: 0, b: 0, n: 0, k: 0 };
  clave.forEach((x) => c[x]++);
  const empieza: Equipo | null = c.r === L.starter && c.b === L.other ? "r" : c.b === L.starter && c.r === L.other ? "b" : null;
  if (!empieza || c.n !== L.civil || c.k !== L.assassin) throw new Error("Los recuentos de la clave no cuadran con este tablero.");
  return empieza;
}

/** Clave de ejemplo, siempre la misma para un tamaño (sale de una mezcla fija, no de una carta real). */
export function claveEjemplo(filas: number, cols: number): { clave: Cell[]; empieza: Equipo } | null {
  const size = tamanoDe(filas, cols);
  if (!size) return null;
  const L = SIZES[size], empieza: Equipo = "b";
  const clave: Cell[] = [...Array(L.starter).fill("b"), ...Array(L.other).fill("r"), ...Array(L.civil).fill("n"), ...Array(L.assassin).fill("k")];
  let s = 20261209; // mezcla de Fisher-Yates con un generador congruencial fijo
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  for (let i = clave.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [clave[i], clave[j]] = [clave[j], clave[i]]; }
  return { clave, empieza };
}

export function nuevaDemo(clave: Cell[], filas: number, cols: number): Demo {
  const turno = validarClave(clave, filas, cols);
  return { clave, cols, filas, turno, destapadas: [], ganador: null, historial: [], aviso: `Empieza el equipo ${NOMBRE[turno]}.` };
}

export const quedan = (d: Demo, e: Equipo) => d.clave.filter((c, i) => c === e && !d.destapadas.includes(i)).length;

const guardar = (d: Demo) => [...d.historial, { destapadas: d.destapadas, turno: d.turno, ganador: d.ganador }].slice(-40);

export function destapar(d: Demo, i: number): Demo {
  if (d.ganador || i < 0 || i >= d.clave.length || d.destapadas.includes(i)) return d;
  const c = d.clave[i], et = etiqueta(i, d.cols), n: Demo = { ...d, destapadas: [...d.destapadas, i], historial: guardar(d) };
  if (c === "k") return { ...n, ganador: otro(d.turno), aviso: `${et} es el asesino: pierde el equipo ${NOMBRE[d.turno]}.` };
  const gana = (["r", "b"] as Equipo[]).find((e) => quedan(n, e) === 0);
  if (gana) return { ...n, ganador: gana, aviso: `${et} era el último agente del equipo ${NOMBRE[gana]}: gana.` };
  if (c === d.turno) return { ...n, aviso: `${et} es un agente ${NOMBRE[c]}: sigue el turno.` };
  const sig = otro(d.turno);
  return { ...n, turno: sig, aviso: `${et} es ${c === "n" ? "un civil" : `un agente ${NOMBRE[c]}`}: pasa al equipo ${NOMBRE[sig]}.` };
}

export function pasar(d: Demo): Demo {
  if (d.ganador) return d;
  const sig = otro(d.turno);
  return { ...d, turno: sig, historial: guardar(d), aviso: `Turno pasado: juega el equipo ${NOMBRE[sig]}.` };
}

export function deshacer(d: Demo): Demo {
  const h = d.historial.at(-1);
  if (!h) return d;
  return { ...d, destapadas: h.destapadas, turno: h.turno, ganador: h.ganador, historial: d.historial.slice(0, -1), aviso: "Deshecho." };
}
