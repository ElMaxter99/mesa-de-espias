// Prueba REAL de Supabase Realtime (Broadcast) con TU proyecto. No usa mocks.
// Uso: las claves se leen de .env.local / .env (o de tu terminal); no las pegues en ningún chat:
//   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co \
//   NEXT_PUBLIC_SUPABASE_ANON_KEY=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/probar-realtime.mjs
// Comprueba lo mismo que hace la app: el servidor (service_role) envía el aviso `version` por el canal `room:<código>`
// y un cliente con la clave pública (anon) lo recibe. Sale con código 0 si llega a tiempo, 1 si no.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Lee .env.local y .env (en ese orden) sin pisar variables ya definidas en la terminal. Los valores nunca se imprimen.
for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || m[1] in process.env) continue;
    process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anon || !service) {
  const falta = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"].filter((k) => !process.env[k]);
  console.error(`Faltan: ${falta.join(", ")}. Ponlas en .env.local (en la raíz del proyecto) o en tu terminal.`);
  process.exit(2);
}
const opts = { auth: { persistSession: false } };
const code = "T" + Math.random().toString(36).slice(2, 5).toUpperCase();
const listener = createClient(url, anon, opts);
const sender = createClient(url, service, opts);
const t0 = Date.now();
const fail = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const timer = setTimeout(() => fail("No llegó el aviso en 8 s: Realtime no está activo o bloquea el canal."), 8000);

const got = new Promise((resolve) => {
  listener
    .channel(`room:${code}`)
    .on("broadcast", { event: "version" }, (m) => resolve(m.payload))
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        console.log(`· cliente suscrito a room:${code} (${Date.now() - t0} ms)`);
        const ch = sender.channel(`room:${code}`);
        await ch.send({ type: "broadcast", event: "version", payload: { version: 42 } });
        await sender.removeChannel(ch);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") fail(`Canal en estado ${status}.`);
    });
});
const payload = await got;
clearTimeout(timer);
if (payload?.version !== 42) fail(`Payload inesperado: ${JSON.stringify(payload)}`);
console.log(`✓ Realtime OK: el aviso {version: 42} llegó en ${Date.now() - t0} ms. Solo viaja la versión, nunca el estado.`);
process.exit(0);
