import { describe, expect, it } from "vitest";
import { ENCUADRE_INICIAL, LECTURAS_PARA_ENCUADRAR, LECTURAS_PARA_OLVIDAR, LECTURAS_PARA_PERDER, siguienteEncuadre, type Encuadre, type Punto } from "@/lib/vision/encuadre";

const C: Punto[] = [[10, 10], [90, 10], [90, 70], [10, 70]];
const paso = (s: Encuadre, ok: boolean, hay = true) => siguienteEncuadre(s, { corners: hay ? C : [], ok });
const rep = (s: Encuadre, n: number, ok: boolean, hay = true) => { for (let i = 0; i < n; i++) s = paso(s, ok, hay); return s; };

describe("guías de encuadre", () => {
  it("sin carta se queda en buscando", () => expect(rep(ENCUADRE_INICIAL, 5, false, false).fase).toBe("buscando"));
  it("con una mancha que aún no cuadra pasa a ajustando y dibuja el polígono", () => {
    const s = paso(ENCUADRE_INICIAL, false);
    expect(s.fase).toBe("ajustando");
    expect(s.poligono).toHaveLength(4);
  });
  it("necesita varias lecturas buenas seguidas para encuadrar", () => {
    expect(rep(ENCUADRE_INICIAL, LECTURAS_PARA_ENCUADRAR - 1, true).fase).toBe("ajustando");
    expect(rep(ENCUADRE_INICIAL, LECTURAS_PARA_ENCUADRAR, true).fase).toBe("encuadrada");
  });
  it("una lectura mala suelta no hace parpadear la carta encuadrada", () => {
    const s = rep(ENCUADRE_INICIAL, 4, true);
    expect(paso(s, false).fase).toBe("encuadrada");
    expect(rep(s, LECTURAS_PARA_PERDER, false).fase).toBe("ajustando");
  });
  it("perder la carta vuelve a ajustando y luego a buscando", () => {
    let s = rep(ENCUADRE_INICIAL, 4, true);
    s = rep(s, LECTURAS_PARA_PERDER, false, false);
    expect(s.fase).toBe("ajustando");
    s = rep(s, LECTURAS_PARA_OLVIDAR, false, false);
    expect(s.fase).toBe("buscando");
    expect(s.poligono).toHaveLength(0);
  });
  it("el polígono se suaviza hacia la nueva lectura", () => {
    let s = paso(ENCUADRE_INICIAL, false);
    s = siguienteEncuadre(s, { corners: C.map(([x, y]) => [x + 20, y] as Punto), ok: false });
    expect(s.poligono[0][0]).toBeGreaterThan(10);
    expect(s.poligono[0][0]).toBeLessThan(30);
  });
});
