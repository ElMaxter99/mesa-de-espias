# Resultado de las pruebas e2e

Servidor: `http://localhost:3199` (propio, almacén: Supabase (Postgres + PostgREST)) · 2026-12-08T22:07:31.500Z · **49/49 pasos correctos**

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
| 3 · Partida completa por equipos (palabras, pista escrita) | Pista escrita: el jefe en turno la da y la tele la muestra | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Los agentes no pueden tocar cartas (solo ven el tablero) | ✅ |
| 3 · Partida completa por equipos (palabras, pista escrita) | Revelar una carta propia: aparece en la tele y baja el marcador | ✅ |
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

