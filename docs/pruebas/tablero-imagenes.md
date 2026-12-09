# Lectura del tablero de imágenes (motor, sin pantalla todavía)

`src/lib/vision/tablero.ts` · `readBoard(img)`: a partir de una foto con las cartas de imagen sobre la mesa encuentra las cartas, las ordena en rejilla (cualquier inclinación de ±25°) y mira, en cada carta, en qué esquina está la marca crema de orientación. Todo en el móvil, sin IA ni red. Devuelve el giro de 90° que hay que dar a la foto para que la marca quede arriba a la izquierda y el orden de lectura de las cartas (para emparejarlas con la carta clave).

## Cómo se ha validado
- Foto real de Maxter (`tests/fixtures/tablero-imagenes-girado-90.png`): 20 cartas, el tablero sale girado 90° (5 filas de 4). Resultado: 20 cartas, 5×4 en la foto, marca arriba a la derecha → girar 90° a la izquierda → 4×5, orden de lectura correcto (columna derecha de la foto de arriba abajo, y así hacia la izquierda). Misma foto girada 0/90/180/270° para el giro: bien en los cuatro casos. Dibujo de lo detectado: `docs/evidencias/tablero-imagenes/`.
- Script: `node scripts/probar-tablero.mjs foto.jpg` (imprime marcas, giro y orden; guarda un PNG con las cartas numeradas).
- Tests: `tests/tablero.test.ts` (9).

## Límites conocidos (honestos)
- Solo hay **una** foto real. Los umbrales de color (papel claro y sin color, marca crema muy tenue) pueden estar sobreajustados a esa luz y a esa mesa.
- La marca crema se ve tenue: en la foto real se detecta en **15 de 20** cartas, no se ve en 4 y en 1 sale una esquina distinta (falso positivo). La orientación del tablero se decide por mayoría, así que sale bien, pero **no** se puede aún avisar con fiabilidad de «esta carta concreta está girada».
- Cartas muy juntas o tocándose, o solapadas, pueden fundirse en una sola mancha; hay que dejar un hueco.
- Todavía no se reconoce **qué** imagen es cada carta (hay 150 ilustraciones, una de las fases siguientes); este motor solo da posición y orientación.

## Ruta de prueba `/foto-tablero`
Sube o haz una foto del tablero y ves las cartas numeradas en orden de lectura, el giro que hace falta y, con «Girada», la foto ya derecha. Es una herramienta de validación, no la pantalla definitiva (esa irá al lienzo antes de programarse). Prueba real en navegador: `scripts/prueba-tablero-ui.mjs` (foto real original del iPhone y la reducida; evidencias en `docs/evidencias/tablero-imagenes/ui/`).
En la foto real, una carta (la del barco) sale marcada en rojo: es un falso positivo del detector de la marca (Maxter confirma que todas están bien orientadas).

## Visor en directo (V-57 a V-59, diseño aprobado por Maxter)
`/foto-tablero` abre la cámara y, ~3 veces por segundo, cuenta las cartas que ve y las dibuja numeradas sobre el vídeo: **«Buscando el tablero…»** (sin cartas), **«Veo 12 cartas · faltan 4»** (amarillo, con contador) y **«✓ Tablero detectado · 20 cartas»** (verde) tras 3 lecturas buenas seguidas con 16, 20 o 25 cartas. Estado puro y testeado: `src/lib/vision/encuadre-tablero.ts` (`tests/encuadre-tablero.test.ts`, 5). Para contar antes de que el tablero sea válido, `readBoard` devuelve también `candidatas`.
- Prueba en navegador real con **cámara simulada** (Chromium `--use-file-for-fake-video-capture`, vídeo hecho con la foto real: completo, con la parte de abajo tapada y sin tablero): `scripts/prueba-tablero-directo.mjs`, evidencias en `docs/evidencias/tablero-imagenes/directo/`. Resultado: sin tablero → «Buscando»; tapado → «Veo 12 cartas · faltan 4» con 12 cartas dibujadas; completo → «Tablero detectado · 20 cartas», 20 cartas dibujadas y, al disparar, 20 cartas 5×4, giro 270° → 4×5.
- **No probado:** con la cámara real de un iPhone (la simulada no tiene movimiento, enfoque ni luz cambiante); con otras luces o mesas.
