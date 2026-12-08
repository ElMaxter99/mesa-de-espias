<p align="center"><a href="../README.md">Inicio</a> · <a href="recorrido.md">Recorrido</a> · <a href="como-se-juega.md">Cómo se juega</a> · <a href="diseno.md">Diseño</a> · <a href="arquitectura.md">Arquitectura</a> · <a href="pruebas/README.md">Pruebas</a> · <a href="contenido-y-creditos.md">Contenido y créditos</a></p>

# Cómo se juega

1. El **Game Master** entra en `/acceso`, crea una sala con el asistente y abre la tele.
2. Los jugadores entran con el código **sin cuenta**; cada equipo necesita un **jefe de espías**.
3. El jefe en turno da la pista, los agentes eligen cartas y el anfitrión corrige si hace falta.
4. Gana quien encuentra a todos sus agentes; si se destapa al asesino, gana el otro equipo.

## Resumen de reglas

- Dos equipos, **rojo** y **azul**. El tablero tiene 25 cartas (5×5; también 4×5 y 4×4): agentes de cada equipo, civiles y **un asesino** (el 4×4 no lleva asesino). El equipo que empieza, elegido al azar, tiene un agente más.
- Cada turno, el **jefe de espías** del equipo da **una pista de una palabra y un número**; los agentes eligen cartas hasta agotar los intentos (número + 1; `0` e «ilimitadas» no limitan).
- Carta propia: sigue el turno. Neutra o del rival: el turno pasa (la del rival suma para ellos). **Asesino: pierde el equipo que lo destapa.**
- Gana quien llega a 0 agentes por descubrir, aunque los haya destapado el rival.
- La pista no puede ser una palabra del tablero; si hay reloj y se agota, el turno pasa solo.

Reglas completas y casos límite: [REGLAS.md](REGLAS.md). Para verlo en pantalla: [Recorrido por la app](recorrido.md).

---
← [Recorrido](recorrido.md) · Siguiente: [Diseño →](diseno.md)
