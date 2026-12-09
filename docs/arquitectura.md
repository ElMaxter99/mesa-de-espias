<p align="center"><a href="../README.md">Inicio</a> · <a href="recorrido.md">Recorrido</a> · <a href="como-se-juega.md">Cómo se juega</a> · <a href="diseno.md">Diseño</a> · <a href="arquitectura.md">Arquitectura</a> · <a href="pruebas/README.md">Pruebas</a> · <a href="contenido-y-creditos.md">Contenido y créditos</a></p>

# Arquitectura y desarrollo

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:3000, sala en memoria (sin Supabase)
npm run check        # tipos + tests
npm run e2e          # pruebas e2e con Playwright (tele + móviles); ver pruebas/README.md
npm run build && npm run scan:secrets
```

Node ≥ 20. Stack: Next.js 16 (App Router), TypeScript estricto, Tailwind 4, Zod 4, Vitest, Supabase.

## Arquitectura

- `src/lib/rules/`: motor de reglas puro (`reduce(juego, acción)`), con tests. Los errores son `ERR:código`.
- `src/lib/server/`: servicio de salas (permisos, versión optimista, vistas filtradas), almacén en memoria y en Supabase, rutas `src/app/api/rooms/*`.
- `src/lib/client/`: llamadas a la API y sondeo de la sala (más Supabase Realtime opcional).
- `src/components/`, `src/app/{tele,mando,panel,admin,acceso,registro}`: interfaz.
- **Modo cooperativo**: motor puro `src/lib/rules/coop.ts` (dos claves, turnos, muerte súbita). La sala guarda `coop` dentro de su JSON (no hace falta migración); cara A = equipo interno «r» y cara B = «b». El servicio autoriza por cara: da la pista el jefe de la cara en turno, adivina el de la otra; en muerte súbita, cualquier jefe. `GET /api/rooms/[code]/info` expone solo el modo de la sala para la pantalla de entrada.
- **Jugadores y presencia**: cada `Player` guarda `lastSeen` y `retired`; la sala, `closed` y `maxPlayers`. Acciones comunes a los dos modos (`profile`, `selfRole`, `leave`, `ping`, `retire`, `restore`, `kick`, `joinPolicy`) en `actPlayers` (`service.ts`). `ping` escribe en la sala (sube la versión), por eso el móvil avisa cada 20 s y solo con la pestaña visible. Un retirado no cuenta para el máximo ni para los jefes. Quien sale deja de tener token: la ruta devuelve `{ ok: true }` en lugar de su vista.
- **Vincular la tele**: tabla `pairings` (código de 4 letras, secreto que solo conoce la tele, caducidad de 10 min). `POST /api/pair` (tele) → `GET /api/pair/[code]` (sondeo con el secreto en `x-token`; entrega el token de pantalla una sola vez y borra) → `POST /api/pair/[code]` (Game Master con sesión; solo puede ligar sus salas). `POST /api/rooms/[code]/screen` da el token de la vista pública a quien conoce el código de sala (no abre nada nuevo: ya podría unirse como jugador). La tele nunca recibe claves.
- **La clave nunca viaja a la tele ni a los agentes**: el servidor solo envía el color de las cartas sin revelar a los jefes (o con la partida terminada). En cooperativo, cada jefe recibe únicamente su cara; las dos solo al terminar. El historial de deshacer no se envía.

## Cuentas, Game Masters y superadmin

- Solo una cuenta registrada puede **crear salas** (evita abusos de la base de datos). Los jugadores no necesitan cuenta. Cuentas propias (no Supabase Auth): contraseña con scrypt y cookie de sesión firmada (`mde_session`, HttpOnly, 30 días).
- El correo de `SUPERADMIN_EMAIL` crea el **superadmin** al registrarse (aunque el registro esté cerrado). Ve `/admin` (resumen, usuarios, salas, ajustes); para los demás, `/admin` responde 404.
- Ajustes editables en caliente (con sus valores por defecto): **5 salas activas por Game Master**, registro abierto (apagable → solo con invitación), máx. 24 jugadores por sala, salas caducan a las 24 h sin actividad, interruptor de emergencia para crear salas. Borrar un usuario borra también sus salas (se confirma escribiendo su correo). Sin MFA en esta versión.
- No hay correo de recuperación (no hay servicio de correo gratuito configurado): el superadmin gestiona las altas y, si alguien olvida la contraseña, crea otra cuenta o la elimina.
- El panel de superadmin **no mide** el uso de Supabase (base de datos, tráfico, Realtime): lo dice así en pantalla y hay que consultarlo en Supabase.

## Variables de entorno

Copia `.env.example` a `.env.local`. Sin las de Supabase, la app usa un almacén en memoria (solo desarrollo; en producción se niega a arrancar salvo `ALLOW_MEMORY_STORE=true`).

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL pública, para el QR de la tele |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase (cliente: solo avisos Realtime) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor. Nunca en el cliente |
| `SESSION_SECRET` | Obligatoria en producción: firma la cookie de sesión (≥ 32 caracteres aleatorios) |
| `SUPERADMIN_EMAIL` | Correo que, al registrarse, obtiene el rol de superadmin |
| `SUPABASE_DB_URL` | Solo para `npm run db:migrate` (tu máquina; no hace falta en Vercel) |

## Supabase

Las migraciones están en `supabase/migrations/` (tablas `rooms`, `accounts`, `invites` y `app_settings` con RLS que lo deniega todo; solo `service_role` accede; `rooms_cleanup()` borra salas con más de 24 h). Para aplicarlas todas, en orden y solo las que falten:

```bash
npm run db:status    # ver cuáles están pendientes, sin cambiar nada
npm run db:migrate   # aplicar las pendientes
```

Necesita `SUPABASE_DB_URL` en `.env.local` (cadena de conexión de Postgres; las claves de la API no permiten ejecutar SQL): en Supabase, botón **Connect** → **Session pooler** → URI, sustituyendo `[YOUR-PASSWORD]` por la contraseña de la base de datos (Project Settings → Database → Reset password si no la recuerdas). El registro de lo aplicado está en `public.schema_migrations` (con checksum); cada migración corre en una transacción y, si falla, se deshace y se detiene. Es seguro repetirlo y `db:status` no cambia nada (ni crea la tabla de registro). Probado contra un Postgres 16 local ([evidencia](evidencias/db-migrate.txt)); no contra Supabase real todavía.

## Mantener la documentación

Las capturas de [Recorrido por la app](recorrido.md) **no se hacen a mano**:

```bash
npm run docs:capturas   # lanza el e2e completo y regenera docs/img/*.png (y las evidencias en docs/evidencias/e2e)
```

- Cambias una pantalla o un flujo → ejecuta `npm run docs:capturas`, revisa el diff de `docs/img/` y **actualiza el texto** del apartado afectado. Si el e2e falla, la app o el guion están desfasados.
- Pantalla nueva → añade el paso al e2e (`scripts/e2e.mjs`), dale un nombre estable en `DOCMAP` y enlázala en el recorrido. Un test (`tests/readme.test.ts`) falla si una guía enlaza una imagen que no existe o si hay una imagen en `docs/img/` que ninguna guía usa.
- Antes: diseño aprobado en el lienzo y copia en `design/canvas/` (ver [design/README.md](../design/README.md)).

---
← [Diseño](diseno.md) · Siguiente: [Contenido y créditos →](contenido-y-creditos.md)
