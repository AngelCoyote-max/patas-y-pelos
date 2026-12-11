-- Archivo de proveedores sin pérdida de relaciones históricas.
alter table public.m02_proveedores add column archivado boolean not null default false;
alter table public.m02_proveedores add constraint proveedor_archivo_estado check(not archivado or not activo);
grant update(archivado) on public.m02_proveedores to authenticated;
-- Las ofertas nuevas no generan existencias ni productos comerciales automáticamente.
create table public.m02_proveedor_ofertas_nuevas(
 id uuid primary key default gen_random_uuid(),
 proveedor_id uuid not null references public.m02_proveedores(id),
 nombre text not null check(length(btrim(nombre)) between 1 and 150),
 marca text not null check(length(btrim(marca)) between 1 and 100),
 categoria text not null check(categoria in ('seco_perro','seco_gato','humedo_perro','humedo_gato','arena','snack','accesorio')),
 etapa text check(etapa in ('cachorro','adulto','senior','todas')),
 tamano text check(tamano in ('pequena','mediana','grande','todas')),
 condicion text check(condicion in ('regular','castrado','otra')),
 variante text check(length(variante)<=150),
 presentacion text not null check(length(btrim(presentacion)) between 1 and 100),
 costo_centavos integer not null check(costo_centavos between 1 and 100000000),
 motivo text check(length(motivo)<=500),
 activo boolean not null default true,
 check(categoria in ('seco_perro','seco_gato','humedo_perro','humedo_gato','snack') or (etapa is null and tamano is null and condicion is null)),
 check(categoria not in ('seco_gato','humedo_gato') or tamano is null)
);
create unique index proveedor_oferta_nueva_unica on public.m02_proveedor_ofertas_nuevas(proveedor_id,lower(btrim(nombre)),lower(btrim(marca)),categoria,coalesce(etapa,''),coalesce(tamano,''),coalesce(condicion,''),lower(coalesce(btrim(variante),'')),lower(btrim(presentacion)));
create table public.m02_proveedor_ofertas_nuevas_historial(
 id uuid primary key default gen_random_uuid(), oferta_id uuid not null references public.m02_proveedor_ofertas_nuevas(id),
 anterior_centavos integer, nuevo_centavos integer not null, motivo text,
 responsable uuid not null references public.usuarios_administrativos(id), fecha timestamptz not null default now());
do $$ declare t text; begin
 foreach t in array array['m02_proveedor_ofertas_nuevas','m02_proveedor_ofertas_nuevas_historial'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy admin_lectura on public.%I for select to authenticated using(exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol=''admin''))',t);
 end loop;
end $$;
create policy admin_alta on public.m02_proveedor_ofertas_nuevas for insert to authenticated with check(exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') and exists(select 1 from public.m02_proveedores p where p.id=proveedor_id and not p.archivado));
create policy admin_edicion on public.m02_proveedor_ofertas_nuevas for update to authenticated using(exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') and exists(select 1 from public.m02_proveedores p where p.id=proveedor_id and not p.archivado)) with check(exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') and exists(select 1 from public.m02_proveedores p where p.id=proveedor_id and not p.archivado));
grant insert(proveedor_id,nombre,marca,categoria,etapa,tamano,condicion,variante,presentacion,costo_centavos,motivo),update(costo_centavos,motivo,activo) on public.m02_proveedor_ofertas_nuevas to authenticated;
create function m02_privado.auditar_oferta_nueva() returns trigger language plpgsql security definer set search_path='' as $$
declare empleado uuid; anterior integer;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol='admin';
 if empleado is null then raise exception 'Administrador activo requerido' using errcode='42501'; end if;
 if tg_op='UPDATE' then if new.costo_centavos=old.costo_centavos then return new; end if; anterior:=old.costo_centavos; end if;
 insert into public.m02_proveedor_ofertas_nuevas_historial(oferta_id,anterior_centavos,nuevo_centavos,motivo,responsable) values(new.id,anterior,new.costo_centavos,new.motivo,empleado);
 return new;
end $$;
create trigger oferta_nueva_auditoria after insert or update on public.m02_proveedor_ofertas_nuevas for each row execute function m02_privado.auditar_oferta_nueva();
revoke all on function m02_privado.auditar_oferta_nueva() from public,anon,authenticated;
