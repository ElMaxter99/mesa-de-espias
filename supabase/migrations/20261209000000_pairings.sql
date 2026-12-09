-- Vinculación de teles (V0.4): la tele crea un código corto, el Game Master lo liga a una de sus salas
-- y la tele recoge su token de pantalla una sola vez. Caduca a los 10 minutos.
create table if not exists public.pairings (
  code text primary key check (code ~ '^[A-Z0-9]{4}$'),
  data jsonb not null,
  expires_at timestamptz not null
);
create index if not exists pairings_expires_idx on public.pairings (expires_at);
