-- Un precio no nulo habilita su modalidad; nunca se permite un producto sin modalidad.
alter table public.m02_existencias add constraint m02_modalidad_requerida check(precio_fraccion_centavos is not null or precio_cerrado_centavos is not null);
create or replace function public.m02_alta_automatica(p_marca text,p_variedad text,p_categoria text,p_unidad text,p_factor integer,p_precio integer,p_cerrado integer,p_minimo integer)
returns text language plpgsql security invoker set search_path='' as $$
declare n bigint; codigo text;
begin
 if not exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_unidad is null or p_unidad not in ('g','unidad') or p_factor is null or p_factor<=0 or (p_precio is null and p_cerrado is null) or (p_precio is not null and p_precio<=0) or p_minimo is null or p_minimo<0 or (p_cerrado is not null and p_cerrado<=0) then raise exception 'Datos inválidos' using errcode='22023'; end if;
 select c.sku into codigo from public.catalogo_preparacion c where lower(btrim(c.marca))=lower(btrim(p_marca)) and lower(btrim(c.variedad))=lower(btrim(p_variedad)) and c.categoria=p_categoria and c.volumen_envase_ml is null and c.peso_envase_g is not distinct from (case when p_unidad='g' then p_factor end) and c.unidades_caja is not distinct from (case when p_unidad='unidad' then p_factor end);
 if codigo is null then
   n:=nextval('public.m02_sku_seq');
   codigo:='PP-'||lpad(n::text,greatest(3,length(n::text)),'0');
   insert into public.catalogo_preparacion(sku,marca,variedad,categoria,peso_envase_g,unidades_caja) values(codigo,btrim(p_marca),btrim(p_variedad),p_categoria,case when p_unidad='g' then p_factor end,case when p_unidad='unidad' then p_factor end);
 end if;
 insert into public.m02_existencias(sku,unidad,factor_envase,precio_fraccion_centavos,precio_cerrado_centavos,minimo) values(codigo,p_unidad,p_factor,p_precio,p_cerrado,p_minimo) on conflict(sku) do nothing;
 if not found then raise exception 'El producto ya está habilitado' using errcode='23505'; end if;
 return codigo;
end; $$;
revoke execute on function public.m02_registrar_producto(text,text,text,text,text,integer,integer,integer,integer) from public,anon,authenticated;
