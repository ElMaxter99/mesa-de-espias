<p align="center"><a href="../../README.md">Inicio</a> · <a href="../recorrido.md">Recorrido</a> · <a href="../como-se-juega.md">Cómo se juega</a> · <a href="../diseno.md">Diseño</a> · <a href="../arquitectura.md">Arquitectura</a> · <a href="README.md">Pruebas</a> · <a href="../contenido-y-creditos.md">Contenido y créditos</a></p>

# Pruebas reales

## Mapa del sistema

```
Navegador (tele / móvil / panel) ──fetch──▶ Next.js /api/*  ──▶ service.ts ──▶ reducer (reglas puras)
                                              │                    │
                                              ├─ auth.ts (scrypt + cookie firmada)   └▶ Store
                                              └─ accounts.ts (registro, admin)          ├─ memoria (dev y esta prueba)
                                                                                         └─ Supabase (service_role, RLS deny-all)
```

## Qué se probó de verdad y cómo

| Qué | Cómo | Evidencia |
|---|---|---|
| Reglas, cuentas, límites, regla de anfitrión | Vitest (51 tests) | `npm test` |
| Flujo completo en navegador | `npm run e2e` (62 pasos) | [e2e/resumen.md](../evidencias/e2e/resumen.md) |
| API completa con sesiones y permisos | `scripts/prueba-http.mjs` contra `next start` (build de producción, 26 comprobaciones) | [prueba-http.txt](../evidencias/prueba-http.txt) |
| Interfaz | `scripts/prueba-navegador.mjs` (Chromium real): registro, asistente, sala creada, tele, panel, admin | capturas `docs/evidencias/*.png` |
| Lectura de la carta clave (foto) | Vitest con fotos sintéticas + `scripts/probar-foto.mjs` | [foto-carta.md](foto-carta.md) (sin fotos reales aún) |
| Tablero físico | [tablero-fisico.md](tablero-fisico.md) | Flujo completo del modo físico, prueba real y límites |
| Migraciones | `npm run db:migrate` contra PostgreSQL 16.15 local, base vacía, repetido | [db-migrate.txt](../evidencias/db-migrate.txt) |

## E2E completo (`npm run e2e`)

`scripts/e2e.mjs` usa Playwright con varios contextos a la vez: una **tele** (1280×800) y varios **móviles** (390×844) además del navegador del Game Master y del superadmin. Arranca su propio servidor (`next start`, almacén en memoria) y deja capturas, un vídeo de la tele, `resumen.md` y `resultados.json` en `docs/evidencias/e2e/`. Última ejecución: **79/79 pasos** → [resumen.md](../evidencias/e2e/resumen.md) · [vídeo de la tele](../evidencias/e2e/partida-tele.webm).

| Área | Qué comprueba |
|---|---|
| Público | inicio con la Lupa, código de 4 letras, sala inexistente, tele sin vincular, `/panel` sin sesión, `/admin` 404, acceso erróneo, clave corta, inicio en móvil, sin errores de JS |
| Game Master | alta, panel vacío, asistente de 3 pasos, crear 3 salas (palabras · imágenes · mixto; 5×5 · 4×4 · 4×5; pista escrita y de viva voz; reloj 90 s · sin reloj · 60 s), «Mis salas» |
| Partida por equipos | tele + 4 móviles (2 jefes, 2 agentes); el GM es anfitrión; sin jefe azul no se empieza; segundo jefe rojo rechazado; la clave solo la ven los jefes (tele y agentes: 0 colores); reloj; pista en tablero rechazada; pista escrita; agentes sin cartas pulsables; revelar carta propia; neutra pasa turno; deshacer; pasar turno; asesino → fin; «Otra partida»; recargar conserva al jugador |
| Imágenes + viva voz | 16 cartas de imagen, texto de viva voz, victoria al encontrar a todos los agentes |
| Mixto + reloj | mezcla de palabras e imágenes y cuenta atrás de 60 s |
| Cooperativo | asistente con turnos/reloj/muerte súbita; tele + 3 móviles (2 jefes y 1 de apoyo); sin dos jefes no se empieza; la tele y su API no reciben claves; cada jefe ve 9 agentes y 3 asesinos y las dos caras difieren (15 agentes distintos); quien da la pista no puede tocar cartas; acertar no gasta turno; un neutral gasta uno y cambia los papeles; pista en el tablero rechazada; victoria al salvar los 15; muerte súbita sin pistas y derrota por un error (con las dos claves visibles al final) |
| Vincular la tele y jugadores | «Soy la tele» con QR y código; el GM abre el enlace del QR, elige su sala y la tele entra sola; vinculación de un solo uso y sin secreto no se recoge; sin sesión de GM → 401; tele por código de sala (y error de sala inexistente); presencia «Conectado»; cambiar nombre desde «Mi perfil» (la tele lo actualiza); nombre repetido rechazado; cambio de equipo/rol y jefe ocupado; «No soy yo · Salir» libera el hueco; retirar (el jugador ve el aviso) y restaurar; cerrar altas impide entrar |
| Cooperativo con imágenes | asistente sin pack de palabras y resumen «Imágenes»; 25 imágenes en la tele y en el móvil del jefe; la tele sigue sin recibir claves; asesino en juego normal → derrota |
| Reloj vencido | en una sala por equipos con reloj de 60 s el turno pasa solo al rival tras esperar 63 s |
| Superadmin | resumen (honesto sobre Supabase), usuarios, salas, ajustes, límite por GM y pantalla de límite, interruptor «Crear salas», registro cerrado + invitación, bloqueo/desbloqueo, purga, borrado con confirmación de correo en cascada, `/admin` 404 para un GM |

Contra tu propio servidor (p. ej. con Supabase): `E2E_BASE=http://localhost:3000 E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… npm run e2e` (primera vez: `npx playwright install chromium`). Crea cuentas `e2e-…@prueba.test` y las borra al final; sin credenciales de superadmin se omite esa sección y quedarían cuentas de prueba que borrar a mano.

`npm run docs:capturas` ejecuta este mismo e2e y además regenera las capturas de la documentación (`docs/img/`, usadas en el [recorrido](../recorrido.md)), así la documentación visual siempre sale de una app que funciona.

### E2E contra el almacén de Supabase (Postgres + PostgREST)

Para validar `supabase-store.ts` de verdad (cuentas, invitaciones, ajustes, salas, borrado en cascada) sin tocar ningún proyecto real, `scripts/supabase-local/levantar.sh` monta: Postgres 16 con los roles de Supabase (`anon`, `authenticated`, `service_role` con BYPASSRLS), las 6 migraciones con `npm run db:migrate`, **PostgREST 12.2.3** (la capa REST que usa `supabase-js`) y una puerta de enlace mínima que imita `/rest/v1`. Después: `source /tmp/supabase-local.env && npm run build && npm run e2e`.
Resultado: **79/79 pasos** (incluidos jugadores, vinculación y cooperativo con imágenes; la tabla `pairings` registra 2 inserciones, 1 actualización y 1 borrado) → [e2e-supabase/resumen.md](../evidencias/e2e-supabase/resumen.md) y [estado de la base](../evidencias/e2e-supabase/estado-base-de-datos.txt) (inserciones, actualizaciones y borrados reales en `rooms`, `accounts`, `invites`, `app_settings`).
Límites: no es un proyecto de Supabase real: **sin Realtime** (la imagen `supabase/realtime` no se pudo descargar en este entorno: límite de datos del registro) (los clientes usan el sondeo), sin Kong/GoTrue, y las claves son de prueba.

**Realtime, para que lo pruebes tú:** `npm run probar:realtime` (lee las tres variables de Supabase de `.env.local`/`.env` o de tu terminal) envía el aviso `{version}` como lo hace el servidor y comprueba que un cliente con la clave pública lo recibe (sale con 0 si llega en 8 s). Las claves van solo en tu terminal. **Resultado real (Maxter, 9 dic 2026, su proyecto de Supabase):** `✓ Realtime OK: el aviso {version: 42} llegó en 632 ms` (cliente suscrito en 454 ms). Esa salida avisó de que `send()` caerá a REST y quedará obsoleto; el servidor y el script usan ya `httpSend()`; repetida la prueba, llegó en 335 ms y sin aviso. **No probado**: una partida completa con Realtime activo en el navegador.

**Fuera de alcance / no cubierto por el e2e:** la presencia «Desconectado» (hay que esperar 40 s; se cubre con Vitest); el aviso de Realtime; el lector de QR de la cámara del móvil (el e2e abre el enlace que contiene el QR, no escanea la imagen); el asesino con las dos claves en muerte súbita ya estaba; el reloj vencido del cooperativo se cubre solo con Vitest. Las salas cooperativas se borran al final del e2e, por lo que `estado-base-de-datos.txt` muestra los recuentos de operaciones y no su contenido; la caducidad del reloj en vivo (se cubre con Vitest, esperar 60 s por turno haría el e2e lento); Realtime; varios navegadores distintos de Chromium; móviles físicos; y la ejecución contra un proyecto de Supabase real en la nube (Realtime incluido).

## Mocks y límites declarados

- **El e2e abre el enlace del QR** en lugar de escanear la imagen con una cámara (no hay cámara en el navegador de pruebas): no se comprueba que el QR se lea bien.
- **Almacén en memoria** en lugar de Supabase (`ALLOW_MEMORY_STORE=true`) en las pruebas HTTP y de navegador.
- En Postgres local se crearon a mano los roles `anon`, `authenticated` y `service_role` para imitar Supabase.
- **No probado**: un proyecto de Supabase real en la nube (el almacén sí se probó contra Postgres + PostgREST local); Realtime; Vercel; varias instancias (el límite de peticiones es por proceso); el envío de contraseñas olvidadas (no existe); móviles físicos.

## Cómo repetirlo en tu máquina

```bash
npm run build
ALLOW_MEMORY_STORE=true SUPERADMIN_EMAIL=root@casa.test SESSION_SECRET=prueba PORT=3111 npm run start &
BASE=http://localhost:3111 SUPERADMIN_EMAIL=root@casa.test node scripts/prueba-http.mjs
BASE=http://localhost:3111 node scripts/prueba-navegador.mjs   # necesita playwright instalado
```
Con Supabase real: pon `SUPABASE_DB_URL`, `npm run db:migrate`, y arranca con las variables de Supabase en lugar de `ALLOW_MEMORY_STORE`.
