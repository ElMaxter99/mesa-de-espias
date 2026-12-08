# Cambios

## Pruebas e2e
- Documentación en secciones: portada (`README.md`) y `docs/{recorrido,como-se-juega,diseno,arquitectura,contenido-y-creditos}.md` con navegación; capturas regenerables con `npm run docs:capturas` y vigiladas por `tests/readme.test.ts`.
- `npm run e2e`: recorrido completo con Playwright (tele + móviles + panel + admin), 49 pasos, con capturas, vídeo y resumen en `docs/evidencias/e2e/`.

## V0.2 (borrador)
- Inicio visual con el Comandante Lupa; acceso y registro de Game Masters; panel «Mis salas»; asistente de creación en 3 pasos; panel de superadmin (resumen, usuarios, salas, ajustes). Diseño: `design/canvas/` (V-01…V-12).
- Solo una cuenta puede crear salas (5 activas por GM por defecto, configurable). El anfitrión es el dueño de la sala. Sin cuenta se puede jugar.
- Migraciones `…000200_accounts.sql` y `…000300_security_accounts.sql`.
- Incluye: reloj absoluto y deshacer (antes PR 2), 150 cartas de imagen (antes PR 4) y `npm run db:migrate`.
- `db:status` ya no modifica la base de datos; «Pasar turno» tras vencer el reloj no salta el turno del rival.
