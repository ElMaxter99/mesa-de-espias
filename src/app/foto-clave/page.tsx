import type { Metadata } from "next";
import { ClaveFoto } from "@/components/clave-foto";

export const metadata: Metadata = { title: "Leer la carta clave · Mesa de espías" };

/** Móvil: fotografía la carta clave física y la app lee la cuadrícula (sin IA, sin subir la foto). */
export default function FotoClave() {
  return <ClaveFoto />;
}
