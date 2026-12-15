-- Alta conjunta: una sola transacción, respetando RLS y auditoría existente.
alter table public.m02_proveedor_ofertas_nuevas drop constraint m02_proveedor_ofertas_nuevas_categoria_check;
alter table public.m02_proveedor_ofertas_nuevas add constraint m02_proveedor_ofertas_nuevas_categoria_check check(categoria in ('seco_perro','seco_gato','humedo_perro','humedo_gato','arena','snack','accesorio','ropa','casa','collar','juguete','rascador','higiene','otro'));
create function public.m02_registrar_proveedor_con_ofertas(p_datos jsonb,p_ofertas jsonb) returns public.m02_proveedores language plpgsql security invoker set search_path='' as $$
declare p public.m02_proveedores; o jsonb;
begin
 if not exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=auth.uid() and u.activo and u.rol='admin') then raise exception 'Administrador activo requerido' using errcode='42501'; end if;
 if jsonb_typeof(p_datos) is distinct from 'object' or jsonb_typeof(p_ofertas) is distinct from 'array' then raise exception 'Datos inválidos' using errcode='22023'; end if;
 if jsonb_array_length(p_ofertas)>200 then raise exception 'Máximo 200 ofertas por registro' using errcode='22023'; end if;
 insert into public.m02_proveedores(nombre,tipo,nit,contacto,telefono,email,direccion,observaciones)
 values(p_datos->>'nombre',p_datos->>'tipo',p_datos->>'nit',p_datos->>'contacto',p_datos->>'telefono',p_datos->>'email',p_datos->>'direccion',p_datos->>'observaciones') returning * into p;
 for o in select value from jsonb_array_elements(p_ofertas) loop
 insert into public.m02_proveedor_ofertas_nuevas(proveedor_id,nombre,marca,categoria,etapa,tamano,condicion,variante,presentacion,costo_centavos,motivo)
 values(p.id,btrim(o->>'nombre'),btrim(o->>'marca'),o->>'categoria',o->>'etapa',o->>'tamano',o->>'condicion',o->>'variante',btrim(o->>'presentacion'),(o->>'costo_centavos')::integer,o->>'motivo');
 end loop;
 return p;
end $$;
revoke all on function public.m02_registrar_proveedor_con_ofertas(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.m02_registrar_proveedor_con_ofertas(jsonb,jsonb) to authenticated;
