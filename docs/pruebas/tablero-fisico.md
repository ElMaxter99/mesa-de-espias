# Tablero físico (V-49 a V-54)

Se juega con la caja física. La carta clave se lee por foto (en el móvil, sin IA) y la app lleva marcador, turnos y qué carta es qué.

- **Reglas** (`src/lib/rules/reducer.ts`): `Config.physical`, acción `startKey` (valida recuentos con `checkKey`; cartas nombradas por posición `A1…E4` con `positionLabel`). Sin pista escrita: revelar no pide pista.
- **Servidor** (`service.ts`): `startKey` solo el anfitrión; en físico `start` no existe y `restart` («Nueva ronda») vuelve a pedir la carta. La clave se guarda con la sala, como en el modo en pantalla, y la tele nunca la recibe.
- **Interfaz**: `/panel/nueva` (elegir físico, paso Clave con `ClaveFoto` incrustado), `src/components/fisico.tsx` (móvil del GM y tele).
- **Pruebas**: `tests/fisico.test.ts` (9, reglas y sala) y `scripts/prueba-fisico.mjs` (navegador contra `next start` con la API real; evidencias en `docs/evidencias/tablero-fisico/`).

## Prueba real
```bash
npm run build
SESSION_SECRET=$(openssl rand -base64 24) ALLOW_MEMORY_STORE=true PORT=3056 npx next start -p 3056 &
BASE=http://localhost:3056 node scripts/prueba-fisico.mjs
```

## No probado
- iPhone real con cámara en vivo en este flujo (la foto real se sube por el selector de archivos).
- Salas con Supabase real (la prueba usa el almacén en memoria).
- Varios jugadores a la vez en físico; el GM entra como «Agente» de un equipo (el formulario de entrada no se ha adaptado).
- Leer el tablero de imágenes por foto: otra fase, aún sin hacer.
