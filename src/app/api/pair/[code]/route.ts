import { AppError } from "@/lib/server/errors";
import { requireAccount } from "@/lib/server/auth";
import { assertSameOrigin, fail, jsonBody, limit, ok, tokenOf } from "@/lib/server/http";
import { linkPairing, pollPairing } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";
import { z } from "zod";

type Ctx = { params: Promise<{ code: string }> };
const clean = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** La tele pregunta (con su secreto en x-token) si el Game Master ya la ha vinculado. */
export async function GET(req: Request, { params }: Ctx) {
  try {
    limit(req, "vinculo-sondeo", 120);
    const { code } = await params;
    return ok(await pollPairing(getStore(), clean(code), tokenOf(req) ?? ""));
  } catch (e) {
    return fail(e);
  }
}

/** El Game Master (con sesión) liga esa tele a una de sus salas. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    limit(req, "vinculo-ligar", 30);
    const store = getStore();
    const acc = await requireAccount(store, req);
    const { code } = await params;
    const body = z.object({ room: z.string().length(4) }).safeParse(await jsonBody(req));
    if (!body.success) throw new AppError("datos_invalidos");
    await linkPairing(store, clean(code), body.data.room.toUpperCase(), acc);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
