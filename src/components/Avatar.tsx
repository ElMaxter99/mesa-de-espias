import { avatar } from "@/lib/avatar/render";
import type { AvatarConfig } from "@/lib/avatar/config";

/** Dibuja el avatar por capas. El SVG sale de una configuración validada con Zod (lista cerrada), sin texto libre. */
export function Avatar({ config, view = "face", size = 64, label }: { config: AvatarConfig; view?: "full" | "face"; size?: number; label?: string }) {
  const svg = avatar(config, view) as string;
  return (
    <span
      role="img"
      aria-label={label ?? "Avatar"}
      style={{ display: "inline-block", width: size, height: size, lineHeight: 0 }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
