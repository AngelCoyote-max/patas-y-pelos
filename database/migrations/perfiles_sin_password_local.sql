-- Los perfiles nuevos delegan la autenticación exclusivamente a Supabase Auth.
alter table public.usuarios_administrativos alter column password_hash drop not null;
-- Las cuentas se vinculan administrativamente fuera del repositorio.
