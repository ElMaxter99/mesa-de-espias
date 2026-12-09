# Resultado de las pruebas e2e

Servidor: `http://localhost:3199` (propio, almacén: memoria) · 2026-12-09T14:07:47.535Z · **82/82 pasos correctos**

| Sección | Paso | Resultado |
|---|---|---|
| 1 · Público y errores sin sesión | Inicio visual con Comandante Lupa y entrada por código | ✅ |
| 1 · Público y errores sin sesión | El botón «Unirme» se activa solo con 4 caracteres | ✅ |
| 1 · Público y errores sin sesión | Código inexistente: el móvil muestra el error en español | ✅ |
| 1 · Público y errores sin sesión | Tele sin vincular: mensaje claro | ✅ |
| 1 · Público y errores sin sesión | /panel sin sesión lleva a /acceso | ✅ |
| 1 · Público y errores sin sesión | /admin sin sesión es un 404 | ✅ |
| 1 · Público y errores sin sesión | Acceso con datos erróneos: aviso de error | ✅ |
| 1 · Público y errores sin sesión | Registro: contraseña corta bloquea el botón y avisa | ✅ |
| 1 · Público y errores sin sesión | Vista móvil del inicio | ✅ |
| 1 · Público y errores sin sesión | Sin errores de JavaScript en las páginas públicas | ✅ |
| 2 · Game Master: alta, panel vacío y asistente | Alta de Game Master y panel vacío | ✅ |
| 2 · Game Master: alta, panel vacío y asistente | Asistente · paso 1 (contenido) | ✅ |
| 2 · Game Master: alta, panel vacío y asistente | Crear sala 1 · palabras, 5×5, pista escrita, reloj 90 s | ✅ |
| 2 · Game Master: alta, panel vacío y asistente | Crear sala 2 · imágenes, 4×4, pista de viva voz, sin reloj | ✅ |
| 2 · Game Master: alta, panel vacío y asistente | Crear sala 3 · mixto, 4×5, pista escrita, reloj 60 s | ✅ |
| 2 · Game Master: alta, panel vacío y asistente | «Mis salas» lista las tres salas | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | La tele abre la sala y espera jugadores | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | El Game Master entra como jefe rojo y es el anfitrión | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | No se puede empezar sin jefe azul | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Entran Marta (jefa azul), Leo (agente rojo) y Eva (agente azul) | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Un segundo jefe rojo es rechazado con aviso claro | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | El anfitrión cambia el reloj a 120 s y empieza | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Solo los jefes ven la clave; la tele y los agentes no | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | El reloj de 120 s corre en la tele y en el móvil | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Sonido: la tele pide «Activar sonido» y, al activarlo, suena la música (osciladores reales de Web Audio) | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Sonido: el móvil empieza en silencio y se activa con su botón de la cabecera | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Pista escrita: el jefe en turno la da y la tele la muestra | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Los agentes no pueden tocar cartas (solo ven el tablero) | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Revelar una carta propia: aparece en la tele y baja el marcador | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Sonido: tras destapar una carta suenan más osciladores; silenciar se recuerda al recargar | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Revelar una carta neutra pasa el turno al rival | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | El anfitrión deshace y la carta neutra vuelve a taparse | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | «Pasar turno» da el turno al rival y borra la pista | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | El rival da su pista y destapa al asesino: pierde y gana el otro | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | «Otra partida»: el anfitrión reinicia con un tablero nuevo | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Recargar el móvil conserva al jugador (token guardado) | ✅ |
| 4 · Imágenes y pista de viva voz: gana quien encuentra a todos | Tele con 16 cartas de imagen (4×4) | ✅ |
| 4 · Imágenes y pista de viva voz: gana quien encuentra a todos | En viva voz no hay formulario de pista y el jefe lo ve explicado | ✅ |
| 4 · Imágenes y pista de viva voz: gana quien encuentra a todos | El anfitrión revela todas las cartas del equipo en turno y gana | ✅ |
| 5 · Contenido mixto con reloj de 60 s | La tele mezcla palabras e imágenes y muestra el reloj | ✅ |
| 5 · Contenido mixto con reloj de 60 s | Reloj vencido (modo por equipos): a los 60 s el turno pasa solo al rival | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | El asistente ofrece el modo cooperativo con turnos, reloj y muerte súbita | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Tele: sala cooperativa esperando a los dos jefes | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Entran Ana (jefa, cara A, anfitriona), Luis (jefe, cara B) y Leo (apoyo) | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Empieza: 25 cartas; la tele no recibe ninguna clave | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Cada jefe ve su cara: 9 agentes y 3 asesinos, y las dos son distintas | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Ana da la pista; Luis la ve y adivina con la clave de Ana | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Acertar un agente de la clave de Ana no gasta turno | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Un neutral gasta un turno y se cambian los papeles | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Una pista que es palabra del tablero se rechaza | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Se gana salvando los 15 agentes entre las dos caras | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Si se acaban los turnos, empieza la muerte súbita sin pistas | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | En muerte súbita un solo error pierde la partida y se ven las dos claves | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Asistente: con imágenes el cooperativo no ofrece pack de palabras y resume «Imágenes» | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Cooperativo con imágenes: 25 imágenes en la tele y en el móvil del jefe | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Asesino en juego normal: tocarlo con la clave de quien dio la pista pierde la partida | ✅ |
| 5b · Modo cooperativo: dos jefes, una clave por cara y turnos | Limpieza: se borra la sala cooperativa con imágenes | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | «Soy la tele» muestra un QR y un código de vinculación | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | El Game Master escanea (abre el enlace del QR) y elige su sala: la tele entra sola | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | La vinculación es de un solo uso y sin el secreto no se recoge | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | Sin sesión de Game Master no se puede vincular | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | «Soy la tele» con el código de sala abre la vista pública | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | Entran Ana (anfitriona) y Luis; el anfitrión ve a Luis «Conectado» | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | Luis se equivocó de nombre: lo cambia desde «Mi perfil» y la tele lo actualiza | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | No se puede repetir un nombre ya usado | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | Cambia de equipo y rol en la sala, y el jefe ocupado se rechaza | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | «No soy yo / Salir»: Luis sale, su hueco se libera y vuelve a la pantalla de entrada | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | El anfitrión retira a Eva: ve el aviso y no puede actuar; al restaurarla vuelve | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | Cerrar altas impide entrar aunque se tenga el código | ✅ |
| 5c · Vincular la tele y jugadores (perfil, salir, retirar, altas) | Limpieza: se borra la sala | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | El superadmin entra y ve el resumen (sin barras inventadas de Supabase) | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Usuarios: aparece Ana con sus 3 salas | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Salas: el superadmin ve las salas de todos | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Ajustes: bajar el límite a 3 muestra al GM la pantalla de límite | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Con el límite alcanzado, borrar una sala permite crear la nueva | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Interruptor de emergencia: nadie crea salas | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Registro cerrado: solo con invitación | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Bloquear a Ana le impide entrar; desbloquear lo devuelve | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Purgar caducadas y restaurar ajustes | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Borrar a Ana exige escribir su correo y borra también sus salas | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Limpieza: se borra la cuenta invitada de la prueba | ✅ |
| 6 · Superadmin: resumen, usuarios, salas, ajustes y límites | Un GM normal sigue sin ver /admin (404) | ✅ |

