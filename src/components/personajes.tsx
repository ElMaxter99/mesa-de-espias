"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicCard } from "@/lib/server/service";

/** Ilustraciones finales (V-40 a V-42). Solo presentación: no deciden reglas. */
export const PERSONAJE = {
  lupa: { src: "/personajes/lupa-presenta.webp", alt: "Comandante Lupa" },
  carmin: { src: "/personajes/carmin-contenta.webp", alt: "Agente Carmín, equipo rojo" },
  cobalto: { src: "/personajes/cobalto-contento.webp", alt: "Agente Cobalto, equipo azul" },
  arena: { src: "/personajes/arena-despistada.webp", alt: "Vecina Arena, carta civil" },
  sombra: { src: "/personajes/sombra-aparece.webp", alt: "La Sombra, el asesino" },
} as const;
export type PersonajeId = keyof typeof PERSONAJE;
export const DE_EQUIPO = { r: "carmin", b: "cobalto" } as const;

/** Imagen con texto alternativo; si no carga, se oculta y la partida sigue (el texto y la insignia quedan). */
export function Personaje({ id, height, className }: { id: PersonajeId; height: number; className?: string }) {
  const [fallo, setFallo] = useState(false);
  if (fallo) return null;
  const p = PERSONAJE[id];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={p.src} alt={p.alt} height={height} className={className} style={{ height, width: "auto", flex: "none" }} onError={() => setFallo(true)} />;
}

/** Detecta que se acaba de revelar una carta civil (sin fin de partida) y la mantiene unos segundos. */
export function useCivilRevelado(cards: PublicCard[], over: boolean, ms = 4000) {
  const prev = useRef<Set<number> | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const ahora = new Set(cards.filter((c) => c.revealed).map((c) => c.i));
    const antes = prev.current;
    prev.current = ahora;
    if (!antes || over) return;
    const nueva = cards.some((c) => c.revealed && !antes.has(c.i) && c.key === "n");
    if (!nueva) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), ms);
    return () => clearTimeout(t);
  }, [cards, over, ms]);
  return visible;
}

/** Grupos de retratos para las fichas de las cartas reveladas (V-43/V-44). El retrato sale de la posición de la carta,
 *  así que es el mismo en la tele y en todos los móviles. Para sumar retratos, basta añadir su ruta a la lista del equipo. */
export const RETRATOS: Record<"r" | "b" | "n" | "k", string[]> = {
  r: ["carmin", "rojo-2", "rojo-3", "rojo-4"].map((n) => `/personajes/fichas/ficha-${n}.webp`),
  b: ["cobalto", "azul-2", "azul-3", "azul-4"].map((n) => `/personajes/fichas/ficha-${n}.webp`),
  n: ["arena", "civil-2", "civil-3"].map((n) => `/personajes/fichas/ficha-${n}.webp`),
  k: ["sombra", "sombra-2", "sombra-3"].map((n) => `/personajes/fichas/ficha-${n}.webp`),
};
export const retratoDe = (key: "r" | "b" | "n" | "k", i: number): string | undefined => {
  const l = RETRATOS[key];
  return l.length ? l[i % l.length] : undefined;
};

/** Retrato de la ficha; si no carga, se oculta y quedan el color, la insignia y la palabra. */
export function Retrato({ src }: { src: string }) {
  const [fallo, setFallo] = useState(false);
  if (fallo) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" draggable={false} className="ficha-img" onError={() => setFallo(true)} />;
}
