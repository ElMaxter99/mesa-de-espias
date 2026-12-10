# Prueba · visor en directo del tablero

Base: http://localhost:3057 (next start). Cámara SIMULADA (vídeo hecho con la foto real; no es la cámara de un iPhone).

✓ V-57: sin tablero dice «Buscando el tablero…» y no hay contador Buscando el tablero…
✓ V-58: con el tablero recortado cuenta cartas y dice cuántas faltan Veo 12 cartas · faltan 4 (contador 12, cartas dibujadas 12)
✓ V-58: el botón de disparar sigue disponible pero atenuado 
✓ V-59: tablero completo → «Tablero detectado · 20 cartas» ✓ Tablero detectado · 20 cartas
✓ V-59: se dibujan 20 cartas numeradas sobre el vídeo 
✓ V-60/V-61: pantalla completa, sin scroll, el disparador a la vista y sin párrafos {"sh":844,"ih":844,"bottom":814,"textos":0}
✓ al disparar lee el mismo tablero (20 cartas, 5×4, giro 270° → 4×5) 20 cartas · 5×4 en la foto · hay que girar la foto 270° → 4×5 · marca de orientación vista en 16 de 20
✓ iPhone (regresión): cuenta las 20 cartas y dice «Tablero detectado» ✓ Tablero detectado · 20 cartas
✓ sin errores de JS 
