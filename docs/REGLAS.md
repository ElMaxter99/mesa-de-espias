# Reglas del modo digital

| Tablero | Equipo que empieza | Otro equipo | Civiles | Asesino |
|---|---|---|---|---|
| 5×5 | 9 | 8 | 7 | 1 |
| 4×5 | 8 | 7 | 4 | 1 |
| 4×4 | 6 | 5 | 5 | 0 |

- Empieza un equipo al azar; sus agentes son una más.
- Turno: pista (palabra + número) y hasta **número + 1** intentos. `0` y «ilimitadas» (99) no limitan.
- Carta del propio equipo: sigue el turno. Civil o del rival: acaba el turno. Asesino: gana el otro equipo.
- Un equipo gana al llegar a 0 agentes por descubrir, aunque los haya destapado el rival.
- La pista no puede ser una palabra del tablero.
- Reloj opcional (60/90/120 s) de hora absoluta; al vencer, pasa el turno.
- El anfitrión puede **deshacer** (hasta 40 pasos) y empezar otra partida.
- Pista **escrita** (la da el jefe en el móvil y se cuentan intentos) o **de voz** (sin límite automático; se pulsa «Pasar turno»).
- Jefe de equipo en turno (o el anfitrión) revela cartas.

## Modo cooperativo

Código: `src/lib/rules/coop.ts`. Tablero fijo de 5×5 con **dos claves** (cara A y cara B). Cada clave tiene 9 agentes, 3 asesinos y 13 neutrales. Las parejas (A, B) por carta son: agente/agente ×3, agente/neutral ×5, agente/asesino ×1, neutral/agente ×5, asesino/agente ×1, asesino/neutral ×1, neutral/asesino ×1, asesino/asesino ×1 y neutral/neutral ×7; en total hay **15 agentes distintos**.

- Turnos configurables: 7, 9 u 11. Reloj opcional por turno (60, 90 o 120 s); si vence, gasta el turno.
- El jefe de la cara en turno da una pista (palabra + número 0–9; no puede ser una palabra sin destapar del tablero) y el jefe de la otra cara adivina con **la clave de quien dio la pista**. Intentos: número + 1 (con 0, sin tope).
- Agente: la carta queda destapada para las dos caras y no gasta turno. Neutral: la carta queda marcada solo para esa cara (la otra cara aún puede encontrarla si es agente) y se gasta un turno. Asesino: derrota.
- «Pasar» o agotar intentos gasta un turno y se cambian los papeles. Al llegar a 0 turnos: derrota por turnos, o **muerte súbita** si está activada (sin pistas ni pasar; cada jefe toca cartas que se juzgan con la clave del compañero; cualquier neutral o asesino pierde).
- Victoria: los 15 agentes salvados, en juego normal o en muerte súbita.
