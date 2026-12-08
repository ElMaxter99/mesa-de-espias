import { AppError } from "@/lib/server/errors";
import { fail, limit, ok, tokenOf } from "@/lib/server/http";
import { read } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(req: Request, { params }: Ctx) {
  try {
    limit(req, "leer", 1500);
    const { code } = await params;
    if (!/^[A-Z0-9]{4}$/.test(code.toUpperCase())) throw new AppError("sala_no_existe");
    return ok(await read(getStore(), code.toUpperCase(), tokenOf(req)));
  } catch (e) {
    return fail(e);
  }
}
