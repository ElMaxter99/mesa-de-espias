import { IMAGES, getPack, type ImageInfo } from "./content";
import { LAYOUTS, cellCount } from "./presets";
import { rng, shuffle } from "./rng";
import type { Card, Config, Key, Team } from "./types";

export interface Board {
  cards: Card[];
  start: Team;
}

/** Elige imágenes al azar evitando que dos compartan etiqueta (ideas repetidas); si no alcanza, completa con el resto. */
export function pickImages(rand: () => number, n: number): ImageInfo[] {
  const order = shuffle(IMAGES, rand);
  const used = new Set<string>();
  const out: ImageInfo[] = [];
  for (const im of order) {
    if (out.length === n) break;
    if (im.tags.some((t) => used.has(t))) continue;
    out.push(im);
    im.tags.forEach((t) => used.add(t));
  }
  for (const im of order) {
    if (out.length === n) break;
    if (!out.includes(im)) out.push(im);
  }
  return out;
}

/** Genera un tablero determinista a partir de la semilla: contenido sin repetir y clave con los recuentos del tamaño. */
export function generateBoard(config: Config, seed: number): Board {
  const rand = rng(seed);
  const layout = LAYOUTS[config.size];
  const total = cellCount(config.size);
  const pack = getPack(config.pack);

  let wordCount = total;
  let imageCount = 0;
  if (config.content === "images") {
    wordCount = 0;
    imageCount = total;
  } else if (config.content === "mixed") {
    imageCount = Math.floor(total / 2);
    wordCount = total - imageCount;
  }
  if (wordCount > pack.words.length) throw new Error("ERR:pack_pequeno");
  if (imageCount > IMAGES.length) throw new Error("ERR:pocas_imagenes");

  const words = shuffle(pack.words, rand).slice(0, wordCount);
  const images = pickImages(rand, imageCount);
  const content = shuffle(
    [
      ...words.map((t) => ({ kind: "w" as const, text: t })),
      ...images.map((im) => ({ kind: "p" as const, text: im.caption, img: im.id })),
    ],
    rand,
  );

  const start: Team = rand() < 0.5 ? "r" : "b";
  const other: Team = start === "r" ? "b" : "r";
  const keys: Key[] = shuffle(
    [
      ...Array<Key>(layout.starter).fill(start),
      ...Array<Key>(layout.other).fill(other),
      ...Array<Key>(layout.civil).fill("n"),
      ...Array<Key>(layout.assassin).fill("k"),
    ],
    rand,
  );

  const cards: Card[] = content.map((c, i) => ({ i, kind: c.kind, text: c.text, ...("img" in c ? { img: c.img } : {}), key: keys[i], revealed: false }));
  return { cards, start };
}

export function remaining(cards: Card[], team: Team): number {
  return cards.filter((c) => c.key === team && !c.revealed).length;
}
