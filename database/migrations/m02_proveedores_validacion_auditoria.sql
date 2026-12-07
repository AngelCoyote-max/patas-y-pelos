-- Normalización y auditoría de proveedores, sin eliminar registros.
alter table public.m02_proveedores add column observaciones text check(length(observaciones)<=1000);
alter table public.m02_proveedores add constraint proveedor_nit_formato check(nit is null or nit ~ '^[0-9]{3,30}$');
alter table public.m02_proveedores add constraint proveedor_tel_formato check(telefono is null or (telefono ~ '^\+?[0-9 ()-]+$' and length(regexp_replace(telefono,'[^0-9]','','g')) between 7 and 15));
alter table public.m02_proveedores add constraint proveedor_email_formato check(email is null or email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$');
grant insert(observaciones),update(observaciones) on public.m02_proveedores to authenticated;
create table public.m02_proveedor_historial(
 id uuid primary key default gen_random_uuid(),
 proveedor_id uuid not null references public.m02_proveedores(id),
 responsable uuid not null references public.usuarios_administrativos(id),
 fecha timestamptz not null default now(),
 accion text not null check(accion in ('alta','edicion','desactivacion','reactivacion')),
 campos text[] not null
);
alter table public.m02_proveedor_historial enable row level security;
revoke all on public.m02_proveedor_historial from public,anon,authenticated;
grant select on public.m02_proveedor_historial to authenticated;
create policy proveedor_historial_admin on public.m02_proveedor_historial for select to authenticated using(exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin'));
-- Normalizar entradas antes de aplicar restricciones e índices únicos.
create function m02_privado.normalizar_proveedor() returns trigger language plpgsql set search_path='' as $$
begin
 new.nombre:=regexp_replace(btrim(new.nombre),'[[:space:]]+',' ','g');
 new.nit:=nullif(btrim(new.nit),'');
 new.contacto:=nullif(btrim(new.contacto),'');
 new.telefono:=nullif(btrim(new.telefono),'');
 new.email:=nullif(lower(btrim(new.email)),'');
 new.direccion:=nullif(btrim(new.direccion),'');
 new.observaciones:=nullif(btrim(new.observaciones),'');
 return new;
end; $$;
create trigger proveedor_normalizar before insert or update on public.m02_proveedores for each row execute function m02_privado.normalizar_proveedor();
-- Guardamos únicamente nombres de campos modificados, no copias de datos personales.
create function m02_privado.auditar_proveedor() returns trigger language plpgsql security definer set search_path='' as $$
declare empleado uuid; evento text; cambios text[];
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol='admin';
 if empleado is null then raise exception 'Administrador activo requerido' using errcode='42501'; end if;
 if tg_op='INSERT' then evento:='alta'; cambios:=array['nombre','nit','contacto','telefono','email','direccion','observaciones','activo'];
 else
 select array_agg(k order by k) into cambios from jsonb_each(to_jsonb(new)) as x(k,v) where v is distinct from (to_jsonb(old)->k);
 if cambios is null then return new; end if;
 evento:=case when new.activo<>old.activo then case when new.activo then 'reactivacion' else 'desactivacion' end else 'edicion' end;
 end if;
 insert into public.m02_proveedor_historial(proveedor_id,responsable,accion,campos) values(new.id,empleado,evento,cambios);
 return new;
end; $$;
create trigger proveedor_auditar after insert or update on public.m02_proveedores for each row execute function m02_privado.auditar_proveedor();
revoke all on function m02_privado.normalizar_proveedor(),m02_privado.auditar_proveedor() from public,anon,authenticated;
