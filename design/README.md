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

`canvas.json` es el índice del lienzo. Los tableros anteriores (sistema de diseño, modo digital) siguen en el lienzo de claude.ai.

## Desviaciones respecto al diseño aprobado

- **Cooperativo · cambio de cara (V-19, V-22)**: el diseño dibujaba un selector A⇄B. En la app el cambio es automático para evitar errores: en cada turno se adivina con la clave de quien dio la pista, y en muerte súbita cada jefe toca cartas que se juzgan con la clave de su compañero. Por eso no hay botón de cambio de cara. Si se quiere un selector, primero se corrige el lienzo.
- **Cooperativo · asistente (V-13)**: se añade la fila «Pack de palabras» (el diseño no la mostraba) y el modo se elige en el paso 2 junto a los ajustes.
- **Cooperativo · V-19**: la confirmación es «pulsa una carta y confirma»; el temporizador y los intentos se muestran en la cabecera de la tarjeta de estado.

- **Admin · Resumen**: el diseño mostraba barras de uso de Supabase (base de datos, tráfico, Realtime). La app no puede medirlo, así que la tarjeta dice honestamente «No disponible» y remite al panel de Supabase. Tampoco hay «Jugadores hoy» ni «Salas creadas (7 días)» (no se guardan históricos); se muestran Game Masters, salas activas y el límite por GM.
- **Admin · Ajustes**: la caducidad se edita en horas con un campo numérico.
- **Registro**: la nota legal enlaza a texto sencillo (no hay páginas legales todavía).

Si el código debe separarse del diseño, primero se corrige el lienzo y se avisa.
