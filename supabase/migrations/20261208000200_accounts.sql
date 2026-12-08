-- Cuentas de Game Master, invitaciones, ajustes y propietario de las salas (V0.2).
-- Cada fila de accounts guarda el documento en `data`; `email` va aparte para que sea único.
create table if not exists public.accounts (
  id text primary key,
  email text not null unique,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.invites (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null
);

alter table public.rooms add column if not exists owner_id text;
alter table public.rooms add column if not exists phase text not null default 'lobby';
alter table public.rooms add column if not exists players integer not null default 0;
create index if not exists rooms_owner_idx on public.rooms (owner_id);
