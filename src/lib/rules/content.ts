import palabras from "@/data/palabras.json";
import imagenes from "@/data/imagenes.json";

export interface PackInfo {
  id: string;
  name: string;
  words: string[];
}

export const PACKS: PackInfo[] = [
  { id: "cotidiano", name: "Cotidiano", words: palabras.cotidiano },
  { id: "aventura", name: "Aventura", words: palabras.aventura },
  { id: "ciudad", name: "Ciudad", words: palabras.ciudad },
];

/** Descripciones de las imágenes de la batería propia (los ficheros llegan aparte). */
export const IMAGE_CAPTIONS: string[] = imagenes.map((x) => x.caption);

export function getPack(id: string): PackInfo {
  return PACKS.find((p) => p.id === id) ?? PACKS[0];
}
