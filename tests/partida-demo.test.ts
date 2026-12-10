import { describe, expect, it } from "vitest";
import type { Cell } from "@/lib/vision/keycard";
import { claveEjemplo, deshacer, destapar, etiqueta, nuevaDemo, pasar, quedan, validarClave } from "@/lib/demo/partida-demo";

describe("partida de demo desde la foto", () => {
  const ej = claveEjemplo(4, 5)!;
  const idx = (c: Cell, n = 0) => ej.clave.map((x, i) => (x === c ? i : -1)).filter((i) => i >= 0)[n];
  it("la clave de ejemplo de 4×5 cuadra y siempre es la misma", () => {
    expect(validarClave(ej.clave, 4, 5)).toBe("b");
    expect(claveEjemplo(4, 5)!.clave).toEqual(ej.clave);
    expect(ej.clave.filter((c) => c === "b")).toHaveLength(8);
  });
  it("hay clave de ejemplo para 5×5 y 4×4, y no para otras formas", () => {
    expect(claveEjemplo(5, 5)).not.toBeNull(); expect(claveEjemplo(4, 4)).not.toBeNull(); expect(claveEjemplo(3, 3)).toBeNull();
  });
  it("rechaza una clave con recuentos que no cuadran o de otro tamaño", () => {
    expect(() => validarClave(ej.clave.map(() => "n" as Cell), 4, 5)).toThrow(/recuentos/);
    expect(() => validarClave(ej.clave, 5, 5)).toThrow();
  });
  it("destapar un agente propio sigue el turno; uno rival o un civil lo pasa", () => {
    let d = nuevaDemo(ej.clave, 4, 5);
    d = destapar(d, idx("b")); expect(d.turno).toBe("b"); expect(quedan(d, "b")).toBe(7);
    d = destapar(d, idx("r")); expect(d.turno).toBe("r"); expect(quedan(d, "r")).toBe(6);
    d = destapar(d, idx("n")); expect(d.turno).toBe("b");
  });
  it("el asesino hace perder al equipo en turno y bloquea el resto", () => {
    let d = nuevaDemo(ej.clave, 4, 5);
    d = destapar(d, idx("k")); expect(d.ganador).toBe("r");
    expect(destapar(d, idx("b")).destapadas).toHaveLength(1);
  });
  it("gana quien destapa todos sus agentes (también si los destapa el rival)", () => {
    let d = nuevaDemo(ej.clave, 4, 5);
    for (let k = 0; k < 8; k++) d = destapar(d, idx("b", k));
    expect(d.ganador).toBe("b");
    let e = nuevaDemo(ej.clave, 4, 5);
    for (let k = 0; k < 7; k++) e = destapar(e, idx("r", k));
    expect(e.ganador).toBe("r");
  });
  it("deshacer vuelve atrás destape y turno, y pasar turno también se deshace", () => {
    let d = nuevaDemo(ej.clave, 4, 5);
    d = destapar(d, idx("r")); expect(d.turno).toBe("r");
    d = deshacer(d); expect(d.destapadas).toHaveLength(0); expect(d.turno).toBe("b");
    d = pasar(d); expect(d.turno).toBe("r"); d = deshacer(d); expect(d.turno).toBe("b");
    expect(deshacer(d)).toBe(d);
  });
  it("las etiquetas van por columna y fila (A1 arriba a la izquierda)", () => {
    expect(etiqueta(0, 5)).toBe("A1"); expect(etiqueta(4, 5)).toBe("E1"); expect(etiqueta(19, 5)).toBe("E4");
  });
});
