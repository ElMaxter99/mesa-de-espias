-- Seguridad: guarda el token de pantalla de una sala, así que nadie accede desde el navegador.
alter table public.pairings enable row level security;
revoke all on public.pairings from anon, authenticated;
grant all on public.pairings to service_role;
