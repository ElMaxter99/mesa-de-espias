<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Normas del proyecto (Mesa de espías)

Idioma: español. Lee `CLAUDE.md`, `README.md` y `docs/REGLAS.md`.

### Diseño primero
- Todo cambio visible se diseña antes en el lienzo único de claude.ai (tableros «V-NN …», interactivos, con tablero de tokens, estados vacío, cargando y error, datos realistas y accesibles). Un cambio nuevo va en una fila nueva con título.
- No se programa la interfaz hasta que Maxter aprueba expresamente el diseño. El trabajo invisible (lógica, API, BD, tests) puede avanzar mientras.
- Tras la aprobación, copia `canvas.json` y los `*.dc.html` a `design/canvas/`, añade la fila en `design/README.md` y una línea en `CHANGELOG.md`.
- La PR enlaza el tablero y lleva una sección «Diseño». Si el código se desvía, se corrige antes el lienzo y se avisa.

### Pruebas reales con evidencias
- Prueba de extremo a extremo de verdad, con evidencias (capturas, peticiones y respuestas, salidas) en la PR, sección «Pruebas reales».
- Los mocks se declaran y se justifican; nunca doble mock. Lista siempre lo que NO se probó.
- La PR es siempre borrador hasta que Maxter dé el visto bueno expreso; no se marca como lista ni se fusiona.
- Si el entorno no puede ejecutar la prueba real, dilo primero, ejecuta lo posible y deja un script para su máquina.

### Documentación viva
- La documentación se reparte en `README.md` (portada con índice) y `docs/` (`recorrido`, `como-se-juega`, `diseno`, `arquitectura`, `contenido-y-creditos`, `pruebas/`). El recorrido (`docs/recorrido.md`) es la guía visual de la app para quien revise el repo. Si cambias una pantalla, un flujo o una función, ejecuta `npm run docs:capturas`, revisa el diff de `docs/img/` y actualiza el texto del apartado (y la portada si cambia el estado). Pantalla nueva: paso en `scripts/e2e.mjs`, nombre en `DOCMAP` y enlace en `docs/recorrido.md` (`tests/readme.test.ts` vigila imágenes y enlaces).

### Servicios y secretos
- Solo servicios gratuitos. **Sin claves de IA de pago** (la fase 2 de fotos será gratuita). Ningún secreto en repo, logs ni chat.

### Mapa del sistema
Ver [docs/pruebas/README.md](docs/pruebas/README.md). Reglas puras en `src/lib/rules`; servicio, cuentas y almacén en `src/lib/server`; rutas en `src/app/api`; interfaz en `src/app` y `src/components`; migraciones en `supabase/migrations` (`npm run db:migrate`); diseño aprobado en `design/canvas`.
