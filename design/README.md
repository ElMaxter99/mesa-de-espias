# Diseño

El diseño vive en el lienzo de claude.ai (un único lienzo, «Mesa de espías · Sistema»). Aquí se guarda la copia de los tableros **ya aprobados** que se han implementado, para que el repo sea autosuficiente.

| Versión | Tableros (`design/canvas/`) | Estado | Aprobado por | Implementado en |
|---|---|---|---|---|
| V0.2 · inicio visual, cuentas y Game Master | `Inicio-Visual-Tele`, `Inicio-Visual-Movil` (V-01, V-02) | Aprobado | Maxter («diseño ok») | `src/app/page.tsx` |
| V0.2 · acceso y registro | `Acceso-1…5` (V-03…V-05) | Aprobado | Maxter | `src/app/acceso`, `src/app/registro` |
| V0.2 · panel del Game Master | `GM-1…3` | Aprobado | Maxter | `src/app/panel/page.tsx` |
| V0.2 · asistente de creación | `Crear-1…5` | Aprobado | Maxter | `src/app/panel/nueva/page.tsx` |
| V0.2 · superadmin | `Admin-1…4` | Aprobado (con desviación) | Maxter | `src/app/admin/*` |
| V0.2 · flujo de cuentas | `Flujo-Cuentas` | Aprobado | Maxter | — |
| V0.3 · modo cooperativo | `Coop-V13…V22` (V-13 a V-22: asistente, tele, móvil del jefe y de quien adivina, sala, estados, flujo y reglas) | Aprobado | Maxter («Me gusta el modo cooperativo, ok diseño») | `src/components/coop.tsx`, `src/app/panel/nueva/page.tsx` |
| V0.4 · jugadores y arranque | `V24…V33` (inicio con tres entradas, «Soy la tele» y sus estados, vincular desde el móvil del GM, sala creada con QR, unirme, mi perfil, salir, panel de jugadores y flujo completo) | Aprobado | Maxter («diseño ok») | `src/app/tele/page.tsx`, `src/app/vincular/page.tsx`, `src/components/players.tsx`, `src/app/mando/[code]/page.tsx` |
| V0.5 · fotos de la carta clave | `Foto-V37-Captura`, `Foto-V38-Confirmar`, `Foto-V39-Estados` (V-37 a V-39) | Aprobado | Maxter («diseño v37 a 39 ok») | `src/components/clave-foto.tsx`, `src/app/foto-clave/page.tsx` |
| V0.6 · guías de encuadre | `Foto-V45-Buscando`, `Foto-V46-Ajustando`, `Foto-V47-Encuadrada`, `Foto-V48-Guias` (V-45 a V-48) | Aprobado | Maxter («diseño OK») | `src/components/clave-foto.tsx`, `src/lib/vision/encuadre.ts` |
| V0.7 · tablero físico | `Fisico-V49-Elegir`, `Fisico-V50-Visor`, `Fisico-V51-Confirmar`, `Fisico-V52-Partida`, `Fisico-V53-Tele`, `Fisico-V54-Flujo` (V-49 a V-54) | Aprobado | Maxter («diseño OK»; recomendaciones del diseño aplicadas: posiciones A1–E4 y «Nueva ronda» pide otra carta) | `src/components/fisico.tsx`, `src/app/panel/nueva/page.tsx`, `src/components/clave-foto.tsx` |
| V0.7 · entrada a sala física | `Fisico-V55-Entrada-GM`, `Fisico-V56-Entrada-Jugador` (V-55, V-56) | Aprobado | Maxter («diseño ok») | `src/app/mando/[code]/page.tsx`, `src/app/api/rooms/[code]/info/route.ts` |
| V0.8 · visor en directo del tablero de imágenes | `Tablero-V57-Buscando`, `Tablero-V58-Contando`, `Tablero-V59-Listo` (V-57 a V-59) | Aprobado | Maxter («diseño ok») | `src/components/tablero-foto.tsx` (PR 18) |
| V0.8 · cámaras a pantalla completa | `Pantalla-V60-Tablero-Contando`, `Pantalla-V61-Tablero-Listo`, `Pantalla-V62-Clave-Encuadrada` (V-60 a V-62) | Aprobado | Maxter («diseño ok») | `src/components/tablero-foto.tsx`, `src/components/clave-foto.tsx` (PR 18) |
| V0.8 · partida de demo desde la foto | `Demo-V63-Resultado`, `Demo-V64-Clave`, `Demo-V65-Partida`, `Demo-V66-Flujo` (V-63 a V-66) | Aprobado | Maxter («diseño ok») | `src/components/demo-partida.tsx`, `src/lib/demo/partida-demo.ts` (PR 18) |
| V0.5 · sonido | `Sonido-V34-Tele`, `Sonido-V35-Movil`, `Sonido-V36-Que-Suena` (V-34 a V-36) | Aprobado | Maxter («diseño sonido ok») | `src/components/SoundBar.tsx`, `src/lib/audio/*` |
| V0.5 · personajes finales | `Personajes-V40-Reparto`, `Personajes-V41-Tele-Partida`, `Personajes-V42-Tele-Revelaciones`, `Personajes-V43-Fichas-Tele`, `Personajes-V44-Fichas-Grupos` (V-40 a V-44) | Aprobado | Maxter («diseños ok») | `src/components/personajes.tsx`, `src/components/ui.tsx`, `src/app/tele/[code]/page.tsx` |

`canvas.json` es el índice del lienzo. Los tableros anteriores (sistema de diseño, modo digital) siguen en el lienzo de claude.ai.

## Desviaciones respecto al diseño aprobado

- **V0.5 · V-43**: en la tele las tarjetas son anchas y bajas, así que la ficha pone el retrato en un cuadrado a la izquierda y la palabra a su lado (en el móvil, el retrato llena la tarjeta y la palabra va en una franja inferior, como en el diseño). Retratos: 4 rojos, 4 azules, 3 civiles y 3 de asesino (V-44 preveía 1 por grupo hasta tener más).

- **V0.5 · sonido**: no se ha programado el interruptor del Game Master (queda para V0.6). V-34: la barra se queda fija abajo a la derecha de la tele; el botón «Activar sonido» va dentro de la propia barra (no en un aviso aparte). V-35: el ajuste vive solo como botón de altavoz en la cabecera del móvil (sin panel).
- **V0.5 · V-41/V-42**: Lupa va dentro de la barra de turno (no en una columna aparte); la pista sigue en la barra. La Vecina Arena sale como aviso temporal (4 s) en la esquina inferior derecha, sobre el tablero, en vez de un panel a pantalla partida. Solo hay una pose por personaje (Carmín y Cobalto no «celebran» todavía): ganan con la imagen de su equipo.

- **Cooperativo (resuelto en el lienzo)**: Maxter aceptó que la cara se elige sola (sin selector A⇄B) y que el asistente incluya «Pack de palabras»; V-13, V-15, V-19 y V-22 ya lo reflejan, así que no hay desviación.
- **V0.4 · V-27**: el escaneo lo hace la cámara del móvil (el QR abre `/vincular?c=CÓDIGO`); no hay lector de QR dentro de la app. V-24: las tres entradas se apilan en la portada actual (Soy jugador y Soy la tele debajo del botón de crear sala). V-25: la tele no recuerda su última sala.
- **V0.4 · V-28 y V-32**: «Compartir» y «Copiar enlace» no están; «Mover» es «Cambiar de equipo/cara»; el máximo de jugadores se edita con un campo numérico.
- **Cooperativo · V-19**: la confirmación es «pulsa una carta y confirma»; el temporizador y los intentos se muestran en la cabecera de la tarjeta de estado.

- **Admin · Resumen**: el diseño mostraba barras de uso de Supabase (base de datos, tráfico, Realtime). La app no puede medirlo, así que la tarjeta dice honestamente «No disponible» y remite al panel de Supabase. Tampoco hay «Jugadores hoy» ni «Salas creadas (7 días)» (no se guardan históricos); se muestran Game Masters, salas activas y el límite por GM.
- **Admin · Ajustes**: la caducidad se edita en horas con un campo numérico.
- **Registro**: la nota legal enlaza a texto sencillo (no hay páginas legales todavía).
- **V0.5 · V-38 (ajustes tras la foto real; aprobados por Maxter, «diseño ok», 9-dic)**: la maqueta muestra el tablero 4×5 de la caja de imágenes y añade la frase «la esquina crema marca el lado de arriba»; en el modo manual hay un selector de tamaño (5×5, 4×5, 4×4) no dibujado.
- **V0.5 · V-37 a V-39**: «Cancelar» vuelve al inicio; «Usar esta clave» guarda la clave solo en este móvil (`sessionStorage`) porque aún no existe el modo con tablero físico que la consuma; en el error se ofrece «Introducir la clave a mano» con una cuadrícula civil que se corrige tocando. No hay enlace en el inicio hacia `/foto-clave` (el diseño no lo define): pendiente de decidir dónde entra.

Si el código debe separarse del diseño, primero se corrige el lienzo y se avisa.
