# Leer la carta clave desde una foto (fase 2, sin IA)

Código: `src/lib/vision/keycard.ts` (puro, sobre RGBA; sirve en navegador con `canvas` y en Node). **Sin IA, sin servicios externos y sin enviar la foto a ningún sitio.**

## Cómo funciona
1. Reduce la foto (≤ 360 px) y clasifica cada píxel por color en HSV. Umbrales medidos en una **foto real de la caja de imágenes**: rojo ≈ 355° (s .43), azul ≈ 225° (s .55), civil amarillo pálido ≈ 70–90° (s .13–.19), negro/marco v < .33.
2. Halla la carta con los píxeles rojos y azules (el negro no cuenta: una mesa oscura lo confundiría) y ajusta un rectángulo orientado de área mínima, así que la carta puede ir **girada** y algo inclinada.
3. Prueba los tamaños **5×5, 4×5 y 4×4** (y su traspuesta), ajusta los cuatro márgenes de la cuadrícula maximizando la pureza de color de cada casilla (los símbolos claros se ignoran) y la validez del recuento, y penaliza casillas muy alargadas.
4. Valida con los recuentos de `presets.ts`: 5×5 → 9+8 agentes, 7 civiles, 1 asesino; **4×5 (caja de imágenes) → 8+7, 4 civiles, 1 asesino**; 4×4 → 6+5, 5 civiles, 0 asesinos. El equipo con un agente más es el que empieza (coincide con el color de las luces laterales de la carta; no hace falta leerlas). Si no cuadra: `ok: false`, casillas dudosas y avisos.
5. La orientación («cuál es arriba») no se deduce: la persona gira la cuadrícula en la pantalla de confirmación. En las cartas de imagen la esquina crema marca el lado de arriba. Los tableros rectangulares se devuelven apaisados (5 columnas × 4 filas).

## Lo que se sabe de la carta física
- **Caja de imágenes (foto de Maxter, 9-dic-2026):** cuadrícula de 5 columnas × 4 filas, casillas rojas con rombo, azules con círculo, amarillas lisas y una negra con X; marco oscuro, cuerpo malva y una luz lateral (roja o azul) que indica quién empieza. Con empieza-rojo: 8 rojas, 7 azules, 4 civiles, 1 asesino; al revés con azul.
- **Caja clásica 5×5:** solo se pudo confirmar online colores, 9/8 y borde de color ([Asmodee](https://www.asmodee.co.uk/blogs/news/codenames-rules), [Wikipedia](https://en.wikipedia.org/wiki/Codenames_(board_game))); sin medidas oficiales ni tonos exactos, por eso los umbrales de la clásica **no están probados con una carta real**. No se copia arte de ningún juego.

## Qué está probado y qué no
| Qué | Cómo | Resultado |
|---|---|---|
| **Fotos reales (caja de imágenes 4×5)** | `tests/keycard.test.ts` con dos recortes de la foto de Maxter (empieza rojo y empieza azul) y la verdad leída a ojo | 2/2 exactas, 20 casillas cada una; también lee la foto original con las dos cartas (elige una) |
| Motor, sintéticas | 180 fotos 5×5/4×5/4×4 con giro, inclinación, luz, sombra, ruido y fondos oscuro/madera/blanco | ver `npm test` (umbral ≥ 95 %; fallos sobre todo con fondo madera) |
| Sin carta | foto sin carta → `ok: false` con aviso | pasa |
| Interfaz `/foto-clave` (V-37 a V-39) | `scripts/prueba-foto-clave.mjs`: Chromium real contra `next start`, subiendo las fotos reales y sintéticas por el selector de archivos, cámara simulada y sin cámara | 17/17, sin errores de JS: [resumen](../evidencias/foto-carta/ui/resumen.md) |
| Cámara en directo de un iPhone (Safari, producción) | Maxter, 9-dic: la vista previa mostró «Carta encuadrada» ([captura](../evidencias/foto-carta/reales/iphone-safari-carta-encuadrada.png)) pero al disparar salió «No he encontrado la carta» (**fallo real**, causa abajo) | corregido; falta que Maxter lo repita en el iPhone |
| Carta clásica 5×5 real y otras luces (bombilla, sombra fuerte) | no probado | pendiente |
| Tablero de palabras/imágenes | no implementado | pendiente |

## Guion para probar con tus fotos (en tu máquina)
```bash
npm ci
node --no-warnings scripts/probar-foto.mjs ~/fotos/carta1.jpg ~/fotos/carta2.jpg
```
Imprime la cuadrícula en emojis, confianza y tiempo, y guarda `docs/evidencias/foto-carta/resultados.json`. Haz fotos variadas (luz de día y de bombilla, con sombra, girada, mesa oscura y clara) y dime qué falla; con la foto y la clave real puedo ajustar los umbrales de color.

## Fallos reales de la primera prueba con un iPhone (9-dic) y su arreglo
1. **Al disparar con la cámara salía «No he encontrado la carta»** aunque la vista previa decía «Carta encuadrada». Causa: `analyze()` paraba la cámara (`stop()`) **antes** de copiar el fotograma del `<video>`; al parar las pistas, Safari vacía el vídeo y la lectura veía una imagen sin carta. Arreglo: se copia el fotograma a píxeles antes de parar la cámara. Reproducido antes del arreglo con una cámara falsa de Chromium que emite el fotograma real del iPhone (`tests/fixtures/camara-iphone-empieza-azul.y4m`): «Carta encuadrada» sí, al disparar «no-carta»; después del arreglo lee la carta.
2. **La foto original del iPhone** (carta pequeña, sobre madera y un tapete celeste, con EXIF de giro) se leía mal: el tapete (matiz ≈ 200°, s ≈ .3) contaba como «azul» y la app lo tomaba por la carta. Arreglo: el azul exige matiz 208–262° y s > .38 (el azul real es ≈ 225°, s .5–.6), y la carta se elige entre las manchas de color como la que tiene **rojo y azul a la vez**. Las fotos se abren respetando el EXIF (`imageOrientation: "from-image"`).
Ambas son ahora pruebas de regresión (`tests/keycard.test.ts` y `scripts/prueba-foto-clave.mjs`, 22/22).

## Fallo 3: carta en la mano delante de un teclado azul (iPhone)

Lectura mala (9 rojos, 3 azules, 5 civiles, 3 asesinos, varias dudosas). Causa: los azules lavanda (S≈0,38) no pasaban el umbral de azul, y la piel/el fondo amarillento variaban el civil. Corrección: umbrales expuestos en `TUNE` (`src/lib/vision/keycard.ts`) y ajustados con `scripts/ajustar-colores.mjs`, que prueba una rejilla de valores contra las 5 fotos reales y lista las combinaciones que las leen todas. La elegida es una de esas combinaciones. Foto añadida como regresión (`iphone-mano-teclado-azul-empieza-azul`): se lee exacta (R A A A R / R C A A A / A R R C X / R R A C C).

No probado: reintento en el iPhone real con cámara en vivo; solo hay 5 fotos reales, así que los umbrales pueden estar sobreajustados; carta clásica 5×5 real.

## Guías de encuadre en directo (V-45 a V-48)

Lectura ligera (fotograma ≤480 px) cada ~250 ms; el borde detectado se dibuja en un SVG sobre el vídeo y se suaviza entre lecturas. Estados en `src/lib/vision/encuadre.ts` (puro, con tests): Buscando (sin carta), Ajustando (hay carta pero el recuento aún no cuadra), Carta encuadrada (3 lecturas buenas seguidas). Para no parpadear, hacen falta 3 lecturas malas seguidas para bajar de Encuadrada y 8 sin carta para volver a Buscando. El disparo sigue siendo manual. Probado en navegador con la cámara falsa de Chromium emitiendo el fotograma real del iPhone: recorre Ajustando → Encuadrada y el borde coincide con la cuadrícula (capturas `ui/19` y `ui/20`). No probado: la cámara en vivo de un iPhone real, ni el consumo de batería tras varios minutos apuntando.
