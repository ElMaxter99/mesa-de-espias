import { describe, expect, it } from "vitest";
import { ENCUADRE_TABLERO_INICIAL as I, faltan, siguienteEncuadreTablero as sig } from "@/lib/vision/encuadre-tablero";

const lec = (n: number, ok = true) => ({ ok, cartas: Array.from({ length: n }, (_, i) => ({ x: i, y: i, lado: 10 })) });
describe("encuadre del tablero en directo", () => {
  it("cuenta cartas aunque aún no sean válidas", () => {
    const s = sig(I, lec(17, false));
    expect(s.fase).toBe("contando"); expect(s.n).toBe(17); expect(faltan(17)).toBe(3);
  });
  it("necesita 3 lecturas buenas seguidas con 20 cartas para estar listo", () => {
    let s = sig(I, lec(20)); expect(s.fase).toBe("contando");
    s = sig(s, lec(20)); expect(s.fase).toBe("contando");
    s = sig(s, lec(20)); expect(s.fase).toBe("listo");
  });
  it("una lectura mala rompe la racha", () => {
    let s = sig(sig(I, lec(20)), lec(20)); s = sig(s, lec(19, false)); s = sig(s, lec(20)); expect(s.fase).toBe("contando"); expect(s.buenas).toBe(1);
  });
  it("16 y 25 también valen; 21 no", () => {
    for (const n of [16, 25]) { let s = I; for (let i = 0; i < 3; i++) s = sig(s, lec(n)); expect(s.fase).toBe("listo"); }
    let s = I; for (let i = 0; i < 5; i++) s = sig(s, lec(21)); expect(s.fase).toBe("contando"); expect(faltan(21)).toBe(4);
  });
  it("olvida tras 3 lecturas sin cartas", () => {
    let s = sig(I, lec(20)); s = sig(sig(sig(s, lec(0)), lec(0)), lec(0)); expect(s.fase).toBe("buscando"); expect(s.n).toBe(0);
  });
});
