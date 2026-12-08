#!/usr/bin/env bash
# Levanta un «Supabase de pruebas» local: Postgres 16 (ya instalado y en marcha) + PostgREST + una puerta de enlace
# que imita /rest/v1. NO incluye Realtime ni Auth (la app no usa Auth; Realtime es opcional y se sustituye por sondeo).
# Uso: scripts/supabase-local/levantar.sh   → escribe las variables en /tmp/supabase-local.env
set -euo pipefail
export PGPASSWORD="${PGPASSWORD:-postgres}"
PSQL=(psql -h localhost -U postgres -q)
DB=mde_real
SECRET="super-secreto-local-de-pruebas-0123456789abcdef"
D=/tmp/supabase-local; mkdir -p "$D"
if [ ! -x "$D/postgrest" ]; then
  curl -sL -o "$D/pg.tar.xz" https://github.com/PostgREST/postgrest/releases/download/v12.2.3/postgrest-v12.2.3-linux-static-x64.tar.xz
  tar xf "$D/pg.tar.xz" -C "$D"
fi
"${PSQL[@]}" -c "drop database if exists $DB" -c "create database $DB"
"${PSQL[@]}" -d $DB <<SQL
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create role authenticator login password 'auth-local' noinherit;
grant anon, authenticated, service_role to authenticator;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to service_role;
SQL
SUPABASE_DB_URL=postgres://postgres:postgres@localhost:5432/$DB npm run db:migrate
cat > "$D/pgrst.conf" <<CONF
db-uri = "postgres://authenticator:auth-local@localhost:5432/$DB"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-port = 3001
CONF
pkill -f "$D/postgrest" || true; pkill -f supabase-local/gateway.mjs || true
("$D/postgrest" "$D/pgrst.conf" >"$D/postgrest.log" 2>&1 &)
(node scripts/supabase-local/gateway.mjs >"$D/gateway.log" 2>&1 &)
KEY=$(SECRET="$SECRET" node -e '
const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
const p=b({alg:"HS256",typ:"JWT"})+"."+b({role:"service_role",iss:"supabase",exp:4102444800});
console.log(p+"."+c.createHmac("sha256",process.env.SECRET).update(p).digest("base64url"))')
printf 'export NEXT_PUBLIC_SUPABASE_URL=http://localhost:3002\nexport SUPABASE_SERVICE_ROLE_KEY=%s\n' "$KEY" > /tmp/supabase-local.env
sleep 2
echo "Listo. Usa: source /tmp/supabase-local.env && npm run build && npm run e2e"
