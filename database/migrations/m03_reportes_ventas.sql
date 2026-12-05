-- Reportes de gestión: consulta de solo lectura, con RLS y autorización administrativa.
create function public.m03_reporte_ventas(p_desde date,p_hasta date) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare resultado jsonb;
begin
 if not exists(select 1 from public.usuarios_administrativos where auth_user_id=auth.uid() and activo and rol='admin') then
 raise exception 'Acceso administrativo requerido' using errcode='42501'; end if;
 if p_desde is null or p_hasta is null or p_hasta<p_desde or p_hasta-p_desde>366 then raise exception 'Periodo inválido'; end if;
 with ventas as materialized (
 select * from public.m02_ventas where fecha>= (p_desde::timestamp at time zone 'America/La_Paz') and fecha< ((p_hasta+1)::timestamp at time zone 'America/La_Paz')
 ), ranking as (
 select d.sku,c.marca,c.variedad,c.categoria,d.unidad,
 sum(d.subtotal_centavos)::bigint ingresos,
 sum(case when d.modo='cerrado' then d.cantidad else 0 end)::bigint envases,
 sum(case when d.modo='fraccion' then d.cantidad else 0 end)::bigint sueltos,
 sum(d.cantidad::bigint*case when d.modo='cerrado' then d.factor_envase else 1 end)::bigint cantidad_base,
 count(distinct d.venta_id) operaciones
 from public.m02_venta_detalle d join ventas v on v.id=d.venta_id join public.catalogo_preparacion c on c.sku=d.sku
 group by d.sku,c.marca,c.variedad,c.categoria,d.unidad
 ), dias as (
 select (fecha at time zone 'America/La_Paz')::date dia,count(*) operaciones,sum(total_centavos)::bigint ingresos from ventas group by 1
 )
 select jsonb_build_object(
 'operaciones',(select count(*) from ventas),
 'total',(select coalesce(sum(total_centavos),0) from ventas),
 'efectivo',(select coalesce(sum(total_centavos),0) from ventas where metodo='efectivo'),
 'qr',(select coalesce(sum(total_centavos),0) from ventas where metodo='qr'),
 'ticket',(select coalesce(round(avg(total_centavos)),0) from ventas),
 'ranking',(select coalesce(jsonb_agg(to_jsonb(r) order by r.ingresos desc,r.sku),'[]'::jsonb) from ranking r),
 'dias',(select coalesce(jsonb_agg(to_jsonb(d) order by d.dia),'[]'::jsonb) from dias d)
 ) into resultado;
 return resultado;
end; $$;
revoke all on function public.m03_reporte_ventas(date,date) from public,anon,authenticated;
grant execute on function public.m03_reporte_ventas(date,date) to authenticated;
create index m03_ventas_fecha_idx on public.m02_ventas(fecha);
