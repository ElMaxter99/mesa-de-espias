<p align="center"><a href="../README.md">Inicio</a> · <a href="recorrido.md">Recorrido</a> · <a href="como-se-juega.md">Cómo se juega</a> · <a href="diseno.md">Diseño</a> · <a href="arquitectura.md">Arquitectura</a> · <a href="pruebas/README.md">Pruebas</a> · <a href="contenido-y-creditos.md">Contenido y créditos</a></p>

# Recorrido por la app

> Las capturas de esta sección se generan solas con `npm run docs:capturas` (ver [Mantener la documentación](arquitectura.md#mantener-la-documentación)).

### 1. Quién hace qué

| Rol | Dónde | Qué hace | ¿Cuenta? |
|---|---|---|---|
| **Tele** | pantalla grande (`/tele/CÓDIGO`) | Muestra el código, el tablero, el turno, la pista y el reloj. **Nunca** ve la clave. | No |
| **Game Master** | `/panel` | Crea y gestiona salas (máx. 5 activas por defecto). Es el **anfitrión** de sus salas. | Sí |
| **Jefe de espías** | su móvil (`/mando/CÓDIGO`) | Ve la clave y da las pistas. Uno por equipo. | No |
| **Agente** | su móvil | Adivina con su equipo; ve el tablero pero no la clave. | No |
| **Superadmin** | `/admin` | Controla todas las salas, usuarios y ajustes. Se define con `SUPERADMIN_EMAIL`. Para los demás, `/admin` da 404. | Sí |

### 2. Entrar: jugador o Game Master

Quien juega solo escribe el código de 4 letras que ve en la tele. Para **crear** una sala hace falta una cuenta de Game Master.

<table><tr>
<td><img src="img/inicio-movil.png" alt="Inicio en el móvil" width="230"></td>
<td><img src="img/acceso-error.png" alt="Acceso con error" width="480"><br><sub>Acceso con aviso claro si los datos no valen.</sub></td>
<td><img src="img/registro.png" alt="Registro" width="480"><br><sub>Registro: mínimo 8 caracteres, validado al escribir.</sub></td>
</tr></table>

Si el superadmin cierra el registro, solo se puede crear cuenta **con invitación** (mismo correo que la invitación):

<img src="img/registro-cerrado.png" alt="Registro cerrado" width="460">

### 3. Game Master: panel y asistente de sala

El panel lista tus salas (con estado, jugadores y última actividad) y muestra un estado vacío cuando aún no hay ninguna. Crear una sala es un asistente de 3 pasos: **contenido** (palabras, imágenes o mixto), **ajustes** (tablero, pack, tipo de pista, reloj) y **resumen**.

<table><tr>
<td><img src="img/panel-vacio.png" alt="Panel vacío" width="360"></td>
<td><img src="img/asistente-1.png" alt="Asistente, paso 1" width="360"></td>
</tr><tr>
<td><img src="img/asistente-2.png" alt="Asistente, paso 2" width="360"></td>
<td><img src="img/asistente-3.png" alt="Asistente, paso 3" width="360"></td>
</tr></table>

Al crear la sala aparece el código en grande para abrir la tele o gestionarla desde el móvil. El panel muestra todas tus salas, y al llegar al límite de salas activas ofrece borrar una para crear otra.

<table><tr>
<td><img src="img/sala-creada.png" alt="Sala creada" width="360"></td>
<td><img src="img/panel-salas.png" alt="Mis salas" width="360"></td>
<td><img src="img/gm-limite.png" alt="Límite de salas" width="360"></td>
</tr></table>

### 4. Sala de espera

La tele enseña el código, el QR y los equipos según entran los jugadores. En el móvil cada uno elige nombre, **avatar** (barajado o personalizado), equipo y rol. El anfitrión no puede empezar hasta que cada equipo tenga jefe y, desde su móvil, ajusta la partida y empieza. Un segundo jefe en el mismo equipo se rechaza con un aviso claro.

<table><tr>
<td><img src="img/tele-lobby.png" alt="Tele: sala de espera" width="520"></td>
<td><img src="img/movil-anfitrion.png" alt="Móvil del anfitrión" width="190"></td>
<td><img src="img/movil-agente-espera.png" alt="Móvil de un agente esperando" width="190"></td>
<td><img src="img/movil-error-jefe.png" alt="Aviso: el equipo ya tiene jefe" width="190"></td>
</tr></table>

### 4b. Vincular la tele y cuidar a los jugadores

El flujo natural: el Game Master crea la sala (desde el móvil o el ordenador) y recibe el **código** y un **QR de invitación**. Los jugadores entran con «Soy jugador» (código o QR). En la tele se abre la web y se pulsa **«Soy la tele»**: muestra su propio QR; el Game Master lo escanea con la cámara del móvil, elige su sala en «Vincular tele» y **la tele cambia sola** a esa partida. Si no se puede escanear, se escribe el código de 4 letras de la tele en «Vincular tele», o la propia tele escribe el código de la sala (esto solo muestra el tablero público: nunca la clave).

<table><tr>
<td><img src="img/tele-vincular.png" alt="Soy la tele: QR y código de vinculación" width="520"><br><sub>«Soy la tele»: QR, código y campo para el código de sala.</sub></td>
<td><img src="img/movil-vincular-tele.png" alt="Móvil del Game Master eligiendo sala para la tele" width="190"><br><sub>El Game Master elige la sala que mostrará la tele.</sub></td>
</tr></table>

Cada jugador puede **corregirse**: en «Mi perfil» cambia su nombre y avatar y, mientras se espera, su equipo o cara y su rol; con la partida en marcha solo nombre y avatar. «No soy yo · Salir» libera su hueco (con confirmación). El anfitrión ve quién está **Conectado** o **Desconectado** y puede cambiar de equipo, retirar, restaurar o expulsar, cerrar las altas y fijar un máximo de jugadores. No se admiten dos jugadores con el mismo nombre.

<table><tr>
<td><img src="img/movil-panel-jugadores.png" alt="Panel de jugadores del anfitrión" width="190"><br><sub>Panel de jugadores con presencia.</sub></td>
<td><img src="img/movil-mi-perfil.png" alt="Mi perfil" width="190"><br><sub>Mi perfil.</sub></td>
<td><img src="img/movil-salir.png" alt="Confirmar salir de la sala" width="190"><br><sub>Salir de la sala.</sub></td>
<td><img src="img/movil-retirados.png" alt="Jugador retirado y botón Restaurar" width="190"><br><sub>Retirados: restaurar o expulsar.</sub></td>
</tr></table>

### 5. La partida

La tele muestra el tablero, el marcador de agentes que faltan, el turno, la pista y el reloj. **El jefe ve la clave en su móvil (el borde de color de cada carta); la tele y los agentes no la reciben nunca.**

<table><tr>
<td><img src="img/tele-partida.png" alt="Tele: tablero" width="520"></td>
<td><img src="img/movil-jefe.png" alt="Móvil del jefe con la clave" width="190"></td>
<td><img src="img/movil-agente.png" alt="Móvil del agente sin clave" width="190"></td>
</tr></table>

- **Pista escrita en el móvil**: el jefe teclea una palabra y un número (o «ilimitadas»); los intentos se cuentan solos. Una palabra del tablero no vale como pista.
- **Pista de viva voz**: el jefe la dice en voz alta y el móvil solo sirve para tocar cartas y pasar turno.
- Al revelar una carta propia baja el marcador; una neutra pasa el turno; el anfitrión puede **deshacer** y **pasar turno**. Si hay reloj y se agota, el turno pasa solo.

<table><tr>
<td><img src="img/tele-pista.png" alt="Tele: pista dada" width="400"></td>
<td><img src="img/tele-revelada.png" alt="Tele: carta revelada" width="400"></td>
<td><img src="img/movil-error-pista.png" alt="Aviso: pista en el tablero" width="170"></td>
</tr></table>

### 6. Modos de contenido

<table><tr>
<td><img src="img/modo-imagenes.png" alt="Modo imágenes 4×4" width="400"><br><sub><b>Imágenes</b>: 150 ilustraciones de tinta, tablero 4×4.</sub></td>
<td><img src="img/modo-mixto.png" alt="Modo mixto con reloj" width="400"><br><sub><b>Mixto</b>: palabras e imágenes, tablero 4×5 y reloj de 60 s.</sub></td>
</tr></table>

Contenido por palabras: packs propios *Cotidiano*, *Aventura* y *Ciudad*. Tableros 5×5, 4×5 y 4×4.

### 7. Modo cooperativo

En vez de rojo contra azul, **todos juegan juntos contra los turnos**. Dos jefes ven cada uno una *cara* de la clave (A ámbar, B turquesa) sobre las mismas 25 cartas: 9 agentes y 3 asesinos cada una, 15 agentes distintos entre las dos. El resto del grupo es **equipo de apoyo**.

<table><tr>
<td><img src="img/coop-asistente.png" alt="Asistente: modo cooperativo" width="400"><br><sub>El asistente: turnos (7, 9 u 11), reloj y muerte súbita.</sub></td>
<td><img src="img/coop-tele-sala.png" alt="Tele: sala cooperativa con los dos jefes" width="400"><br><sub>Sala de espera: hacen falta los dos jefes.</sub></td>
</tr><tr>
<td><img src="img/coop-tele-sala-vacia.png" alt="Tele: sala cooperativa vacía" width="400"><br><sub>Sala vacía, esperando a los jefes.</sub></td>
<td><img src="img/coop-movil-anfitrion.png" alt="Móvil del anfitrión: ajustes cooperativos" width="170"><br><sub>El anfitrión ajusta y empieza.</sub></td>
</tr><tr>
<td><img src="img/coop-asistente-imagenes.png" alt="Asistente: cooperativo con imágenes, sin pack de palabras" width="400"><br><sub>Con imágenes no hay pack de palabras.</sub></td>
<td><img src="img/coop-tele-imagenes.png" alt="Tele: cooperativo con 25 imágenes" width="400"><br><sub>Cooperativo con 25 imágenes (o mixto: 12 + 13 palabras).</sub></td>
</tr><tr>
<td><img src="img/coop-tele-asesino.png" alt="Tele: derrota por tocar un asesino en juego normal" width="400"><br><sub>Tocar un asesino con la clave de quien dio la pista pierde la partida.</sub></td>
</tr></table>

Cada jefe ve en su móvil **solo su clave** (★ agente, ✕ asesino, ◼ neutral) y da la pista; el otro adivina con esa clave. La tele nunca recibe claves.

<table><tr>
<td><img src="img/coop-tele-inicio.png" alt="Tele: inicio de la partida cooperativa" width="400"><br><sub>Agentes a salvo, pista y turnos restantes.</sub></td>
<td><img src="img/coop-movil-jefe.png" alt="Móvil del jefe con su clave" width="170"><br><sub>Jefe: su clave y el formulario de pista.</sub></td>
<td><img src="img/coop-movil-adivina.png" alt="Móvil de quien adivina" width="170"><br><sub>Quien adivina: pista, tablero y confirmar.</sub></td>
</tr><tr>
<td><img src="img/coop-tele-pista.png" alt="Tele: pista dada" width="400"><br><sub>Pista de la cara A.</sub></td>
<td><img src="img/coop-tele-curso.png" alt="Tele: partida en curso" width="400"><br><sub>Un neutral gasta un turno y cambian los papeles.</sub></td>
</tr></table>

Acertar no gasta turno; un neutral o «terminar mi turno» gasta uno y se cambian los papeles. Si se acaban con agentes por salvar, empieza la **muerte súbita**: sin pistas y con un solo error se pierde. Se gana al salvar los 15.

<table><tr>
<td><img src="img/coop-tele-muerte-subita.png" alt="Tele: muerte súbita" width="400"><br><sub>Muerte súbita: sin pistas.</sub></td>
<td><img src="img/coop-tele-victoria.png" alt="Tele: victoria cooperativa" width="400"><br><sub>Victoria: los 15 agentes a salvo.</sub></td>
<td><img src="img/coop-tele-derrota.png" alt="Tele: derrota cooperativa" width="400"><br><sub>Derrota por error en muerte súbita.</sub></td>
</tr></table>

### 8. Fin de partida

Gana el equipo que encuentra a todos sus agentes o aquel cuyo rival destapa al **asesino**. El anfitrión puede empezar **otra partida** con el mismo grupo.

<table><tr>
<td><img src="img/tele-fin.png" alt="Tele: fin por asesino" width="400"></td>
<td><img src="img/tele-fin-agentes.png" alt="Tele: fin por agentes" width="400"></td>
<td><img src="img/movil-fin.png" alt="Móvil: fin de partida" width="170"></td>
</tr></table>

### 9. Superadmin

Ve el resumen de todo (sin inventar datos de uso de Supabase: dice «no disponible»), gestiona usuarios (invitar, bloquear, borrar con confirmación escribiendo el correo, lo que borra también sus salas) y salas de cualquiera, y edita al momento los ajustes: registro abierto o solo con invitación, salas por Game Master, jugadores por sala, caducidad y un interruptor de emergencia para crear salas.

<table><tr>
<td><img src="img/admin-resumen.png" alt="Admin: resumen" width="400"></td>
<td><img src="img/admin-usuarios.png" alt="Admin: usuarios" width="400"></td>
</tr><tr>
<td><img src="img/admin-salas.png" alt="Admin: salas" width="400"></td>
<td><img src="img/admin-ajustes.png" alt="Admin: ajustes" width="400"></td>
</tr></table>

### Y todo está probado

Cada pantalla de arriba sale de las pruebas e2e reales (`npm run e2e`: 62 pasos con una tele y varios móviles). Vídeo de una partida en la tele: [partida-tele.webm](evidencias/e2e/partida-tele.webm). Detalle y evidencias en [pruebas/README.md](pruebas/README.md).

---
Siguiente: [Cómo se juega →](como-se-juega.md)
