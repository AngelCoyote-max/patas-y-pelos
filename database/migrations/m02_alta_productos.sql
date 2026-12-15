-- Alta atómica sin permisos de escritura sobre cantidades de inventario.
grant insert(sku,marca,variedad,categoria,peso_envase_g,unidades_caja) on public.catalogo_preparacion to authenticated;
grant insert(sku,unidad,factor_envase,precio_fraccion_centavos,precio_cerrado_centavos,minimo) on public.m02_existencias to authenticated;
create policy m02_admin_alta_catalogo on public.catalogo_preparacion for insert to authenticated with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') and sku ~ '^PP-[A-Z0-9-]{3,40}$' and length(btrim(marca)) between 1 and 100 and length(btrim(variedad)) between 1 and 150);
create policy m02_admin_alta_saldo on public.m02_existencias for insert to authenticated with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin') and cerrados=0 and sueltos=0 and not validado);
create policy m02_catalogo_visible on public.catalogo_preparacion for select to authenticated using (exists(select 1 from public.m02_existencias e where e.sku=catalogo_preparacion.sku));
create function public.m02_registrar_producto(p_sku text,p_marca text,p_variedad text,p_categoria text,p_unidad text,p_factor integer,p_precio integer,p_cerrado integer,p_minimo integer) returns text language plpgsql security invoker set search_path='' as $$
begin
 if not (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin')) then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_factor is null or p_factor<=0 or p_precio is null or p_precio<=0 or p_minimo is null or p_minimo<0 or p_unidad not in ('g','unidad') then raise exception 'Datos inválidos'; end if;
 insert into public.catalogo_preparacion(sku,marca,variedad,categoria,peso_envase_g,unidades_caja)
 values(upper(btrim(p_sku)),btrim(p_marca),btrim(p_variedad),p_categoria,case when p_unidad='g' then p_factor end,case when p_unidad='unidad' then p_factor end);
 insert into public.m02_existencias(sku,unidad,factor_envase,precio_fraccion_centavos,precio_cerrado_centavos,minimo)
 values(upper(btrim(p_sku)),p_unidad,p_factor,p_precio,p_cerrado,p_minimo);
 return upper(btrim(p_sku));
end; $$;
revoke all on function public.m02_registrar_producto(text,text,text,text,text,integer,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.m02_registrar_producto(text,text,text,text,text,integer,integer,integer,integer) to authenticated;
