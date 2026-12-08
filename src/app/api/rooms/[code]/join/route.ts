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
    return ok(await join(getStore(), code.toUpperCase(), parsed.data));
  } catch (e) {
    return fail(e);
  }
}
