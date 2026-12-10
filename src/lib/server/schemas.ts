import { z } from "zod";
import { AvatarSchema } from "@/lib/avatar/config";
import { PACKS } from "@/lib/rules/content";

export const ConfigSchema = z.object({
  content: z.enum(["words", "images", "mixed"]),
  size: z.enum(["5x5", "4x5", "4x4"]),
  pack: z.enum(PACKS.map((p) => p.id) as [string, ...string[]]),
  clueMode: z.enum(["typed", "voice"]),
  turnSeconds: z.union([z.literal(0), z.literal(60), z.literal(90), z.literal(120)]),
  physical: z.boolean().optional(),
});

export const CoopConfigSchema = z.object({
  turns: z.union([z.literal(7), z.literal(9), z.literal(11)]),
  turnSeconds: z.union([z.literal(0), z.literal(60), z.literal(90), z.literal(120)]),
  suddenDeath: z.boolean(),
  pack: z.enum(PACKS.map((p) => p.id) as [string, ...string[]]),
  content: z.enum(["words", "images", "mixed"]).default("words"),
});

export const JoinSchema = z.object({
  name: z.string().trim().min(1).max(20),
  team: z.enum(["r", "b"]),
  role: z.enum(["jefe", "jugador"]),
  avatar: AvatarSchema,
});

export const ActSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("config"), config: ConfigSchema }),
  z.object({ type: z.literal("coopConfig"), config: CoopConfigSchema }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("restart") }),
  z.object({ type: z.literal("startKey"), key: z.array(z.enum(["r", "b", "n", "k"])).min(16).max(25), start: z.enum(["r", "b"]) }),
  z.object({ type: z.literal("giveClue"), word: z.string().max(40), n: z.number().int().min(0).max(99) }),
  z.object({ type: z.literal("reveal"), index: z.number().int().min(0).max(24), face: z.enum(["A", "B"]).optional() }),
  z.object({ type: z.literal("pass") }),
  z.object({ type: z.literal("undo") }),
  z.object({
    type: z.literal("setRole"),
    playerId: z.string().max(64),
    team: z.enum(["r", "b"]),
    role: z.enum(["jefe", "jugador"]),
  }),
  z.object({ type: z.literal("avatar"), avatar: AvatarSchema }),
  z.object({ type: z.literal("profile"), name: z.string().trim().min(1).max(20), avatar: AvatarSchema }),
  z.object({ type: z.literal("selfRole"), team: z.enum(["r", "b"]), role: z.enum(["jefe", "jugador"]) }),
  z.object({ type: z.literal("leave") }),
  z.object({ type: z.literal("ping") }),
  z.object({ type: z.literal("retire"), playerId: z.string().max(64) }),
  z.object({ type: z.literal("restore"), playerId: z.string().max(64) }),
  z.object({ type: z.literal("kick"), playerId: z.string().max(64) }),
  z.object({ type: z.literal("joinPolicy"), closed: z.boolean(), maxPlayers: z.number().int().min(2).max(24) }),
]);

export type Act = z.infer<typeof ActSchema>;
export type JoinInput = z.infer<typeof JoinSchema>;
