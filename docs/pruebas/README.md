# Pruebas reales

## Mapa del sistema

```
Navegador (tele / móvil / panel) ──fetch──▶ Next.js /api/*  ──▶ service.ts ──▶ reducer (reglas puras)
                                              │                    │
                                              ├─ auth.ts (scrypt + cookie firmada)   └▶ Store
                                              └─ accounts.ts (registro, admin)          ├─ memoria (dev y esta prueba)
                                                                                         └─ Supabase (service_role, RLS deny-all)
```

## Qué se probó de verdad y cómo

| Qué | Cómo | Evidencia |
|---|---|---|
| Reglas, cuentas, límites, regla de anfitrión | Vitest (51 tests) | `npm test` |
| API completa con sesiones y permisos | `scripts/prueba-http.mjs` contra `next start` (build de producción, 26 comprobaciones) | [prueba-http.txt](../evidencias/prueba-http.txt) |
| Interfaz | `scripts/prueba-navegador.mjs` (Chromium real): registro, asistente, sala creada, tele, panel, admin | capturas `docs/evidencias/*.png` |
| Migraciones | `npm run db:migrate` contra PostgreSQL 16.15 local, base vacía, repetido | [db-migrate.txt](../evidencias/db-migrate.txt) |

## Mocks y límites declarados

- **Almacén en memoria** en lugar de Supabase (`ALLOW_MEMORY_STORE=true`) en las pruebas HTTP y de navegador.
- En Postgres local se crearon a mano los roles `anon`, `authenticated` y `service_role` para imitar Supabase.
- **No probado**: el almacén Supabase (`supabase-store.ts`) contra un proyecto real; Realtime; Vercel; varias instancias (el límite de peticiones es por proceso); el envío de contraseñas olvidadas (no existe); móviles físicos.

## Cómo repetirlo en tu máquina

```bash
npm run build
ALLOW_MEMORY_STORE=true SUPERADMIN_EMAIL=root@casa.test SESSION_SECRET=prueba PORT=3111 npm run start &
BASE=http://localhost:3111 SUPERADMIN_EMAIL=root@casa.test node scripts/prueba-http.mjs
BASE=http://localhost:3111 node scripts/prueba-navegador.mjs   # necesita playwright instalado
```
Con Supabase real: pon `SUPABASE_DB_URL`, `npm run db:migrate`, y arranca con las variables de Supabase en lugar de `ALLOW_MEMORY_STORE`.
