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
