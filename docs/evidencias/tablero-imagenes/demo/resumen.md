# Prueba real · partida de demo desde la foto

Base: http://localhost:3057 (next start). Foto del tablero: docs/evidencias/tablero-imagenes/foto-original.jpg. Carta clave: docs/evidencias/foto-carta/reales/caja-imagenes-empieza-azul.jpg

✓ V-63: tras leer la foto salen las 20 cartas recortadas y «Importar y ver la partida» 20 casillas
✓ V-64: la carta clave real de 4×5 se lee, cuadra con el tablero y empieza el azul Turno · azul · rojo 7 · azul 8
✓ destapar A1 pinta su color y actualiza marcador/turno A1=r · Turno · rojo
✓ deshacer deja A1 sin destapar y el turno como al empezar 
✓ la partida termina con un ganador al destapar todo (agentes propios o asesino) Gana el equipo rojo · vistos {"r":6,"b":7,"n":2,"k":1}
✓ las cartas destapadas muestran colores de la clave real (hay rojos, azules y civiles) 
✓ clave de ejemplo: empieza el azul con 8 azules y 7 rojos 
✓ pasar turno cambia el turno 
✓ «Salir» vuelve al tablero leído 
✓ clave de otro tamaño (5×5): avisa y deja usar la de ejemplo La carta clave es de 5×5 y el tablero de 4×5. |  | Prueba con otra foto o usa la clave de ejemplo.
✓ todo local: ninguna petición a /api ni a otros servidores (salvo las tipografías de la propia app) 
✓ sin errores de JS 
