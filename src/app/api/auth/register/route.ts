import { RegisterSchema, publicAccount, register } from "@/lib/server/accounts";
import { makeSession, setCookie } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "registro", 5);
    const p = RegisterSchema.safeParse(await jsonBody(req));
    if (!p.success) throw new AppError(p.error.issues[0]?.path[0] === "password" ? "password_corta" : "datos_invalidos");
    const acc = await register(getStore(), p.data);
    return ok({ account: publicAccount(acc) }, { headers: { "Set-Cookie": setCookie(makeSession(acc.id)) } });
  } catch (e) {
    return fail(e);
  }
}
