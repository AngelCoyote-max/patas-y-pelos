-- Pedidos independientes del inventario; costos separados de la consulta del vendedor.
create table public.m02_pedidos (
 id uuid primary key, numero bigint generated always as identity unique,
 proveedor_id uuid not null references public.m02_proveedores(id),
 proveedor_nombre text not null, creado_por uuid not null references public.usuarios_administrativos(id),
 creado_en timestamptz not null default now(),
 estado text not null default 'pendiente' check(estado in ('pendiente','parcial','completo','cancelado'))
);
create table public.m02_pedido_detalle (
 pedido_id uuid not null references public.m02_pedidos(id),
 sku text not null references public.m02_existencias(sku),
 cantidad integer not null check(cantidad between 1 and 100000),
 unidad text not null check(unidad in ('g','unidad')),
 factor_envase integer not null check(factor_envase>0),
 primary key(pedido_id,sku)
);
create table public.m02_pedido_costos (
 pedido_id uuid not null, sku text not null,
 costo_centavos integer not null check(costo_centavos>0),
 primary key(pedido_id,sku),
 foreign key(pedido_id,sku) references public.m02_pedido_detalle(pedido_id,sku)
);
alter table public.m02_pedidos enable row level security;
revoke all on public.m02_pedidos from public,anon,authenticated;
grant select on public.m02_pedidos to authenticated;
create policy m02_pedidos_consulta on public.m02_pedidos for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
alter table public.m02_pedido_detalle enable row level security;
revoke all on public.m02_pedido_detalle from public,anon,authenticated;
grant select on public.m02_pedido_detalle to authenticated;
create policy m02_pedido_detalle_consulta on public.m02_pedido_detalle for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
alter table public.m02_pedido_costos enable row level security;
revoke all on public.m02_pedido_costos from public,anon,authenticated;
grant select on public.m02_pedido_costos to authenticated;
create policy m02_pedido_costos_consulta on public.m02_pedido_costos for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin'));
-- Función privilegiada interna: no se conceden escrituras directas sobre pedidos.
create schema if not exists m02_privado;
revoke all on schema m02_privado from public,anon,authenticated;
grant usage on schema m02_privado to authenticated;
create function m02_privado.crear_pedido(p_id uuid,p_proveedor uuid,p_lineas jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare empleado uuid; proveedor text; n bigint; linea record; e record;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol='admin';
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_id is null or p_lineas is null or jsonb_typeof(p_lineas)<>'array' or jsonb_array_length(p_lineas) not between 1 and 100 then raise exception 'Pedido inválido'; end if;
 select nombre into proveedor from public.m02_proveedores where id=p_proveedor and activo for share;
 if proveedor is null then raise exception 'Proveedor no disponible'; end if;
 insert into public.m02_pedidos(id,proveedor_id,proveedor_nombre,creado_por) values(p_id,p_proveedor,proveedor,empleado) returning numero into n;
 for linea in select * from jsonb_to_recordset(p_lineas) as x(sku text,cantidad integer,costo_centavos integer) loop
   select unidad,factor_envase into e from public.m02_existencias where sku=linea.sku;
   if not found then raise exception 'SKU no disponible'; end if;
   insert into public.m02_pedido_detalle values(p_id,linea.sku,linea.cantidad,e.unidad,e.factor_envase);
   insert into public.m02_pedido_costos values(p_id,linea.sku,linea.costo_centavos);
 end loop;
 return n;
end; $$;
revoke all on function m02_privado.crear_pedido(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function m02_privado.crear_pedido(uuid,uuid,jsonb) to authenticated;
create function public.m02_crear_pedido(p_id uuid,p_proveedor uuid,p_lineas jsonb) returns bigint language sql security invoker set search_path='' as $$ select m02_privado.crear_pedido(p_id,p_proveedor,p_lineas); $$;
revoke all on function public.m02_crear_pedido(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.m02_crear_pedido(uuid,uuid,jsonb) to authenticated;
