-- Las cuentas guardan hashes de contraseña: nadie accede desde el navegador. Solo service_role (servidor de Next.js).
alter table public.accounts enable row level security;
alter table public.invites enable row level security;
alter table public.app_settings enable row level security;
revoke all on public.accounts, public.invites, public.app_settings from anon, authenticated;
grant all on public.accounts, public.invites, public.app_settings to service_role;
