# Mesa de espías · guía para Claude

Acompañante no oficial de tele para juegos de mesa de espías. Next.js 16 (front+back), TypeScript estricto, Zod, Supabase. Idioma: español. Lee README y `docs/REGLAS.md`.

- Reglas solo en `src/lib/rules` (puras, testeadas); el servidor las aplica y filtra qué ve cada visor. **Nunca envíes la clave a la tele ni a agentes.**
- Migraciones inmutables: crea otra (`…_nombre.sql` + `…_security_nombre.sql`).
- Sin copiar listas de palabras, cartas ni arte de juegos comerciales; personajes sin parecido a existentes.
- Solo servicios gratuitos; nada de pago automático; secretos jamás en repo/chat.
- Diseño primero: lienzo aprobado; no cambies flujos sin diseño.
- `npm run check && npm run build && npm run scan:secrets` antes de dar algo por terminado. No crear PR si no te lo piden; no desplegar sin permiso.
