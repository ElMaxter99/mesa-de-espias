import { z } from "zod";
import { InviteSchema, adminDeleteUser, adminSetStatus, adminUsers } from "@/lib/server/accounts";
import { requireSuper } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

const Action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("block"), id: z.string().max(64) }),
  z.object({ type: z.literal("unblock"), id: z.string().max(64) }),
  z.object({ type: z.literal("delete"), id: z.string().max(64), confirmEmail: z.string().max(120) }),
  z.object({ type: z.literal("invite"), email: InviteSchema.shape.email }),
  z.object({ type: z.literal("uninvite"), email: InviteSchema.shape.email }),
]);

export async function GET(req: Request) {
  try {
    limit(req, "admin", 120);
    const store = getStore();
    await requireSuper(store, req);
    return ok(await adminUsers(store));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "admin-w", 60);
    const store = getStore();
    const actor = await requireSuper(store, req);
    const p = Action.safeParse(await jsonBody(req));
    if (!p.success) throw new AppError("datos_invalidos");
    const a = p.data;
    if (a.type === "block") await adminSetStatus(store, actor, a.id, "blocked");
    else if (a.type === "unblock") await adminSetStatus(store, actor, a.id, "active");
    else if (a.type === "invite") await store.addInvite(a.email);
    else if (a.type === "uninvite") await store.removeInvite(a.email);
    else {
      const target = await store.getAccount(a.id);
      if (!target) throw new AppError("no_encontrado");
      if (target.email !== a.confirmEmail.trim().toLowerCase()) throw new AppError("datos_invalidos");
      await adminDeleteUser(store, actor, a.id);
    }
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
