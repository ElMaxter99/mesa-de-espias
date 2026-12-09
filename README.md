# Mesa de espías

Acompañante **no oficial** de tele para juegos de mesa de espías por equipos (en la línea de los de «dos jefes y un asesino»). La tele muestra el tablero, el **jefe de espías** de cada equipo lleva la clave en su móvil y el resto adivina. Sin cartas y sin instalar nada: los jugadores entran sin cuenta; solo quien crea la sala (Game Master) tiene una.

> Mesa de espías no tiene relación con Czech Games Edition ni con ningún juego comercial. No usa sus listas de palabras, cartas ni ilustraciones: las palabras son propias y las imágenes son una batería propia (ver [Contenido y créditos](docs/contenido-y-creditos.md)).

<p align="center"><img src="docs/img/inicio.png" alt="Pantalla de inicio con el Comandante Lupa" width="760"></p>

## Qué hay aquí

| | |
|---|---|
| 🧭 **[Recorrido por la app](docs/recorrido.md)** | Cada pantalla con su captura: roles, entrada, panel, asistente, partida, modos, modo cooperativo, fin y superadmin. |
| 🎲 **[Cómo se juega](docs/como-se-juega.md)** | Las reglas en dos minutos y las reglas completas. |
| 🎨 **[Diseño](docs/diseno.md)** | Identidad, tokens, principios y lienzo aprobado. |
| 🏗️ **[Arquitectura](docs/arquitectura.md)** | Cómo está hecho, cuentas y permisos, variables, Supabase, migraciones y cómo desarrollar. |
| ✅ **[Pruebas](docs/pruebas/README.md)** | Tests, e2e con tele y móviles (79 pasos) y evidencias. |
| 📚 **[Contenido y créditos](docs/contenido-y-creditos.md)** | Palabras, ilustraciones, dependencias, privacidad. |

## Arranque rápido

```bash
npm install
npm run dev          # http://localhost:3000, sala en memoria (sin Supabase)
npm run check        # tipos + tests
npm run e2e          # pruebas e2e reales (tele + móviles)
```

Para crear salas hay que registrarse como Game Master en `/registro`; el correo de `SUPERADMIN_EMAIL` obtiene el rol de superadmin. Detalles en [Arquitectura](docs/arquitectura.md).

## Estado y honestidad

- ✅ Reglas, API, cuentas y pantallas del modo digital, probadas con Vitest (106 tests) y con un e2e real de 79 pasos (tele + móviles + panel + superadmin).
- ✅ El almacén de Supabase (salas, cuentas, invitaciones y ajustes) pasa el e2e completo contra Postgres 16 + PostgREST local (la misma API REST que usa Supabase). ✅ Realtime (Broadcast) probado por Maxter contra su proyecto de Supabase real con `npm run probar:realtime`: el aviso `{version}` llegó en 632 ms y, tras pasar a `httpSend()`, en 335 ms sin avisos (9 dic 2026). ⚠️ El almacén, las cuentas y las salas siguen sin probarse en un proyecto de Supabase en la nube.
- Pruebas reales y evidencias: [docs/pruebas/README.md](docs/pruebas/README.md).
- ✅ **Batería de imágenes v1**: 150 ilustraciones de tinta en `public/cartas/` (640 px, WebP) con descripción y etiquetas en `src/data/imagenes.json`. El tablero evita repetir etiquetas. Al revelar una carta de imagen, la tele muestra su descripción sobre el color del equipo.
- La sincronización funciona por sondeo (1,5 s); con Realtime activo el sondeo baja a 6 s y el aviso llega por Broadcast (probado con un proyecto real solo el envío y la recepción del aviso, no una partida completa).
- 🚧 Modo avanzado (fotografiar la carta clave y el tablero físico) y avatares 3D: futuros. **Regla: sin claves de IA de pago.** La fase 2 será gratuita (lectura de colores sin IA o IA gratuita) y se decidirá más adelante.
- El límite de peticiones es en memoria (mejor esfuerzo en serverless).
