-- Directorio de proveedores: conservar referencias históricas mediante baja lógica.
create table public.m02_proveedores (
 id uuid primary key default gen_random_uuid(),
 nombre text not null check(length(btrim(nombre)) between 1 and 150),
 nit text check(nit is null or length(nit) between 1 and 30),
 contacto text check(contacto is null or length(contacto)<=150),
 telefono text check(telefono is null or length(telefono)<=40),
 email text check(email is null or length(email)<=254),
 direccion text check(direccion is null or length(direccion)<=250),
 activo boolean not null default true,
 creado_en timestamptz not null default now()
);
create unique index m02_proveedores_nombre_unico on public.m02_proveedores(lower(btrim(nombre)));
create unique index m02_proveedores_nit_unico on public.m02_proveedores(btrim(nit)) where nit is not null;
alter table public.m02_proveedores enable row level security;
revoke all on public.m02_proveedores from public,anon,authenticated;
grant select on public.m02_proveedores to authenticated;
grant insert(nombre,nit,contacto,telefono,email,direccion) on public.m02_proveedores to authenticated;
grant update(nombre,nit,contacto,telefono,email,direccion,activo) on public.m02_proveedores to authenticated;
create policy m02_proveedor_consulta on public.m02_proveedores for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin'));
create policy m02_proveedor_alta on public.m02_proveedores for insert to authenticated with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin'));
create policy m02_proveedor_edicion on public.m02_proveedores for update to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin')) with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin'));
