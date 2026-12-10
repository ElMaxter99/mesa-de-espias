# Prueba real · tablero físico

Base: http://localhost:3056 (next start, almacén en memoria). Foto: docs/evidencias/foto-carta/reales/iphone-mano-teclado-azul-empieza-azul.jpg

✓ registro de Game Master y entrada al panel 
✓ el contenido en pantalla se oculta al elegir físico 
✓ ajustes de físico: solo reloj (sin pista ni packs) 
✓ la clave real se lee dentro del flujo (recuento correcto, empieza azul) ✓ Recuento correcto · empieza el equipo azul
✓ «Usar esta clave y seguir» (no la guarda suelta en el móvil) 
✓ resumen muestra Tablero físico y clave leída 
✓ sala creada 8R88
✓ tele: esperando la carta clave 
✓ V-55: el GM de la sala física ve «Entrar como Game Master», sin equipo ni rol 
✓ móvil del GM: clave guardada de la ronda lista para empezar 
✓ tele: marcador 7 rojos / 8 azules, turno azul 7 agentes por encontrar · Rojo 8 agentes por encontrar · Azul · turno
✓ V-56: el jugador ve «Equipo» pero no «Rol» ni «Game Master» 
✓ C3 es un agente rojo: el turno pasa al equipo rojo 
✓ tele: avisa de la carta y del turno 
✓ deshacer devuelve C3 sin destapar 
✓ el asesino (E3) termina la partida: gana el rojo 
✓ nueva ronda vuelve a pedir la carta clave 
✓ durante la partida la tele nunca recibió el color de cartas sin destapar (respuestas reales de la API) 5 respuestas revisadas
✓ sin errores de JS 
