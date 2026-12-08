import { LoginSchema, login, publicAccount } from "@/lib/server/accounts";
import { makeSession, setCookie } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "login", 10);
    const p = LoginSchema.safeParse(await jsonBody(req));
    if (!p.success) throw new AppError("credenciales");
    const acc = await login(getStore(), p.data);
    return ok({ account: publicAccount(acc) }, { headers: { "Set-Cookie": setCookie(makeSession(acc.id)) } });
  } catch (e) {
    return fail(e);
  }
}
