-- Salas de «Mesa de espías». Un documento JSON por sala, con control de versión optimista.
-- La lógica de reglas vive en TypeScript (src/lib/rules) y se aplica en el servidor; la base solo guarda el estado.
create table if not exists public.rooms (
  code text primary key check (code ~ '^[A-Z0-9]{4}$'),
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

create index if not exists rooms_updated_at_idx on public.rooms (updated_at);

-- Limpieza de salas abandonadas (más de 24 h sin cambios). Llámala desde un cron o a mano.
create or replace function public.rooms_cleanup() returns integer
language sql as $$
  with d as (delete from public.rooms where updated_at < now() - interval '24 hours' returning 1)
  select count(*)::integer from d;
$$;
