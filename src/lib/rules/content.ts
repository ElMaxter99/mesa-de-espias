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

export interface ImageInfo {
  id: string;
  caption: string;
  tags: string[];
}

/** Batería propia de imágenes (public/cartas/<id>.webp) con su descripción y etiquetas. */
export const IMAGES: ImageInfo[] = imagenes;
export const IMAGE_CAPTIONS: string[] = IMAGES.map((x) => x.caption);

export function getPack(id: string): PackInfo {
  return PACKS.find((p) => p.id === id) ?? PACKS[0];
}
