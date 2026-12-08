# Mesa de espías

Acompañante **no oficial** de tele para juegos de mesa de espías por equipos (en la línea de los de «dos jefes y un asesino»). La tele muestra el tablero, el **jefe de espías** de cada equipo lleva la clave en su móvil y el resto adivina. Sin cartas, sin cuenta, sin instalar nada.

> Mesa de espías no tiene relación con Czech Games Edition ni con ningún juego comercial. No usa sus listas de palabras, cartas ni ilustraciones: las palabras son propias y las imágenes se generan aparte (ver «Pendiente»).

![Sala en la tele](docs/img/tele-sala.png)
![Partida en la tele](docs/img/tele-partida.png)
![Mando del jefe](docs/img/mando-jefe.png)

## Cómo se juega (modo digital)

1. En la tele, abre la web y pulsa **Crear sala**. Verás un código de 4 letras y un QR.
2. Cada jugador entra desde el móvil, elige nombre, **avatar** (barajado o personalizado), equipo y rol. El primero en entrar es el **anfitrión**.
3. Cada equipo necesita un **jefe de espías**. El anfitrión ajusta tablero (5×5, 4×5, 4×4), contenido, pack de palabras, cómo se da la pista y el reloj, y empieza.
4. El jefe del equipo en turno da la pista (escrita en su móvil con intentos automáticos, o dicha en voz alta) y toca las cartas que los agentes eligen. El anfitrión puede corregir con **Deshacer**.
5. Si se destapa al asesino, gana el otro equipo. Si un equipo encuentra a todos sus agentes, gana.

Reglas completas: [docs/REGLAS.md](docs/REGLAS.md).

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:3000, sala en memoria (sin Supabase)
npm run check        # tipos + tests
npm run build && npm run scan:secrets
```

Node ≥ 20. Stack: Next.js 16 (App Router), TypeScript estricto, Tailwind 4, Zod 4, Vitest, Supabase.

### Arquitectura

- `src/lib/rules/`: motor de reglas puro (`reduce(juego, acción)`), con tests. Los errores son `ERR:código`.
- `src/lib/server/`: servicio de salas (permisos, versión optimista, vistas filtradas), almacén en memoria y en Supabase, rutas `src/app/api/rooms/*`.
- `src/lib/client/`: llamadas a la API y sondeo de la sala (más Supabase Realtime opcional).
- `src/components/`, `src/app/{tele,mando}`: interfaz.
- **La clave nunca viaja a la tele ni a los agentes**: el servidor solo envía el color de las cartas sin revelar a los jefes (o con la partida terminada). El historial de deshacer no se envía.

### Variables de entorno

Copia `.env.example` a `.env.local`. Sin las de Supabase, la app usa un almacén en memoria (solo desarrollo; en producción se niega a arrancar salvo `ALLOW_MEMORY_STORE=true`).

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL pública, para el QR de la tele |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase (cliente: solo avisos Realtime) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor. Nunca en el cliente |
| `SUPABASE_DB_URL` | Solo para `npm run db:migrate` (tu máquina; no hace falta en Vercel) |
| `ANTHROPIC_API_KEY` | Solo fase 2 (modo avanzado con fotos) |

### Supabase

Las migraciones están en `supabase/migrations/` (tabla `rooms` con RLS que lo deniega todo; solo `service_role` accede; `rooms_cleanup()` borra salas con más de 24 h). Para aplicarlas todas, en orden y solo las que falten:

```bash
npm run db:status    # ver cuáles están pendientes, sin cambiar nada
npm run db:migrate   # aplicar las pendientes
```

Necesita `SUPABASE_DB_URL` en `.env.local` (cadena de conexión de Postgres; las claves de la API no permiten ejecutar SQL): en Supabase, botón **Connect** → **Session pooler** → URI, sustituyendo `[YOUR-PASSWORD]` por la contraseña de la base de datos (Project Settings → Database → Reset password si no la recuerdas). El registro de lo aplicado está en `public.schema_migrations` (con checksum); cada migración corre en una transacción y, si falla, se deshace y se detiene. Es seguro repetirlo. Probado contra un Postgres 16 local; no contra Supabase real todavía.

## Estado y honestidad

- ✅ Reglas, API y pantallas del modo digital, probadas con Vitest y una prueba manual en navegador (tele + dos móviles).
- ⚠️ **El almacén de Supabase no se ha probado contra un proyecto real** todavía; el almacén en memoria sí.
- ✅ **Batería de imágenes v1**: 150 ilustraciones de tinta en `public/cartas/` (640 px, WebP) con descripción y etiquetas en `src/data/imagenes.json`. El tablero evita repetir etiquetas. Al revelar una carta de imagen, la tele muestra su descripción sobre el color del equipo.
- ⚠️ La sincronización funciona por sondeo (1,5 s); el aviso por Realtime es opcional y sin probar.
- 🚧 Modo avanzado (fotografiar la carta clave y el tablero físico con Claude) y avatares 3D: futuros.
- El límite de peticiones es en memoria (mejor esfuerzo en serverless).

## Contenido y créditos

Palabras propias (packs Cotidiano, Aventura y Ciudad) generadas desde `scripts/build-palabras.mjs`. Ilustraciones de las cartas de imagen: batería propia v1 aportada por el propietario del proyecto (el origen y los derechos de uso los confirma él; ver `docs/LEGAL` cuando exista). Avatares vectoriales propios por capas. Migraciones: [`pg`](https://github.com/brianc/node-postgres) (MIT, solo desarrollo). Código QR: [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Tipografías: Big Shoulders Display y Archivo (Google Fonts, SIL OFL), cargadas desde los servidores de Google. La web guarda en el navegador solo el token de la sala (`localStorage`); no hay cookies ni analítica.
