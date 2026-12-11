-- Caja física compartida: importes enteros en centavos.
create table public.m02_cajas (
 id uuid primary key,
 apertura_por uuid not null references public.usuarios_administrativos(id),
 apertura_en timestamptz not null default now(),
 fondo_centavos bigint not null check(fondo_centavos between 0 and 100000000),
 cierre_por uuid references public.usuarios_administrativos(id),
 cierre_en timestamptz,
 contado_centavos bigint check(contado_centavos between 0 and 1000000000),
 esperado_cierre_centavos bigint,
 check ((cierre_en is null and cierre_por is null and contado_centavos is null and esperado_cierre_centavos is null) or
 (cierre_en is not null and cierre_por is not null and contado_centavos is not null and esperado_cierre_centavos is not null))
);
create unique index m02_una_caja_abierta on public.m02_cajas ((true)) where cierre_en is null;
create table public.m02_ventas (
 id uuid primary key,
 caja_id uuid not null references public.m02_cajas(id),
 vendedor_id uuid not null references public.usuarios_administrativos(id),
 fecha timestamptz not null default now(),
 metodo text not null check(metodo in ('efectivo','qr')),
 total_centavos bigint not null check(total_centavos>0),
 solicitud jsonb not null
);
create table public.m02_venta_detalle (
 venta_id uuid not null references public.m02_ventas(id),
 sku text not null references public.m02_existencias(sku),
 modo text not null check(modo in ('fraccion','cerrado')),
 cantidad integer not null check(cantidad>0),
 unidad text not null,
 factor_envase integer not null check(factor_envase>0),
 precio_centavos integer not null check(precio_centavos>0),
 subtotal_centavos bigint not null check(subtotal_centavos>0),
 primary key(venta_id,sku,modo)
);
create table public.m02_caja_movimientos (
 id uuid primary key,
 caja_id uuid not null references public.m02_cajas(id),
 responsable uuid not null references public.usuarios_administrativos(id),
 fecha timestamptz not null default now(),
 tipo text not null check(tipo in ('venta','pago_proveedor')),
 metodo text not null check(metodo in ('efectivo','qr')),
 importe_centavos bigint not null check(importe_centavos>0),
 venta_id uuid unique references public.m02_ventas(id),
 check((tipo='venta' and venta_id is not null) or (tipo='pago_proveedor' and venta_id is null))
);
alter table public.m02_cajas enable row level security;
alter table public.m02_ventas enable row level security;
alter table public.m02_venta_detalle enable row level security;
alter table public.m02_caja_movimientos enable row level security;
revoke all on public.m02_cajas,public.m02_ventas,public.m02_venta_detalle,public.m02_caja_movimientos from public,anon,authenticated;
grant select on public.m02_cajas,public.m02_ventas,public.m02_venta_detalle,public.m02_caja_movimientos to authenticated;
create policy m02_caja_lectura on public.m02_cajas for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and (u.rol='admin' or (u.rol='vendedor' and (cierre_en is null or apertura_por=u.id or cierre_por=u.id)))));
create policy m02_venta_lectura on public.m02_ventas for select to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and (u.rol='admin' or (u.rol='vendedor' and vendedor_id=u.id))));
create policy m02_detalle_venta_lectura on public.m02_venta_detalle for select to authenticated using (exists(select 1 from public.m02_ventas v where v.id=venta_id));
create policy m02_mov_caja_lectura on public.m02_caja_movimientos for select to authenticated using (exists(select 1 from public.m02_cajas c where c.id=caja_id));
-- El saldo se calcula desde el libro de movimientos; QR no entra al efectivo.
create view public.m02_resumen_caja with (security_invoker=true) as
select c.*, coalesce(sum(m.importe_centavos) filter(where m.tipo='venta' and m.metodo='efectivo'),0)::bigint as ventas_efectivo,
coalesce(sum(m.importe_centavos) filter(where m.tipo='venta' and m.metodo='qr'),0)::bigint as ventas_qr,
coalesce(sum(m.importe_centavos) filter(where m.tipo='pago_proveedor' and m.metodo='efectivo'),0)::bigint as egresos_efectivo,
(c.fondo_centavos+coalesce(sum(case when m.metodo='efectivo' then case when m.tipo='venta' then m.importe_centavos else -m.importe_centavos end else 0 end),0))::bigint as saldo_centavos
from public.m02_cajas c left join public.m02_caja_movimientos m on m.caja_id=c.id group by c.id;
revoke all on public.m02_resumen_caja from public,anon,authenticated;
grant select on public.m02_resumen_caja to authenticated;
create function m02_privado.abrir_caja(p_id uuid,p_fondo bigint) returns uuid language plpgsql security definer set search_path='' as $$
declare empleado uuid;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol in ('admin','vendedor');
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_id is null or p_fondo is null or p_fondo not between 0 and 100000000 then raise exception 'Fondo inválido'; end if;
 if exists(select 1 from public.m02_cajas where id=p_id and apertura_por=empleado and fondo_centavos=p_fondo) then return p_id; end if;
 insert into public.m02_cajas(id,apertura_por,fondo_centavos) values(p_id,empleado,p_fondo);
 return p_id;
end; $$;
create function m02_privado.cerrar_caja(p_id uuid,p_contado bigint) returns bigint language plpgsql security definer set search_path='' as $$
declare empleado uuid; c public.m02_cajas%rowtype; saldo bigint;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol in ('admin','vendedor');
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_contado is null or p_contado not between 0 and 1000000000 then raise exception 'Arqueo inválido'; end if;
 select * into c from public.m02_cajas where id=p_id for update;
 if not found then raise exception 'Caja inexistente'; end if;
 if c.cierre_en is not null then
 if c.cierre_por=empleado and c.contado_centavos=p_contado then return c.contado_centavos-c.esperado_cierre_centavos; end if;
 raise exception 'Caja ya cerrada'; end if;
 select c.fondo_centavos+coalesce(sum(case when metodo='efectivo' then case when tipo='venta' then importe_centavos else -importe_centavos end else 0 end),0) into saldo from public.m02_caja_movimientos where caja_id=p_id;
 update public.m02_cajas set cierre_por=empleado,cierre_en=now(),contado_centavos=p_contado,esperado_cierre_centavos=saldo where id=p_id;
 return p_contado-saldo;
end; $$;
-- Venta atómica: bloquea caja y SKU, valida precio y cantidad, registra ingreso.
create function m02_privado.confirmar_venta(p_id uuid,p_caja uuid,p_metodo text,p_lineas jsonb,p_total bigint) returns bigint language plpgsql security definer set search_path='' as $$
declare empleado uuid; existente public.m02_ventas%rowtype; c public.m02_cajas%rowtype; l record; e public.m02_existencias%rowtype; precio integer; parcial bigint; total bigint:=0;
begin
 select id into empleado from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol in ('admin','vendedor');
 if empleado is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_id is null or p_caja is null or p_metodo is null or p_metodo not in ('efectivo','qr') or p_total is null or p_total<=0 or p_lineas is null or jsonb_typeof(p_lineas)<>'array' or jsonb_array_length(p_lineas) not between 1 and 100 then raise exception 'Venta inválida'; end if;
 select * into c from public.m02_cajas where id=p_caja for update;
 if not found then raise exception 'Caja inexistente'; end if;
 select * into existente from public.m02_ventas where id=p_id;
 if found then
 if existente.vendedor_id=empleado and existente.caja_id=p_caja and existente.metodo=p_metodo and existente.solicitud=p_lineas and existente.total_centavos=p_total then return existente.total_centavos; end if;
 raise exception 'Identificador de venta en conflicto'; end if;
 if c.cierre_en is not null then raise exception 'Caja cerrada'; end if;
 insert into public.m02_ventas(id,caja_id,vendedor_id,metodo,total_centavos,solicitud) values(p_id,p_caja,empleado,p_metodo,p_total,p_lineas);
 for l in select * from jsonb_to_recordset(p_lineas) as x(sku text,modo text,cantidad integer,precio_centavos integer) order by sku,modo loop
 select * into e from public.m02_existencias where sku=l.sku for update;
 if not found or l.cantidad is null or l.cantidad<=0 or l.modo is null or l.modo not in ('fraccion','cerrado') then raise exception 'Línea inválida'; end if;
 precio:=case when l.modo='cerrado' then e.precio_cerrado_centavos else e.precio_fraccion_centavos end;
 if precio is null or l.precio_centavos is distinct from precio then raise exception 'Precio cambió o modalidad no habilitada: %',l.sku; end if;
 if l.modo='cerrado' then
 if e.cerrados<l.cantidad then raise exception 'Envases insuficientes: %',l.sku; end if;
 update public.m02_existencias set cerrados=cerrados-l.cantidad where sku=l.sku;
 parcial:=l.cantidad::bigint*precio;
 else
 if e.sueltos<l.cantidad then raise exception 'Stock suelto insuficiente: %',l.sku; end if;
 update public.m02_existencias set sueltos=sueltos-l.cantidad where sku=l.sku;
 parcial:=round(l.cantidad::numeric*precio/(case when e.unidad='g' then 1000 else 1 end))::bigint;
 end if;
 if parcial<=0 then raise exception 'Importe inferior a un centavo'; end if;
 insert into public.m02_venta_detalle values(p_id,l.sku,l.modo,l.cantidad,e.unidad,e.factor_envase,precio,parcial);
 total:=total+parcial;
 end loop;
 if total<>p_total then raise exception 'Total actualizado, revisa el pedido'; end if;
 insert into public.m02_caja_movimientos(id,caja_id,responsable,tipo,metodo,importe_centavos,venta_id) values(p_id,p_caja,empleado,'venta',p_metodo,total,p_id);
 return total;
end; $$;
revoke all on function m02_privado.abrir_caja(uuid,bigint) from public,anon,authenticated;
grant execute on function m02_privado.abrir_caja(uuid,bigint) to authenticated;
create function public.m02_abrir_caja(p_id uuid,p_fondo bigint) returns uuid language sql security invoker set search_path='' as $$ select m02_privado.abrir_caja(p_id,p_fondo); $$;
revoke all on function public.m02_abrir_caja(uuid,bigint) from public,anon,authenticated;
grant execute on function public.m02_abrir_caja(uuid,bigint) to authenticated;
revoke all on function m02_privado.cerrar_caja(uuid,bigint) from public,anon,authenticated;
grant execute on function m02_privado.cerrar_caja(uuid,bigint) to authenticated;
create function public.m02_cerrar_caja(p_id uuid,p_contado bigint) returns bigint language sql security invoker set search_path='' as $$ select m02_privado.cerrar_caja(p_id,p_contado); $$;
revoke all on function public.m02_cerrar_caja(uuid,bigint) from public,anon,authenticated;
grant execute on function public.m02_cerrar_caja(uuid,bigint) to authenticated;
revoke all on function m02_privado.confirmar_venta(uuid,uuid,text,jsonb,bigint) from public,anon,authenticated;
grant execute on function m02_privado.confirmar_venta(uuid,uuid,text,jsonb,bigint) to authenticated;
create function public.m02_confirmar_venta(p_id uuid,p_caja uuid,p_metodo text,p_lineas jsonb,p_total bigint) returns bigint language sql security invoker set search_path='' as $$ select m02_privado.confirmar_venta(p_id,p_caja,p_metodo,p_lineas,p_total); $$;
revoke all on function public.m02_confirmar_venta(uuid,uuid,text,jsonb,bigint) from public,anon,authenticated;
grant execute on function public.m02_confirmar_venta(uuid,uuid,text,jsonb,bigint) to authenticated;