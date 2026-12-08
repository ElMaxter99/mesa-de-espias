// Aplica contra Supabase (Postgres) las migraciones pendientes de supabase/migrations, en orden.
// Idempotente: lleva el registro en public.schema_migrations y solo aplica lo que falta.
//   npm run db:migrate            aplica las pendientes
//   npm run db:migrate -- --status   solo muestra el estado, sin cambiar nada
// Necesita SUPABASE_DB_URL (cadena de conexión de Postgres; ver README). Las claves de la API no sirven para ejecutar SQL.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    try { process.loadEnvFile(f); } catch { /* sigue con el entorno */ }
  }
}

const statusOnly = process.argv.includes("--status");
const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error(`✗ Falta SUPABASE_DB_URL en .env.local.
  Supabase → botón «Connect» (arriba) → «Session pooler» (o Direct) → copia la URI y pon tu contraseña de base de datos.
  Ejemplo: SUPABASE_DB_URL=postgresql://postgres.<ref>:<contraseña>@aws-0-<región>.pooler.supabase.com:5432/postgres
  (la contraseña es la de la base de datos, no la service role; si no la recuerdas: Project Settings → Database → Reset password).`);
  process.exit(1);
}

const dir = "supabase/migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const sum = (t) => createHash("sha256").update(t).digest("hex");

const client = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
try {
  await client.connect();
} catch (e) {
  console.error(`✗ No se pudo conectar a la base de datos: ${e.message}`);
  process.exit(1);
}

let failed = false;
try {
  await client.query("select pg_advisory_lock(7265001)"); // evita dos ejecuciones a la vez
  // `--status` es de solo lectura: no crea ni modifica nada.
  if (!statusOnly) {
    await client.query(`create table if not exists public.schema_migrations (
      name text primary key, checksum text not null, applied_at timestamptz not null default now())`);
    await client.query("alter table public.schema_migrations enable row level security");
    await client.query("revoke all on public.schema_migrations from anon, authenticated");
  }
  const hasHistory = (await client.query("select to_regclass('public.schema_migrations') as t")).rows[0].t !== null;
  const done = new Map(hasHistory ? (await client.query("select name, checksum from public.schema_migrations")).rows.map((r) => [r.name, r.checksum]) : []);
  let applied = 0;
  for (const f of files) {
    const text = readFileSync(join(dir, f), "utf8");
    const cs = sum(text);
    if (done.has(f)) {
      if (done.get(f) !== cs) console.warn(`⚠ ${f} ya estaba aplicada pero el archivo ha cambiado. Las migraciones son inmutables: crea otra nueva.`);
      else console.log(`· ${f} (ya aplicada)`);
      continue;
    }
    if (statusOnly) { console.log(`○ ${f} (pendiente)`); continue; }
    try {
      await client.query("begin");
      await client.query(text);
      await client.query("insert into public.schema_migrations (name, checksum) values ($1, $2)", [f, cs]);
      await client.query("commit");
      applied++;
      console.log(`✓ ${f} aplicada`);
    } catch (e) {
      await client.query("rollback").catch(() => {});
      console.error(`✗ ${f} falló y se deshizo: ${e.message}`);
      failed = true;
      break; // no se sigue: las siguientes pueden depender de esta
    }
  }
  if (!failed) console.log(statusOnly ? "Estado mostrado; no se ha cambiado nada." : applied ? `Listo: ${applied} migración(es) aplicada(s).` : "Todo al día: no había migraciones pendientes.");
} finally {
  await client.query("select pg_advisory_unlock(7265001)").catch(() => {});
  await client.end();
}
process.exit(failed ? 1 : 0);
