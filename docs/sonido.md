# Sonido y música (V0.5, en curso)

Basado en el sistema de Subasta Salvaje (`docs/SONIDO.md` de ese repo): **todo se sintetiza en el navegador con Web Audio**, sin archivos de audio, sin licencias y sin dependencias. Las melodías y efectos son propios.

## Piezas
- `src/lib/audio/events.ts`: lógica **pura** de «qué suena»: compara la vista anterior de la sala con la nueva y devuelve efectos (`soundsFor`) y la escena de música (`sceneFor`). Nada suena en la primera vista. Con tests en `tests/audio.test.ts`.
- `src/lib/audio/engine.ts`: motor Web Audio (efectos, secuenciador de música en 4 escenas, volumen, silencio, música aparte, preferencias en `localStorage` por dispositivo `me_audio_tv|mando`, desbloqueo en el primer toque/tecla).
- Pendiente de aprobar el diseño (lienzo V-34 a V-36): controles en pantalla («Sonido», «Música», volumen, «Activar sonido») y su conexión con la tele y el mando.

## Reglas de diseño
- **Tele**: sonido y música activados por defecto (tras el primer toque). **Móvil**: en silencio hasta que la persona lo activa; sin música.
- El sonido nunca aporta información exclusiva: todo sigue escrito en pantalla.
- Preferencia guardada solo en este dispositivo (`localStorage`, clave técnica de una preferencia que la persona ajusta; hay que añadirla a la política de cookies/privacidad cuando se conecte).

## No verificado
El contenedor no tiene salida de audio: los tests comprueban la lógica, no cómo suena. Afinar melodías y volúmenes (`SCENES` y ganancias de `play()` en `engine.ts`) escuchando la app.
