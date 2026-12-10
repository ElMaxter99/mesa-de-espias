# Cambios

- Carta en la mano delante de un teclado azul: umbrales de color ajustables (`TUNE`) y script de ajuste; nueva foto de regresión.

- Guías de encuadre en directo en /foto-clave: Buscando → Ajustando (borde detectado dibujado sobre el vídeo) → Carta encuadrada (V-45 a V-48).

- Motor de lectura del tablero de imágenes por foto (cartas, rejilla y orientación por la marca crema; sin IA, en el móvil), validado con una foto real. Aún sin pantalla.

- Visor en directo en /foto-tablero (V-57 a V-59): dice si ve el tablero y cuántas cartas cuenta en cada momento.

- Partida de demo desde la foto del tablero (V-63 a V-66): importar la foto, elegir clave (foto o ejemplo) y jugar en local; las cámaras (/foto-tablero y /foto-clave) ocupan toda la pantalla (V-60 a V-62).

## Pendiente (hoja de ruta)
- **Música y efectos de sonido** (V0.5): motor y reglas de «qué suena» hechos (`src/lib/audio`); diseño V-34 a V-36 en el lienzo **pendiente de aprobación**; los controles en pantalla se programan cuando se apruebe.
- Más poses de los personajes (Carmín y Cobalto celebrando o decepcionados, Lupa con megáfono, etc.): una pose por personaje por ahora.
- Modo avanzado con fotos: la lectura de la carta clave ya tiene motor sin IA e interfaz `/foto-clave` (ver V0.5); falta probarla con la cámara real de un móvil, enlazarla desde el inicio y usar la clave en una sala. Leer el tablero de palabras sigue sin empezar.

## V0.5 · lectura de la carta clave desde una foto (borrador)
- **Arreglo tras la primera prueba con un iPhone**: al disparar con la cámara salía «No he encontrado la carta» (se paraba la cámara antes de copiar el fotograma) y un tapete celeste se confundía con la carta (azul más estricto y la carta se elige por tener rojo y azul). Regresiones con las fotos reales del iPhone. Ver `docs/pruebas/foto-carta.md`.
- **Motor** `src/lib/vision/keycard.ts`: lee la cuadrícula (5×5, **4×5 de la caja de imágenes** o 4×4; rojo, azul, civil, asesino) de una foto, aunque la carta vaya girada, valida los recuentos de cada tamaño y deduce quién empieza. Sin IA ni servicios externos; todo en el móvil. Probado con **2 fotos reales** de la caja de imágenes (exactas) y 180 sintéticas. Detalle y guion de prueba: `docs/pruebas/foto-carta.md`, `scripts/probar-foto.mjs`.
- **Interfaz `/foto-clave`** (diseño V-37 a V-39 aprobado): cámara con guía y aviso «Carta encuadrada», o elegir foto de la galería; pantalla para revisar (girar, dar la vuelta, tocar casillas, recuento); estados leyendo/error/permiso. La clave se guarda solo en el móvil; todavía no hay enlace desde el inicio ni sala que la use.


## V0.5 · personajes finales (borrador)
- La tele muestra a **Carmín** (rojo) y **Cobalto** (azul) junto al marcador, al **Comandante Lupa** en la barra de turno, a la **Vecina Arena** 4 s al revelar una carta civil y a **La Sombra** al destapar al asesino; en el fin de partida por agentes sale el personaje del equipo ganador. Si una imagen no carga, se oculta y queda el texto. Solo presentación (`src/components/personajes.tsx`): ninguna regla nueva.
- Las cartas reveladas son **fichas de agente**: retrato del equipo sobre su color, insignia (● rojo, ▲ azul, ◼ civil, ✕ asesino) y la palabra. El retrato sale de la posición de la carta (mismo en la tele y en todos los móviles). Hay 4 retratos rojos, 4 azules, 3 civiles y 3 de asesino (`src/components/personajes.tsx`, `RETRATOS`, `public/personajes/fichas/`); para sumar más basta añadir rutas a la lista. Si falta una imagen, queda el color, la insignia y la palabra. Diseño V-43/V-44.
- Ilustraciones aportadas por el propietario (`public/personajes/*.webp`, fondo transparente). Los avatares de jugador siguen siendo los vectoriales actuales.
- Diseño: `design/canvas/Personajes-V40…V42` (V-40 a V-42). Evidencias reales: `docs/evidencias/personajes/` (e2e de 82 pasos con comprobaciones nuevas de Arena, La Sombra y el personaje ganador).

## V0.5 · música y sonido (borrador)
- Sonido sintetizado con Web Audio (sin archivos ni licencias): efectos para entrar/salir, pista, carta propia/neutral/rival, asesino, cambio de turno, cuenta atrás, victoria y derrota; música en la tele (sala de espera, partida, últimos 10 s, fin). Tele con sonido y música activados (tras «Activar sonido»); móvil en silencio hasta activarlo. Silencio, música y volumen siempre a mano; se recuerdan por dispositivo. Docs: `docs/sonido.md`.
- Diseño: `design/canvas/` V-34 a V-36. Para V0.6: interruptor del GM para silenciar la tele (requiere migración).
- e2e: 82 pasos (3 nuevos). Vitest: 116 tests. No verificado: cómo suena de verdad (sin audio en el contenedor).

## V0.4 · jugadores y arranque de la partida (borrador)
- **Vincular la tele**: «Soy la tele» (`/tele`) muestra un QR y un código de 4 letras; el Game Master lo escanea con la cámara del móvil (o escribe el código en `/vincular`), elige su sala y la tele entra sola. Alternativa sin cuenta: escribir el código de la sala (solo da la vista pública). La vinculación es de un solo uso y caduca a los 10 minutos. Migraciones `20261209000000_pairings.sql` y `…000100_security_pairings.sql`.
- **Jugadores** (basado en Subasta Salvaje): «Mi perfil» (nombre, avatar y, en la sala de espera, equipo/cara y rol), «No soy yo · Salir», presencia «Conectado/Desconectado» (aviso cada 20 s, 40 s de margen), y para el anfitrión: retirar, restaurar, expulsar, cerrar altas y máximo de jugadores. No se repiten nombres.
- **Cooperativo con imágenes y mixto**: el asistente respeta el contenido elegido; con imágenes no hay pack de palabras. 25 cartas de imagen o 12 imágenes + 13 palabras.
- **Realtime**: con el canal vivo el sondeo baja a 6 s y se refresca al vencer el reloj; `npm run probar:realtime` lo prueba contra tu proyecto de Supabase.
- e2e: 79 pasos (17 nuevos: vincular la tele, perfil, salir, retirar, altas, cooperativo con imágenes, asesino en cooperativo y reloj vencido en el modo por equipos). Vitest: 106 tests.
- Diseño: `design/canvas/` V-24 a V-33. Desviaciones: el escaneo se hace con la cámara del móvil (no hay lector de QR dentro de la app) y la tele no recuerda su última sala.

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
