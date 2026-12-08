// Prueba real por HTTP contra un servidor en marcha: cuentas, límites, permisos y regla de anfitrión.
// Uso: BASE=http://localhost:3000 SUPERADMIN_EMAIL=root@casa.test node scripts/prueba-http.mjs
const BASE = process.env.BASE ?? "http://localhost:3000";
const ROOT = process.env.SUPERADMIN_EMAIL ?? "root@casa.test";
const log = [];
let fails = 0;
const jar = {};
async function call(who, method, path, body, token) {
  const headers = { "x-forwarded-for": `10.0.0.${Object.keys(jar).indexOf(who) + 1 || 99}`, "content-type": "application/json", ...(jar[who] ? { cookie: jar[who] } : {}), ...(token ? { "x-token": token } : {}) };
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = res.headers.get("set-cookie");
  if (sc) jar[who] = sc.split(";")[0];
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text.slice(0, 80); }
  const shown = JSON.stringify(json).replace(/"(screenToken|token)":"[^"]+"/g, '"$1":"…"');
  log.push(`${method} ${path} [${who}] → ${res.status} ${shown.slice(0, 220)}`);
  return { status: res.status, json };
}
function expect(name, cond) { log.push(`${cond ? "✓" : "✗ FALLO"} ${name}`); if (!cond) fails++; }
const av = { team: "red", g: "chico", skin: 1, hair: "corto", hc: 1, fh: "ninguno", gl: "ninguna", hat: "ninguno", acc: "ninguno", ex: "neutral" };

process.on("uncaughtException", (e) => { console.log(log.join("\n")); console.error(e); process.exit(1); });
const rnd = Math.random().toString(36).slice(2, 7);
const pw = "contraseña-larga";
let r = await call("anon", "POST", "/api/rooms", {});
expect("crear sala sin sesión → 401", r.status === 401);
r = await call("anon", "GET", "/api/admin/overview");
expect("/api/admin sin sesión → 404", r.status === 404);

r = await call("root", "POST", "/api/auth/register", { email: ROOT, name: "Maxter", password: pw });
if (r.status === 409) r = await call("root", "POST", "/api/auth/login", { email: ROOT, password: pw });
expect("superadmin entra", r.status === 200 && r.json.account?.role === "super");

const ana = `ana-${rnd}@casa.test`;
r = await call("ana", "POST", "/api/auth/register", { email: ana, name: "Ana", password: pw });
expect("Ana se registra como GM", r.status === 200 && r.json.account.role === "gm");
r = await call("ana", "POST", "/api/auth/register", { email: ana, name: "Ana", password: pw });
expect("correo repetido → 409", r.status === 409);
r = await call("x", "POST", "/api/auth/login", { email: ana, password: "mal-mal-mal" });
expect("clave mala → 401", r.status === 401);
r = await call("ana", "GET", "/api/admin/overview");
expect("GM en /api/admin → 404", r.status === 404);

r = await call("root", "PUT", "/api/admin/settings", { signupsOpen: true, creationEnabled: true, maxRoomsPerGm: 2, maxPlayers: 24, roomTtlHours: 24 });
expect("superadmin baja el límite a 2", r.status === 200 && r.json.maxRoomsPerGm === 2);
const codes = [];
for (let i = 0; i < 2; i++) { r = await call("ana", "POST", "/api/rooms", { config: { content: "mixed", size: "5x5", pack: "cotidiano", clueMode: "typed", turnSeconds: 60 } }); codes.push(r.json.code); expect(`Ana crea sala ${i + 1}`, r.status === 200 && !!r.json.code); }
r = await call("ana", "POST", "/api/rooms", {});
expect("tercera sala → 409 limite_salas", r.status === 409 && r.json.error === "limite_salas");

r = await call("ana", "POST", `/api/rooms/${codes[0]}/tele`);
expect("dueña obtiene token de tele", r.status === 200 && !!r.json.screenToken);
const tele = r.json.screenToken;
const bea = `bea-${rnd}@casa.test`;
await call("bea", "POST", "/api/auth/register", { email: bea, name: "Bea", password: pw });
r = await call("bea", "POST", `/api/rooms/${codes[0]}/tele`);
expect("otra GM no obtiene el token → 403", r.status === 403);
r = await call("bea", "DELETE", `/api/rooms/${codes[0]}`);
expect("otra GM no borra la sala → 403", r.status === 403);

const pepe = await call("pepe", "POST", `/api/rooms/${codes[0]}/join`, { name: "Pepe", team: "r", role: "jefe", avatar: av });
const dueña = await call("ana", "POST", `/api/rooms/${codes[0]}/join`, { name: "Ana", team: "b", role: "jefe", avatar: av });
expect("jugadores entran sin cuenta", pepe.status === 200 && dueña.status === 200);
r = await call("pepe", "POST", `/api/rooms/${codes[0]}/act`, { type: "start" }, pepe.json.token);
expect("el primero que entra NO es anfitrión → 403", r.status === 403);
r = await call("ana", "POST", `/api/rooms/${codes[0]}/act`, { type: "start" }, dueña.json.token);
expect("la dueña (anfitriona) empieza → 200", r.status === 200);
r = await call("x", "GET", `/api/rooms/${codes[0]}`, undefined, tele);
expect("la tele ve el tablero sin clave", r.status === 200 && r.json.game.cards.every((c) => !c.revealed ? c.key === undefined : true));

r = await call("root", "POST", "/api/admin/users", { type: "block", id: (await call("root", "GET", "/api/admin/users")).json.users.find((u) => u.email === bea).id });
expect("superadmin bloquea a Bea", r.status === 200);
r = await call("bea", "POST", "/api/rooms", {});
expect("Bea bloqueada no crea sala → 401", r.status === 401);
r = await call("root", "GET", "/api/admin/rooms");
expect("superadmin ve todas las salas", r.status === 200 && r.json.rooms.length >= 2);
const u = (await call("root", "GET", "/api/admin/users")).json.users.find((x) => x.email === ana);
r = await call("root", "POST", "/api/admin/users", { type: "delete", id: u.id, confirmEmail: "otro@x.com" });
expect("borrar sin escribir el correo correcto → 400", r.status === 400);
r = await call("root", "POST", "/api/admin/users", { type: "delete", id: u.id, confirmEmail: ana });
expect("borrar con el correo correcto → 200", r.status === 200);
r = await call("x", "GET", `/api/rooms/${codes[0]}`, undefined, tele);
expect("sus salas se borran con el usuario → 404", r.status === 404);

await call("root", "PUT", "/api/admin/settings", { signupsOpen: false, creationEnabled: true, maxRoomsPerGm: 5, maxPlayers: 24, roomTtlHours: 24 });
r = await call("nuevo", "POST", "/api/auth/register", { email: `n-${rnd}@casa.test`, name: "N", password: pw });
expect("registro cerrado sin invitación → 403", r.status === 403 && r.json.error === "registro_cerrado");
await call("root", "POST", "/api/admin/users", { type: "invite", email: `n-${rnd}@casa.test` });
r = await call("nuevo", "POST", "/api/auth/register", { email: `n-${rnd}@casa.test`, name: "N", password: pw });
expect("con invitación → 200", r.status === 200);
await call("root", "PUT", "/api/admin/settings", { signupsOpen: true, creationEnabled: true, maxRoomsPerGm: 5, maxPlayers: 24, roomTtlHours: 24 });

console.log(log.join("\n"));
console.log(fails ? `\n${fails} FALLOS` : "\nTodo correcto");
process.exit(fails ? 1 : 0);
