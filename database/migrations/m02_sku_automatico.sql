-- Secuencia concurrente y unicidad de identidad comercial normalizada.
create sequence public.m02_sku_seq as bigint;
select setval('public.m02_sku_seq',greatest(1,(select max(substring(sku from 4)::bigint) from public.catalogo_preparacion where sku ~ '^PP-[0-9]{1,9}$')),true);
revoke all on sequence public.m02_sku_seq from public,anon,authenticated;
grant usage on sequence public.m02_sku_seq to authenticated;
create unique index m02_identidad_comercial_unica on public.catalogo_preparacion
(lower(btrim(marca)), lower(btrim(variedad)), categoria, coalesce(peso_envase_g,0), coalesce(unidades_caja,0), coalesce(volumen_envase_ml,0));
create function public.m02_alta_automatica(p_marca text,p_variedad text,p_categoria text,p_unidad text,p_factor integer,p_precio integer,p_cerrado integer,p_minimo integer) returns text language plpgsql security invoker set search_path='' as $$
declare n bigint; codigo text;
begin
 if not exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') then raise exception 'Acceso denegado' using errcode='42501'; end if;
 n := nextval('public.m02_sku_seq');
 codigo := 'PP-' || lpad(n::text,greatest(3,length(n::text)),'0');
 return public.m02_registrar_producto(codigo,p_marca,p_variedad,p_categoria,p_unidad,p_factor,p_precio,p_cerrado,p_minimo);
end; $$;
revoke all on function public.m02_alta_automatica(text,text,text,text,integer,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.m02_alta_automatica(text,text,text,text,integer,integer,integer,integer) to authenticated;
