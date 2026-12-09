/** Estado de las guías de encuadre en directo (V-45 a V-47). Puro y sin DOM: se prueba con tests. */
export type Fase = "buscando" | "ajustando" | "encuadrada";
export type Punto = [number, number];
export type Encuadre = { fase: Fase; ok: number; fallos: number; sinCarta: number; poligono: Punto[] };

export const ENCUADRE_INICIAL: Encuadre = { fase: "buscando", ok: 0, fallos: 0, sinCarta: 0, poligono: [] };
/** Lecturas buenas seguidas para dar la carta por encuadrada. */
export const LECTURAS_PARA_ENCUADRAR = 3;
/** Lecturas malas seguidas para bajar de Encuadrada a Ajustando. */
export const LECTURAS_PARA_PERDER = 3;
/** Lecturas sin carta seguidas para volver a Buscando (evita parpadeos). */
export const LECTURAS_PARA_OLVIDAR = 8;

const suavizar = (a: Punto[], b: Punto[], k = 0.55): Punto[] =>
  a.length !== 4 ? b : b.map(([x, y], i) => [a[i][0] + (x - a[i][0]) * k, a[i][1] + (y - a[i][1]) * k] as Punto);

/** Siguiente estado a partir de una lectura ligera: `corners` (vacío si no hay carta) y si el recuento es válido. */
export function siguienteEncuadre(s: Encuadre, lectura: { corners: Punto[]; ok: boolean }): Encuadre {
  if (!lectura.corners.length) {
    const sinCarta = s.sinCarta + 1;
    if (sinCarta >= LECTURAS_PARA_OLVIDAR) return { ...ENCUADRE_INICIAL, sinCarta };
    return { ...s, sinCarta, ok: 0, fase: s.fase === "encuadrada" && sinCarta >= LECTURAS_PARA_PERDER ? "ajustando" : s.fase };
  }
  const poligono = suavizar(s.poligono, lectura.corners);
  if (lectura.ok) {
    const ok = s.ok + 1;
    return { fase: ok >= LECTURAS_PARA_ENCUADRAR || s.fase === "encuadrada" ? "encuadrada" : "ajustando", ok, fallos: 0, sinCarta: 0, poligono };
  }
  const fallos = s.fallos + 1;
  const pierde = s.fase === "encuadrada" && fallos < LECTURAS_PARA_PERDER;
  return { fase: pierde ? "encuadrada" : "ajustando", ok: 0, fallos, sinCarta: 0, poligono };
}
