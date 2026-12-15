-- Solo gerencia configura precios y umbrales; no puede alterar saldos por esta vía.
grant update (precio_fraccion_centavos,precio_cerrado_centavos,minimo) on public.m02_existencias to authenticated;
create policy m02_admin_configura on public.m02_existencias for update to authenticated using (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin')) with check (exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol='admin'));
