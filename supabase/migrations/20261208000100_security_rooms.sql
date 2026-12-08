-- Seguridad: la tabla guarda las claves de las cartas, así que NADIE accede desde el navegador.
-- Solo el servidor de Next.js, con la clave service_role, puede leer y escribir.
alter table public.rooms enable row level security;
-- Sin políticas = denegar todo a anon y authenticated.
revoke all on public.rooms from anon, authenticated;
grant all on public.rooms to service_role;
revoke execute on function public.rooms_cleanup() from public, anon, authenticated;
grant execute on function public.rooms_cleanup() to service_role;
