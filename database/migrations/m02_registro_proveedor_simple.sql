-- Alta y edición simplificadas, con días de visita en la misma transacción.
create function public.m02_guardar_proveedor_simple(p_id uuid,p_nombre text,p_cel text,p_dias smallint[],p_ofertas jsonb) returns public.m02_proveedores language plpgsql security invoker set search_path='' as $$
declare p public.m02_proveedores;
begin
 if not exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=auth.uid() and u.activo and u.rol='admin') then raise exception 'Administrador activo requerido' using errcode='42501'; end if;
 if p_dias is null or not(p_dias <@ array[1,2,3,4,5,6,7]::smallint[]) or array_position(p_dias,null) is not null then raise exception 'Días inválidos' using errcode='22023'; end if;
 if p_id is null then
 p:=public.m02_registrar_proveedor_con_ofertas(jsonb_build_object('nombre',p_nombre,'telefono',p_cel,'tipo','distribuidor'),p_ofertas);
 else
 if p_ofertas is distinct from '[]'::jsonb then raise exception 'Editar ofertas por separado' using errcode='22023'; end if;
 update public.m02_proveedores set nombre=p_nombre,telefono=p_cel where id=p_id and not archivado returning * into p;
 if p.id is null then raise exception 'Proveedor no disponible' using errcode='22023'; end if;
 end if;
 insert into public.m02_proveedor_visitas(proveedor_id,dias,frecuencia) values(p.id,p_dias,case when cardinality(p_dias)=0 then 'variable' else 'semanal' end)
 on conflict(proveedor_id) do update set dias=excluded.dias,frecuencia=excluded.frecuencia;
 return p;
end $$;
revoke all on function public.m02_guardar_proveedor_simple(uuid,text,text,smallint[],jsonb) from public,anon,authenticated;
grant execute on function public.m02_guardar_proveedor_simple(uuid,text,text,smallint[],jsonb) to authenticated;
