import type { Metadata } from "next";
import { TableroFoto } from "@/components/tablero-foto";

export const metadata: Metadata = { title: "Probar el tablero de imágenes · Mesa de espías" };

export default function Page() {
  return <TableroFoto />;
}
