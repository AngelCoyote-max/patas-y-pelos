-- M02. Presentaciones y existencias físicas de ensayo, separadas de las tablas heredadas.
create table public.m02_existencias (
 sku text primary key references public.catalogo_preparacion(sku),
 unidad text not null check (unidad in ('g','unidad')),
 factor_envase integer not null check (factor_envase > 0),
 cerrados integer not null default 0 check (cerrados >= 0),
 sueltos integer not null default 0 check (sueltos >= 0),
 minimo integer not null default 0 check (minimo >= 0),
 precio_fraccion_centavos integer check (precio_fraccion_centavos > 0),
 precio_cerrado_centavos integer check (precio_cerrado_centavos > 0),
 validado boolean not null default false,
 check (unidad <> 'g' or precio_fraccion_centavos is not null or precio_cerrado_centavos is not null)
);
alter table public.m02_existencias enable row level security;
revoke all on public.m02_existencias from public, anon, authenticated;
grant select on public.m02_existencias to authenticated;
create policy m02_empleado_consulta on public.m02_existencias for select to authenticated using (
 exists(select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor'))
);
-- Solo los productos de ensayo con equivalencia conocida se inicializan.
-- No inferimos cuántos sacos están abiertos ni inventamos precios cerrados.
insert into public.m02_existencias(sku,unidad,factor_envase,cerrados,sueltos,minimo,precio_fraccion_centavos,validado)
select i.sku,i.unidad,case when i.unidad='g' then c.peso_envase_g else 1 end,
0,i.stock,i.minimo,i.precio_centavos,false
from public.inventario_demo i join public.catalogo_preparacion c using(sku)
where i.unidad='unidad' or c.peso_envase_g>0;
comment on table public.m02_existencias is 'Modelo preparatorio M02: datos de ensayo no conciliados, no aptos para ventas operativas. Sueltos iniciales representan un saldo provisional.';
