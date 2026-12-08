import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok, tokenOf } from "@/lib/server/http";
import { ActSchema } from "@/lib/server/schemas";
import { act, viewFor } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    limit(req, "actuar", 120);
    const { code } = await params;
    const parsed = ActSchema.safeParse(await jsonBody(req));
    if (!parsed.success) throw new AppError("datos_invalidos");
    const tk = tokenOf(req);
    const { room } = await act(getStore(), code.toUpperCase(), tk, parsed.data);
    return ok(viewFor(room, tk));
  } catch (e) {
    return fail(e);
  }
}
