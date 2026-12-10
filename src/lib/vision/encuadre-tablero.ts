// (En directo basta con que haya una rejilla válida de 16, 20 o 25 cartas: la orientación se comprueba después, al leer la foto.)
// Estado del encuadre en directo del tablero de imágenes (V-57 a V-59). Puro y testeable: recibe el recuento de cada lectura ligera.
export const CUENTAS_VALIDAS = [16, 20, 25] as const;
export type FaseTablero = "buscando" | "contando" | "listo";
export interface EncuadreTablero {
  fase: FaseTablero;
  /** Cartas contadas en la última lectura (0 = ninguna). */
  n: number;
  /** Centro y lado de cada carta en píxeles del vídeo. */
  cartas: { x: number; y: number; lado: number }[];
  buenas: number; vacias: number;
}
export const ENCUADRE_TABLERO_INICIAL: EncuadreTablero = { fase: "buscando", n: 0, cartas: [], buenas: 0, vacias: 0 };
const BUENAS_PARA_LISTO = 3, VACIAS_PARA_OLVIDAR = 3;

/** Cuántas cartas faltan (positivo) o sobran (negativo) para la cuenta válida más cercana por encima, o la mayor si se pasa. */
export function faltan(n: number): number {
  const sig = CUENTAS_VALIDAS.find((v) => v >= n);
  return sig === undefined ? 25 - n : sig - n;
}

export function siguienteEncuadreTablero(s: EncuadreTablero, lec: { cartas: { x: number; y: number; lado: number }[]; ok: boolean }): EncuadreTablero {
  const n = lec.cartas.length;
  if (n === 0) {
    const vacias = s.vacias + 1;
    return vacias >= VACIAS_PARA_OLVIDAR ? { ...ENCUADRE_TABLERO_INICIAL, vacias } : { ...s, vacias };
  }
  const valida = (CUENTAS_VALIDAS as readonly number[]).includes(n) && lec.ok;
  const buenas = valida ? s.buenas + 1 : 0;
  return { fase: valida && buenas >= BUENAS_PARA_LISTO ? "listo" : "contando", n, cartas: lec.cartas, buenas, vacias: 0 };
}
