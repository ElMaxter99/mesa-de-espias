import { SettingsSchema, saveSettings } from "@/lib/server/accounts";
import { requireSuper } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

export async function GET(req: Request) {
  try {
    limit(req, "admin", 120);
    const store = getStore();
    await requireSuper(store, req);
    return ok(await store.getSettings());
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "admin-w", 60);
    const store = getStore();
    await requireSuper(store, req);
    const p = SettingsSchema.safeParse(await jsonBody(req));
    if (!p.success) throw new AppError("datos_invalidos");
    return ok(await saveSettings(store, p.data));
  } catch (e) {
    return fail(e);
  }
}
