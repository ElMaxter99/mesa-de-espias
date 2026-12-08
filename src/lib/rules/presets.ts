import type { Size } from "./types";

export interface Layout {
  rows: number;
  cols: number;
  /** Agentes del equipo que empieza / del otro, civiles y asesinos. */
  starter: number;
  other: number;
  civil: number;
  assassin: number;
}

/** Recuentos por tamaño de tablero. Ver docs/REGLAS.md. */
export const LAYOUTS: Record<Size, Layout> = {
  "5x5": { rows: 5, cols: 5, starter: 9, other: 8, civil: 7, assassin: 1 },
  "4x5": { rows: 4, cols: 5, starter: 8, other: 7, civil: 4, assassin: 1 },
  "4x4": { rows: 4, cols: 4, starter: 6, other: 5, civil: 5, assassin: 0 },
};

export const cellCount = (s: Size) => LAYOUTS[s].rows * LAYOUTS[s].cols;
