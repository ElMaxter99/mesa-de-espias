import { accountOf } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { JoinSchema } from "@/lib/server/schemas";
import { join } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    limit(req, "unirse", 30);
    const { code } = await params;
    const parsed = JoinSchema.safeParse(await jsonBody(req));
    if (!parsed.success) throw new AppError(parsed.error.issues[0]?.path[0] === "name" ? "nombre_invalido" : "datos_invalidos");
    const store = getStore();
    const acc = await accountOf(store, req);
    const settings = await store.getSettings();
    return ok(await join(store, code.toUpperCase(), parsed.data, Date.now(), { accountId: acc?.id, maxPlayers: settings.maxPlayers }));
  } catch (e) {
    return fail(e);
  }
}
