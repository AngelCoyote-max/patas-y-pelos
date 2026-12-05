-- Historial inmutable de apertura de envases.
create table public.m02_fraccionamientos (
 id uuid primary key,
 sku text not null references public.m02_existencias(sku),
 responsable uuid not null references public.usuarios_administrativos(id),
 fecha timestamptz not null default now(),
 envases integer not null check(envases>0),
 factor_envase integer not null check(factor_envase>0),
 unidad text not null,
 cerrados_antes integer not null,
 cerrados_despues integer not null,
 sueltos_antes integer not null,
 sueltos_despues integer not null,
 check(cerrados_despues>=0 and cerrados_antes-cerrados_despues=envases),
 check(sueltos_antes>=0 and sueltos_despues::bigint-sueltos_antes=envases::bigint*factor_envase)
);
alter table public.m02_fraccionamientos enable row level security;
revoke all on public.m02_fraccionamientos from public,anon,authenticated;
grant select on public.m02_fraccionamientos to authenticated;
create policy m02_fraccionamientos_lectura on public.m02_fraccionamientos for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
-- Bloquea el SKU mientras transforma envases en unidades sueltas.
create function m02_privado.fraccionar(p_id uuid,p_sku text,p_envases integer) returns uuid language plpgsql security definer set search_path='' as $$
declare empleado uuid; e public.m02_existencias%rowtype; anterior public.m02_fraccionamientos%rowtype; nuevo bigint;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol in ('admin','vendedor');
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_id is null or p_sku is null or p_envases is null or p_envases not between 1 and 100000 then raise exception 'Cantidad inválida'; end if;
 select * into e from public.m02_existencias where sku=p_sku for update;
 if not found then raise exception 'Producto inexistente'; end if;
 select * into anterior from public.m02_fraccionamientos where id=p_id;
 if found then
  if anterior.sku=p_sku and anterior.responsable=empleado and anterior.envases=p_envases then return p_id; end if;
  raise exception 'Referencia en conflicto';
 end if;
 if e.precio_fraccion_centavos is null then raise exception 'Producto sin modalidad individual'; end if;
 if e.cerrados<p_envases then raise exception 'Envases insuficientes'; end if;
 nuevo:=e.sueltos::bigint+p_envases::bigint*e.factor_envase;
 if nuevo>2147483647 then raise exception 'Stock fuera de rango'; end if;
 update public.m02_existencias set cerrados=e.cerrados-p_envases,sueltos=nuevo::integer where sku=p_sku;
 insert into public.m02_fraccionamientos(id,sku,responsable,envases,factor_envase,unidad,cerrados_antes,cerrados_despues,sueltos_antes,sueltos_despues)
 values(p_id,p_sku,empleado,p_envases,e.factor_envase,e.unidad,e.cerrados,e.cerrados-p_envases,e.sueltos,nuevo::integer);
 return p_id;
end; $$;
revoke all on function m02_privado.fraccionar(uuid,text,integer) from public,anon,authenticated;
grant execute on function m02_privado.fraccionar(uuid,text,integer) to authenticated;
create function public.m02_fraccionar(p_id uuid,p_sku text,p_envases integer) returns uuid language sql security invoker set search_path='' as $$ select m02_privado.fraccionar(p_id,p_sku,p_envases); $$;
revoke all on function public.m02_fraccionar(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.m02_fraccionar(uuid,text,integer) to authenticated;