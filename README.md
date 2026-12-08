# Mesa de espías

Acompañante **no oficial** de tele para juegos de mesa de espías por equipos (en la línea de los de «dos jefes y un asesino»). La tele muestra el tablero, el **jefe de espías** de cada equipo lleva la clave en su móvil y el resto adivina. Sin cartas y sin instalar nada: los jugadores entran sin cuenta; solo quien crea la sala (Game Master) tiene una.

> Mesa de espías no tiene relación con Czech Games Edition ni con ningún juego comercial. No usa sus listas de palabras, cartas ni ilustraciones: las palabras son propias y las imágenes se generan aparte (ver «Pendiente»).

<p align="center"><img src="docs/img/inicio.png" alt="Pantalla de inicio con el Comandante Lupa" width="760"></p>

## Recorrido por la app

> Las capturas de esta sección se generan solas con `npm run docs:capturas` (ver [Mantener este README](#mantener-este-readme)).

### 1. Quién hace qué

| Rol | Dónde | Qué hace | ¿Cuenta? |
|---|---|---|---|
| **Tele** | pantalla grande (`/tele/CÓDIGO`) | Muestra el código, el tablero, el turno, la pista y el reloj. **Nunca** ve la clave. | No |
| **Game Master** | `/panel` | Crea y gestiona salas (máx. 5 activas por defecto). Es el **anfitrión** de sus salas. | Sí |
| **Jefe de espías** | su móvil (`/mando/CÓDIGO`) | Ve la clave y da las pistas. Uno por equipo. | No |
| **Agente** | su móvil | Adivina con su equipo; ve el tablero pero no la clave. | No |
| **Superadmin** | `/admin` | Controla todas las salas, usuarios y ajustes. Se define con `SUPERADMIN_EMAIL`. Para los demás, `/admin` da 404. | Sí |

### 2. Entrar: jugador o Game Master

Quien juega solo escribe el código de 4 letras que ve en la tele. Para **crear** una sala hace falta una cuenta de Game Master.

<table><tr>
<td><img src="docs/img/inicio-movil.png" alt="Inicio en el móvil" width="230"></td>
<td><img src="docs/img/acceso-error.png" alt="Acceso con error" width="480"><br><sub>Acceso con aviso claro si los datos no valen.</sub></td>
<td><img src="docs/img/registro.png" alt="Registro" width="480"><br><sub>Registro: mínimo 8 caracteres, validado al escribir.</sub></td>
</tr></table>

Si el superadmin cierra el registro, solo se puede crear cuenta **con invitación** (mismo correo que la invitación):

<img src="docs/img/registro-cerrado.png" alt="Registro cerrado" width="460">

### 3. Game Master: panel y asistente de sala

El panel lista tus salas (con estado, jugadores y última actividad) y muestra un estado vacío cuando aún no hay ninguna. Crear una sala es un asistente de 3 pasos: **contenido** (palabras, imágenes o mixto), **ajustes** (tablero, pack, tipo de pista, reloj) y **resumen**.

<table><tr>
<td><img src="docs/img/panel-vacio.png" alt="Panel vacío" width="360"></td>
<td><img src="docs/img/asistente-1.png" alt="Asistente, paso 1" width="360"></td>
</tr><tr>
<td><img src="docs/img/asistente-2.png" alt="Asistente, paso 2" width="360"></td>
<td><img src="docs/img/asistente-3.png" alt="Asistente, paso 3" width="360"></td>
</tr></table>

Al crear la sala aparece el código en grande para abrir la tele o gestionarla desde el móvil. El panel muestra todas tus salas, y al llegar al límite de salas activas ofrece borrar una para crear otra.

<table><tr>
<td><img src="docs/img/sala-creada.png" alt="Sala creada" width="360"></td>
<td><img src="docs/img/panel-salas.png" alt="Mis salas" width="360"></td>
<td><img src="docs/img/gm-limite.png" alt="Límite de salas" width="360"></td>
</tr></table>

### 4. Sala de espera

La tele enseña el código, el QR y los equipos según entran los jugadores. En el móvil cada uno elige nombre, **avatar** (barajado o personalizado), equipo y rol. El anfitrión no puede empezar hasta que cada equipo tenga jefe y, desde su móvil, ajusta la partida y empieza. Un segundo jefe en el mismo equipo se rechaza con un aviso claro.

<table><tr>
<td><img src="docs/img/tele-lobby.png" alt="Tele: sala de espera" width="520"></td>
<td><img src="docs/img/movil-anfitrion.png" alt="Móvil del anfitrión" width="190"></td>
<td><img src="docs/img/movil-agente-espera.png" alt="Móvil de un agente esperando" width="190"></td>
<td><img src="docs/img/movil-error-jefe.png" alt="Aviso: el equipo ya tiene jefe" width="190"></td>
</tr></table>

### 5. La partida

La tele muestra el tablero, el marcador de agentes que faltan, el turno, la pista y el reloj. **El jefe ve la clave en su móvil (el borde de color de cada carta); la tele y los agentes no la reciben nunca.**

<table><tr>
<td><img src="docs/img/tele-partida.png" alt="Tele: tablero" width="520"></td>
<td><img src="docs/img/movil-jefe.png" alt="Móvil del jefe con la clave" width="190"></td>
<td><img src="docs/img/movil-agente.png" alt="Móvil del agente sin clave" width="190"></td>
</tr></table>

- **Pista escrita en el móvil**: el jefe teclea una palabra y un número (o «ilimitadas»); los intentos se cuentan solos. Una palabra del tablero no vale como pista.
- **Pista de viva voz**: el jefe la dice en voz alta y el móvil solo sirve para tocar cartas y pasar turno.
- Al revelar una carta propia baja el marcador; una neutra pasa el turno; el anfitrión puede **deshacer** y **pasar turno**. Si hay reloj y se agota, el turno pasa solo.

<table><tr>
<td><img src="docs/img/tele-pista.png" alt="Tele: pista dada" width="400"></td>
<td><img src="docs/img/tele-revelada.png" alt="Tele: carta revelada" width="400"></td>
<td><img src="docs/img/movil-error-pista.png" alt="Aviso: pista en el tablero" width="170"></td>
</tr></table>

### 6. Modos de contenido

<table><tr>
<td><img src="docs/img/modo-imagenes.png" alt="Modo imágenes 4×4" width="400"><br><sub><b>Imágenes</b>: 150 ilustraciones de tinta, tablero 4×4.</sub></td>
<td><img src="docs/img/modo-mixto.png" alt="Modo mixto con reloj" width="400"><br><sub><b>Mixto</b>: palabras e imágenes, tablero 4×5 y reloj de 60 s.</sub></td>
</tr></table>

Contenido por palabras: packs propios *Cotidiano*, *Aventura* y *Ciudad*. Tableros 5×5, 4×5 y 4×4.

### 7. Fin de partida

Gana el equipo que encuentra a todos sus agentes o aquel cuyo rival destapa al **asesino**. El anfitrión puede empezar **otra partida** con el mismo grupo.

<table><tr>
<td><img src="docs/img/tele-fin.png" alt="Tele: fin por asesino" width="400"></td>
<td><img src="docs/img/tele-fin-agentes.png" alt="Tele: fin por agentes" width="400"></td>
<td><img src="docs/img/movil-fin.png" alt="Móvil: fin de partida" width="170"></td>
</tr></table>

### 8. Superadmin

Ve el resumen de todo (sin inventar datos de uso de Supabase: dice «no disponible»), gestiona usuarios (invitar, bloquear, borrar con confirmación escribiendo el correo, lo que borra también sus salas) y salas de cualquiera, y edita al momento los ajustes: registro abierto o solo con invitación, salas por Game Master, jugadores por sala, caducidad y un interruptor de emergencia para crear salas.

<table><tr>
<td><img src="docs/img/admin-resumen.png" alt="Admin: resumen" width="400"></td>
<td><img src="docs/img/admin-usuarios.png" alt="Admin: usuarios" width="400"></td>
</tr><tr>
<td><img src="docs/img/admin-salas.png" alt="Admin: salas" width="400"></td>
<td><img src="docs/img/admin-ajustes.png" alt="Admin: ajustes" width="400"></td>
</tr></table>

### Y todo está probado

Cada pantalla de arriba sale de las pruebas e2e reales (`npm run e2e`: 49 pasos con una tele y varios móviles). Vídeo de una partida en la tele: [partida-tele.webm](docs/evidencias/e2e/partida-tele.webm). Detalle y evidencias en [docs/pruebas/README.md](docs/pruebas/README.md).

## Cómo se juega (resumen)

1. El **Game Master** entra en `/acceso`, crea una sala con el asistente y abre la tele.
2. Los jugadores entran con el código **sin cuenta**; cada equipo necesita un **jefe de espías**.
3. El jefe en turno da la pista, los agentes eligen cartas y el anfitrión corrige si hace falta.
4. Gana quien encuentra a todos sus agentes; si se destapa al asesino, gana el otro equipo.

Reglas completas: [docs/REGLAS.md](docs/REGLAS.md).

## Mantener este README

Las capturas de «Recorrido por la app» **no se hacen a mano**:

```bash
npm run docs:capturas   # lanza el e2e completo y regenera docs/img/*.png (y las evidencias en docs/evidencias/e2e)
```

- Cambias una pantalla o un flujo → ejecuta `npm run docs:capturas`, revisa el diff de `docs/img/` y **actualiza el texto** del apartado afectado. Si el e2e falla, la app o el guion están desfasados.
- Pantalla nueva → añade el paso al e2e (`scripts/e2e.mjs`), dale un nombre estable en `DOCMAP` y enlázala aquí. Un test (`tests/readme.test.ts`) falla si el README enlaza una imagen que no existe o si hay una imagen en `docs/img/` que ningún texto usa.
- Antes: diseño aprobado en el lienzo y copia en `design/canvas/` (ver [design/README.md](design/README.md)).

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:3000, sala en memoria (sin Supabase)
npm run check        # tipos + tests
npm run e2e          # pruebas e2e con Playwright (tele + móviles); ver docs/pruebas/README.md
npm run build && npm run scan:secrets
```

Node ≥ 20. Stack: Next.js 16 (App Router), TypeScript estricto, Tailwind 4, Zod 4, Vitest, Supabase.

### Arquitectura

- `src/lib/rules/`: motor de reglas puro (`reduce(juego, acción)`), con tests. Los errores son `ERR:código`.
- `src/lib/server/`: servicio de salas (permisos, versión optimista, vistas filtradas), almacén en memoria y en Supabase, rutas `src/app/api/rooms/*`.
- `src/lib/client/`: llamadas a la API y sondeo de la sala (más Supabase Realtime opcional).
- `src/components/`, `src/app/{tele,mando}`: interfaz.
- **La clave nunca viaja a la tele ni a los agentes**: el servidor solo envía el color de las cartas sin revelar a los jefes (o con la partida terminada). El historial de deshacer no se envía.

### Cuentas, Game Masters y superadmin

- Solo una cuenta registrada puede **crear salas** (evita abusos de la base de datos). Los jugadores no necesitan cuenta. Cuentas propias (no Supabase Auth): contraseña con scrypt y cookie de sesión firmada (`mde_session`, HttpOnly, 30 días).
- El correo de `SUPERADMIN_EMAIL` crea el **superadmin** al registrarse (aunque el registro esté cerrado). Ve `/admin` (resumen, usuarios, salas, ajustes); para los demás, `/admin` responde 404.
- Ajustes editables en caliente (con sus valores por defecto): **5 salas activas por Game Master**, registro abierto (apagable → solo con invitación), máx. 24 jugadores por sala, salas caducan a las 24 h sin actividad, interruptor de emergencia para crear salas. Borrar un usuario borra también sus salas (se confirma escribiendo su correo). Sin MFA en esta versión.
- No hay correo de recuperación (no hay servicio de correo gratuito configurado): el superadmin gestiona las altas y, si alguien olvida la contraseña, crea otra cuenta o la elimina.
- El panel de superadmin **no mide** el uso de Supabase (base de datos, tráfico, Realtime): lo dice así en pantalla y hay que consultarlo en Supabase.

### Variables de entorno

Copia `.env.example` a `.env.local`. Sin las de Supabase, la app usa un almacén en memoria (solo desarrollo; en producción se niega a arrancar salvo `ALLOW_MEMORY_STORE=true`).

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL pública, para el QR de la tele |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase (cliente: solo avisos Realtime) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor. Nunca en el cliente |
| `SESSION_SECRET` | Obligatoria en producción: firma la cookie de sesión (≥ 32 caracteres aleatorios) |
| `SUPERADMIN_EMAIL` | Correo que, al registrarse, obtiene el rol de superadmin |
| `SUPABASE_DB_URL` | Solo para `npm run db:migrate` (tu máquina; no hace falta en Vercel) |

### Supabase

Las migraciones están en `supabase/migrations/` (tablas `rooms`, `accounts`, `invites` y `app_settings` con RLS que lo deniega todo; solo `service_role` accede; `rooms_cleanup()` borra salas con más de 24 h). Para aplicarlas todas, en orden y solo las que falten:

```bash
npm run db:status    # ver cuáles están pendientes, sin cambiar nada
npm run db:migrate   # aplicar las pendientes
```

Necesita `SUPABASE_DB_URL` en `.env.local` (cadena de conexión de Postgres; las claves de la API no permiten ejecutar SQL): en Supabase, botón **Connect** → **Session pooler** → URI, sustituyendo `[YOUR-PASSWORD]` por la contraseña de la base de datos (Project Settings → Database → Reset password si no la recuerdas). El registro de lo aplicado está en `public.schema_migrations` (con checksum); cada migración corre en una transacción y, si falla, se deshace y se detiene. Es seguro repetirlo y `db:status` no cambia nada (ni crea la tabla de registro). Probado contra un Postgres 16 local ([evidencia](docs/evidencias/db-migrate.txt)); no contra Supabase real todavía.

## Estado y honestidad

- ✅ Reglas, API y pantallas del modo digital, probadas con Vitest y una prueba manual en navegador (tele + dos móviles).
- ✅ El almacén de Supabase (salas, cuentas, invitaciones y ajustes) pasa el e2e completo contra Postgres 16 + PostgREST local (la misma API REST que usa Supabase). ⚠️ Sin probar en un proyecto de Supabase real en la nube, ni Realtime.
- Pruebas reales: [docs/pruebas/README.md](docs/pruebas/README.md).
- ✅ **Batería de imágenes v1**: 150 ilustraciones de tinta en `public/cartas/` (640 px, WebP) con descripción y etiquetas en `src/data/imagenes.json`. El tablero evita repetir etiquetas. Al revelar una carta de imagen, la tele muestra su descripción sobre el color del equipo.
- ⚠️ La sincronización funciona por sondeo (1,5 s); el aviso por Realtime es opcional y sin probar.
- 🚧 Modo avanzado (fotografiar la carta clave y el tablero físico) y avatares 3D: futuros. **Regla: sin claves de IA de pago.** La fase 2 será gratuita (lectura de colores sin IA o IA gratuita) y se decidirá más adelante.
- El límite de peticiones es en memoria (mejor esfuerzo en serverless).

## Contenido y créditos

Palabras propias (packs Cotidiano, Aventura y Ciudad) generadas desde `scripts/build-palabras.mjs`. Ilustraciones de las cartas de imagen: batería propia v1 aportada por el propietario del proyecto (el origen y los derechos de uso los confirma él; ver `docs/LEGAL` cuando exista). Avatares vectoriales propios por capas. Migraciones: [`pg`](https://github.com/brianc/node-postgres) (MIT, solo desarrollo). Pruebas e2e: [`playwright`](https://playwright.dev) (Apache-2.0, solo desarrollo). Código QR: [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Tipografías: Big Shoulders Display y Archivo (Google Fonts, SIL OFL), cargadas desde los servidores de Google. La web guarda en el navegador el token de la sala (`localStorage`) y, solo para Game Masters, una cookie de sesión técnica (`mde_session`); no hay analítica ni cookies de terceros (las tipografías se cargan desde Google Fonts). El personaje Comandante Lupa lo aporta el propietario del proyecto.
