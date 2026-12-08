<p align="center"><a href="../README.md">Inicio</a> · <a href="recorrido.md">Recorrido</a> · <a href="como-se-juega.md">Cómo se juega</a> · <a href="diseno.md">Diseño</a> · <a href="arquitectura.md">Arquitectura</a> · <a href="pruebas/README.md">Pruebas</a> · <a href="contenido-y-creditos.md">Contenido y créditos</a></p>

# Diseño

**Diseño primero**: ningún cambio visible se programa sin un diseño aprobado en el lienzo único de claude.ai (tableros «V-NN …», con estados vacío, cargando y error). Después se copia a [`design/canvas/`](../design/canvas) y se anota en [`design/README.md`](../design/README.md) (tabla de versiones, quién aprobó, dónde se implementó y desviaciones).

## Identidad

Estilo **sobrio y cálido**, de noche de espías: fondo azul pizarra, papel crema para las cartas, rojo y azul de equipo como únicos acentos. Mucho aire, jerarquía clara y movimiento suave (150–300 ms con ease-out; se respeta `prefers-reduced-motion`).

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#101318` | fondo |
| `--surface` / `--line` | `#181c23` / `#2a303a` | tarjetas y bordes |
| `--ink` / `--muted` | `#f1ead8` / `#9aa1ad` | texto y texto secundario |
| `--red` / `--blue` | `#e5484d` / `#3a7bf0` | equipos |
| `--ok` | `#3fbf7f` | estados correctos y agentes a salvo |
| `--face-a` / `--face-b` | `#e0a93b` / `#4fb8c9` | caras de la clave en el modo cooperativo (ámbar y turquesa) |
| `--paper` / `--civil` / `--kill` | `#e9dcc0` / `#d8c9a3` / `#05060a` | cartas, neutras, asesino |

Tipografías: **Big Shoulders Display** (títulos, código, marcadores) y **Archivo** (texto). Radios de 12–20 px, sombras «3D» de 5 px en los botones principales. Los tokens viven en [`src/app/globals.css`](../src/app/globals.css).

## Principios

- **Nunca dejar al usuario sin feedback**: esqueletos al cargar, estados vacíos con una acción clara, avisos de error en español y confirmaciones al terminar.
- **Accesibilidad**: contraste alto, foco visible, uso completo con teclado, `aria-live` en turno y pista, etiquetas en controles.
- **La tele es para mirar de lejos** (textos grandes, sin clave) y **el móvil es el mando** (botones grandes, una acción por pantalla).
- Personajes y avatares propios (el Comandante Lupa es el rostro del inicio); nada de arte ni listas de juegos comerciales.

## Pantallas

El catálogo visual completo, con cada pantalla y su estado, está en el [Recorrido por la app](recorrido.md). Las desviaciones entre lienzo y código se registran en [`design/README.md`](../design/README.md#desviaciones-respecto-al-diseño-aprobado).

---
← [Cómo se juega](como-se-juega.md) · Siguiente: [Arquitectura →](arquitectura.md)
