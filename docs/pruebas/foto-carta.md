# Leer la carta clave desde una foto (fase 2, sin IA)

Código: `src/lib/vision/keycard.ts` (puro, sobre RGBA; sirve en navegador con `canvas` y en Node). **Sin IA, sin servicios externos y sin enviar la foto a ningún sitio.**

## Cómo funciona
1. Reduce la foto (≤ 360 px) y clasifica cada píxel por color (rojo, azul, beige/civil, negro) en HSV.
2. Halla la carta con los píxeles rojos y azules (el negro no cuenta: una mesa oscura lo confundiría) y ajusta un rectángulo orientado de área mínima, así que la carta puede ir **girada** y algo inclinada.
3. Ajusta los cuatro márgenes de la cuadrícula 5×5 maximizando la pureza de color de cada casilla y la validez del recuento.
4. Valida con los recuentos oficiales: 9 + 8 agentes, 7 civiles, 1 asesino. El equipo con 9 es el que empieza (no hace falta leer el borde de color). Si no cuadra, devuelve `ok: false`, las casillas dudosas y avisos para corregir a mano.
5. La orientación («cuál es arriba») no se deduce: la persona gira la cuadrícula con `rotateGrid` en la pantalla de confirmación.

## Lo que se sabe de la carta física
Consultado online: la carta clave es una cuadrícula 5×5 en rojo, azul, beige (civil) y negro (asesino); el color del borde indica quién empieza y ese equipo tiene 9 agentes frente a 8 ([Asmodee](https://www.asmodee.co.uk/blogs/news/codenames-rules), [Wikipedia](https://en.wikipedia.org/wiki/Codenames_(board_game))). **No se encontraron medidas oficiales ni tonos exactos**, por eso el motor no depende de ellas. No se copia arte de ningún juego.

## Qué está probado y qué no
| Qué | Cómo | Resultado |
|---|---|---|
| Motor | `tests/keycard.test.ts`: 120 fotos **sintéticas** (giro 0–360°, inclinación, luz desigual, sombra, ruido, fondos oscuro/madera/blanco, con y sin borde) | 120/120 |
| Sin carta | foto sin carta → `ok: false` con aviso | pasa |
| Script real | `scripts/probar-foto.mjs` con Chromium sobre 3 PNG sintéticos ([resultados](../evidencias/foto-carta/resultados.json)) | las 3 leídas igual que la verdad (salvo giro) |
| **Fotos reales de una carta física** | **no probado**: este entorno no tiene la carta ni cámara | pendiente |
| Cámara real de un móvil (permiso, enfoque, autodetección «Carta encuadrada» sobre una carta real) | no probado: solo cámara simulada de Chromium | pendiente |
| Tablero de palabras/imágenes | no implementado (leer palabras exigiría OCR; se valorará aparte) | pendiente |
| Interfaz `/foto-clave` (V-37, V-38, V-39, diseño aprobado) | `scripts/prueba-foto-clave.mjs`: Chromium real contra `next start` (build de producción), subiendo PNG por el selector de archivos, con la cámara simulada de Chromium y sin cámara; 13/13 comprobaciones, sin errores de JS | [resumen](../evidencias/foto-carta/ui/resumen.md) y capturas |

## Guion para probar con tus fotos (en tu máquina)
```bash
npm ci
node --no-warnings scripts/probar-foto.mjs ~/fotos/carta1.jpg ~/fotos/carta2.jpg
```
Imprime la cuadrícula en emojis, confianza y tiempo, y guarda `docs/evidencias/foto-carta/resultados.json`. Haz fotos variadas (luz de día y de bombilla, con sombra, girada, mesa oscura y clara) y dime qué falla; con la foto y la clave real puedo ajustar los umbrales de color.
