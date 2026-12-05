-- Recepciones inmutables y autorización atómica; bloquear por pedido antes de sumar.
create table public.m02_recepciones (
 id uuid primary key,
 pedido_id uuid not null references public.m02_pedidos(id),
 recibido_por uuid not null references public.usuarios_administrativos(id),
 recibido_en timestamptz not null default now(),
 estado text not null default 'pendiente' check(estado in ('pendiente','autorizada','rechazada')),
 resuelto_por uuid references public.usuarios_administrativos(id),
 resuelto_en timestamptz,
 unique(id,pedido_id)
);
create table public.m02_recepcion_detalle (
 recepcion_id uuid not null, pedido_id uuid not null, sku text not null,
 cantidad integer not null check(cantidad>0),
 primary key(recepcion_id,sku),
 foreign key(recepcion_id,pedido_id) references public.m02_recepciones(id,pedido_id),
 foreign key(pedido_id,sku) references public.m02_pedido_detalle(pedido_id,sku)
);
create table public.m02_movimientos_stock (
 recepcion_id uuid not null, sku text not null,
 envases integer not null check(envases>0),
 cerrados_antes integer not null, cerrados_despues integer not null,
 responsable uuid not null references public.usuarios_administrativos(id),
 fecha timestamptz not null default now(),
 primary key(recepcion_id,sku),
 foreign key(recepcion_id,sku) references public.m02_recepcion_detalle(recepcion_id,sku)
);
alter table public.m02_recepciones enable row level security;
revoke all on public.m02_recepciones from public,anon,authenticated;
grant select on public.m02_recepciones to authenticated;
create policy m02_recepciones_consulta on public.m02_recepciones for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
alter table public.m02_recepcion_detalle enable row level security;
revoke all on public.m02_recepcion_detalle from public,anon,authenticated;
grant select on public.m02_recepcion_detalle to authenticated;
create policy m02_recepcion_detalle_consulta on public.m02_recepcion_detalle for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
alter table public.m02_movimientos_stock enable row level security;
revoke all on public.m02_movimientos_stock from public,anon,authenticated;
grant select on public.m02_movimientos_stock to authenticated;
create policy m02_movimientos_stock_consulta on public.m02_movimientos_stock for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
create function m02_privado.registrar_recepcion(p_id uuid,p_pedido uuid,p_lineas jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare empleado uuid; estado_p text; l record; solicitado integer; reservado bigint;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol in ('admin','vendedor');
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_id is null or p_lineas is null or jsonb_typeof(p_lineas)<>'array' or jsonb_array_length(p_lineas) not between 1 and 100 then raise exception 'Recepción inválida'; end if;
 select estado into estado_p from public.m02_pedidos where id=p_pedido for update;
 if estado_p is null then raise exception 'Pedido inexistente'; end if;
 if exists(select 1 from public.m02_recepciones where id=p_id and pedido_id=p_pedido and recibido_por=empleado) then return p_id; end if;
 if estado_p not in ('pendiente','parcial') then raise exception 'Pedido no admite recepciones'; end if;
 insert into public.m02_recepciones(id,pedido_id,recibido_por) values(p_id,p_pedido,empleado);
 for l in select * from jsonb_to_recordset(p_lineas) as x(sku text,cantidad integer) loop
   select cantidad into solicitado from public.m02_pedido_detalle where pedido_id=p_pedido and sku=l.sku;
   if solicitado is null or l.cantidad is null or l.cantidad<=0 then raise exception 'SKU o cantidad inválida'; end if;
   select coalesce(sum(d.cantidad),0) into reservado from public.m02_recepcion_detalle d join public.m02_recepciones r on r.id=d.recepcion_id where d.pedido_id=p_pedido and d.sku=l.sku and r.estado in ('pendiente','autorizada');
   if reservado+l.cantidad>solicitado then raise exception 'Cantidad superior a la pendiente: %',l.sku; end if;
   insert into public.m02_recepcion_detalle values(p_id,p_pedido,l.sku,l.cantidad);
 end loop;
 return p_id;
end; $$;
create function m02_privado.resolver_recepcion(p_id uuid,p_autorizar boolean) returns text language plpgsql security definer set search_path='' as $$
declare empleado uuid; pedido uuid; estado_r text; l record; antes integer; nuevo_estado text;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol='admin';
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_autorizar is null then raise exception 'Decisión inválida'; end if;
 select pedido_id into pedido from public.m02_recepciones where id=p_id;
 if pedido is null then raise exception 'Recepción inexistente'; end if;
 perform 1 from public.m02_pedidos where id=pedido for update;
 select estado into estado_r from public.m02_recepciones where id=p_id for update;
 if estado_r<>'pendiente' then
   if (p_autorizar and estado_r='autorizada') or (not p_autorizar and estado_r='rechazada') then return estado_r; end if;
   raise exception 'Recepción ya resuelta';
 end if;
 if not p_autorizar then
   update public.m02_recepciones set estado='rechazada',resuelto_por=empleado,resuelto_en=now() where id=p_id;
   return 'rechazada';
 end if;
 if exists(select 1 from public.m02_pedidos where id=pedido and estado not in ('pendiente','parcial')) then raise exception 'Pedido no admite ingresos'; end if;
 -- Orden fijo de SKU evita bloqueos cruzados entre pedidos.
 for l in select d.sku,d.cantidad,p.factor_envase,p.unidad from public.m02_recepcion_detalle d join public.m02_pedido_detalle p on p.pedido_id=d.pedido_id and p.sku=d.sku where d.recepcion_id=p_id order by d.sku loop
   select cerrados into antes from public.m02_existencias where sku=l.sku and factor_envase=l.factor_envase and unidad=l.unidad for update;
   if not found then raise exception 'Presentación cambió: %',l.sku; end if;
   update public.m02_existencias set cerrados=cerrados+l.cantidad where sku=l.sku;
   insert into public.m02_movimientos_stock(recepcion_id,sku,envases,cerrados_antes,cerrados_despues,responsable) values(p_id,l.sku,l.cantidad,antes,antes+l.cantidad,empleado);
 end loop;
 update public.m02_recepciones set estado='autorizada',resuelto_por=empleado,resuelto_en=now() where id=p_id;
 select case when exists(select 1 from public.m02_pedido_detalle d where d.pedido_id=pedido and d.cantidad>(select coalesce(sum(x.cantidad),0) from public.m02_recepcion_detalle x join public.m02_recepciones r on r.id=x.recepcion_id where x.pedido_id=pedido and x.sku=d.sku and r.estado='autorizada')) then 'parcial' else 'completo' end into nuevo_estado;
 update public.m02_pedidos set estado=nuevo_estado where id=pedido;
 return 'autorizada';
end; $$;
revoke all on function m02_privado.registrar_recepcion(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function m02_privado.registrar_recepcion(uuid,uuid,jsonb) to authenticated;
create function public.m02_registrar_recepcion(p_id uuid,p_pedido uuid,p_lineas jsonb) returns uuid language sql security invoker set search_path='' as $$ select m02_privado.registrar_recepcion(p_id,p_pedido,p_lineas); $$;
revoke all on function public.m02_registrar_recepcion(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.m02_registrar_recepcion(uuid,uuid,jsonb) to authenticated;
revoke all on function m02_privado.resolver_recepcion(uuid,boolean) from public,anon,authenticated;
grant execute on function m02_privado.resolver_recepcion(uuid,boolean) to authenticated;
create function public.m02_resolver_recepcion(p_id uuid,p_autorizar boolean) returns text language sql security invoker set search_path='' as $$ select m02_privado.resolver_recepcion(p_id,p_autorizar); $$;
revoke all on function public.m02_resolver_recepcion(uuid,boolean) from public,anon,authenticated;
grant execute on function public.m02_resolver_recepcion(uuid,boolean) to authenticated;
