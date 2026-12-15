-- Proveedor estable, contactos independientes y ofertas por presentación.
alter table public.m02_proveedores add column tipo text not null default 'distribuidor' check(tipo in ('fabricante','distribuidor','independiente'));
grant insert(tipo),update(tipo) on public.m02_proveedores to authenticated;
create table public.m02_proveedor_contactos(
 id uuid primary key default gen_random_uuid(), proveedor_id uuid not null references public.m02_proveedores(id),
 nombre text not null check(length(btrim(nombre)) between 1 and 150), telefono text check(telefono is null or (telefono ~ '^\+?[0-9 ()-]+$' and length(regexp_replace(telefono,'[^0-9]','','g')) between 7 and 15)),
 zona text check(length(zona)<=150), activo boolean not null default true, creado_en timestamptz not null default now());
create table public.m02_proveedor_visitas(
 proveedor_id uuid primary key references public.m02_proveedores(id),
 dias smallint[] not null default '{}' check(dias <@ array[1,2,3,4,5,6,7]::smallint[] and array_position(dias,null) is null),
 frecuencia text not null default 'variable' check(frecuencia in ('semanal','quincenal','mensual','variable','solicitud')),
 horario text check(length(horario)<=150), modalidad text not null default 'presencial' check(modalidad in ('presencial','whatsapp','llamada','mixta')),
 check(frecuencia in ('variable','solicitud') or cardinality(dias)>0));
create table public.m02_proveedor_ofertas(
 proveedor_id uuid not null references public.m02_proveedores(id), sku text not null references public.catalogo_preparacion(sku),
 costo_centavos integer not null check(costo_centavos between 1 and 100000000), motivo text check(length(motivo)<=500),
 activo boolean not null default true, primary key(proveedor_id,sku));
create table public.m02_proveedor_precios_historial(
 id uuid primary key default gen_random_uuid(), proveedor_id uuid not null, sku text not null,
 anterior_centavos integer, nuevo_centavos integer not null, motivo text,
 responsable uuid not null references public.usuarios_administrativos(id), fecha timestamptz not null default now(),
 foreign key(proveedor_id,sku) references public.m02_proveedor_ofertas(proveedor_id,sku));
create table public.m02_proveedor_marcas(
 proveedor_id uuid not null references public.m02_proveedores(id), marca text not null check(length(btrim(marca)) between 1 and 100), primary key(proveedor_id,marca));
-- RLS y permisos por columna: sin eliminación de contactos ni ofertas.
do $$ declare t text; begin
 foreach t in array array['m02_proveedor_contactos','m02_proveedor_visitas','m02_proveedor_ofertas','m02_proveedor_precios_historial','m02_proveedor_marcas'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy admin_lectura on public.%I for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol=''admin''))',t);
 if t <> 'm02_proveedor_precios_historial' then
 execute format('create policy admin_alta on public.%I for insert to authenticated with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol=''admin''))',t);
 execute format('create policy admin_edicion on public.%I for update to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol=''admin'')) with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol=''admin''))',t);
 end if;
 end loop;
end $$;
grant insert(proveedor_id,nombre,telefono,zona),update(nombre,telefono,zona,activo) on public.m02_proveedor_contactos to authenticated;
grant insert(proveedor_id,dias,frecuencia,horario,modalidad),update(dias,frecuencia,horario,modalidad) on public.m02_proveedor_visitas to authenticated;
grant insert(proveedor_id,sku,costo_centavos,motivo),update(costo_centavos,motivo,activo) on public.m02_proveedor_ofertas to authenticated;
grant insert(proveedor_id,marca) on public.m02_proveedor_marcas to authenticated;
-- El costo histórico se conserva en la misma transacción.
create function m02_privado.auditar_costo_proveedor() returns trigger language plpgsql security definer set search_path='' as $$
declare empleado uuid; anterior integer;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol='admin';
 if empleado is null then raise exception 'Administrador activo requerido' using errcode='42501'; end if;
 if tg_op='UPDATE' then
 if new.costo_centavos=old.costo_centavos then return new; end if;
 anterior:=old.costo_centavos;
 end if;
 insert into public.m02_proveedor_precios_historial(proveedor_id,sku,anterior_centavos,nuevo_centavos,motivo,responsable) values(new.proveedor_id,new.sku,anterior,new.costo_centavos,new.motivo,empleado);
 return new;
end $$;
create trigger proveedor_costo_auditoria after insert or update on public.m02_proveedor_ofertas for each row execute function m02_privado.auditar_costo_proveedor();
revoke all on function m02_privado.auditar_costo_proveedor() from public,anon,authenticated;
