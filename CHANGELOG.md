# Cambios

## Pendiente (hoja de ruta)
- **Música y efectos de sonido**, como en Subasta Salvaje: para cuando acabe la lista de tareas actual. Irá con **diseño previo** en el lienzo y respetará una opción de **silenciar** en los ajustes. Sin empezar.
- Personajes finales (avatares): a la espera de los ejemplos de Maxter.
- Modo avanzado con fotos del tablero físico: fase 2, gratuita, a decidir.

## V0.3 · modo cooperativo (borrador)
- Nuevo modo **cooperativo**: dos jefes (cara A y cara B), dos claves sobre las mismas 25 cartas con 9 agentes y 3 asesinos cada una (15 agentes distintos), turnos configurables (7, 9 u 11), reloj opcional, **muerte súbita** y cambio de papeles al gastar turno. Diseño: `design/canvas/Coop-V13…V22` (V-13…V-22).
- Motor `src/lib/rules/coop.ts` con tests; el servicio filtra las claves (la tele nunca las recibe; cada jefe, solo la suya; al terminar, las dos). Sin migración: la sala guarda `coop` dentro de su JSON. Nueva ruta pública mínima `GET /api/rooms/[code]/info` (modo de la sala).
- e2e: 62 pasos (13 nuevos del cooperativo).

## Pruebas e2e
- Documentación en secciones: portada (`README.md`) y `docs/{recorrido,como-se-juega,diseno,arquitectura,contenido-y-creditos}.md` con navegación; capturas regenerables con `npm run docs:capturas` y vigiladas por `tests/readme.test.ts`.
- `npm run e2e`: recorrido completo con Playwright (tele + móviles + panel + admin), 49 pasos, con capturas, vídeo y resumen en `docs/evidencias/e2e/`.

## V0.2 (borrador)
- Inicio visual con el Comandante Lupa; acceso y registro de Game Masters; panel «Mis salas»; asistente de creación en 3 pasos; panel de superadmin (resumen, usuarios, salas, ajustes). Diseño: `design/canvas/` (V-01…V-12).
- Solo una cuenta puede crear salas (5 activas por GM por defecto, configurable). El anfitrión es el dueño de la sala. Sin cuenta se puede jugar.
- Migraciones `…000200_accounts.sql` y `…000300_security_accounts.sql`.
- Incluye: reloj absoluto y deshacer (antes PR 2), 150 cartas de imagen (antes PR 4) y `npm run db:migrate`.
- `db:status` ya no modifica la base de datos; «Pasar turno» tras vencer el reloj no salta el turno del rival.
