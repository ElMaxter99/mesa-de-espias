import { z } from "zod";
import { O } from "./render";

export const AvatarSchema = z.object({
  team: z.enum(O.team as ["red", "blue", "civil", "kill"]),
  g: z.enum(O.g as ["chico", "chica"]),
  skin: z.number().int().min(0).max(5),
  hair: z.enum(O.hair as string[] as [string, ...string[]]),
  hc: z.number().int().min(0).max(5),
  fh: z.enum(O.fh as string[] as [string, ...string[]]),
  gl: z.enum(O.gl as string[] as [string, ...string[]]),
  hat: z.enum(O.hat as string[] as [string, ...string[]]),
  acc: z.enum(O.acc as string[] as [string, ...string[]]),
  ex: z.enum(O.ex as string[] as [string, ...string[]]),
});

export type AvatarConfig = z.infer<typeof AvatarSchema>;

const pick = <T,>(a: readonly T[], r: () => number): T => a[Math.floor(r() * a.length)];

/** Avatar aleatorio del equipo; las chicas no llevan vello facial. */
export function randomAvatar(team: "red" | "blue", rand: () => number = Math.random): AvatarConfig {
  const g = pick(O.g as string[], rand) as "chico" | "chica";
  return {
    team,
    g,
    skin: pick(O.skin as number[], rand),
    hair: pick(O.hair as string[], rand),
    hc: pick(O.hc as number[], rand),
    fh: g === "chica" ? "ninguno" : pick(O.fh as string[], rand),
    gl: pick(O.gl as string[], rand),
    hat: pick(O.hat as string[], rand),
    acc: pick(O.acc as string[], rand),
    ex: "neutral",
  };
}
