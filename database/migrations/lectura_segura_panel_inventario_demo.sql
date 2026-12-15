-- Permitimos consultar los nombres de las referencias del inventario de ensayo.
-- El acceso continúa restringido a empleados activos y vinculados.
grant select (sku, marca, variedad, categoria, peso_envase_g, volumen_envase_ml, unidades_caja) on public.catalogo_preparacion to authenticated;
create policy empleado_lee_catalogo_demo on public.catalogo_preparacion
for select to authenticated using (
  exists (select 1 from public.inventario_demo i where i.sku = catalogo_preparacion.sku)
);
-- Vista de lectura que respeta los permisos y políticas RLS de ambas tablas.
create view public.panel_inventario_demo with (security_invoker = true) as
select i.sku,c.marca,c.variedad,c.categoria,c.peso_envase_g,c.volumen_envase_ml,c.unidades_caja,
i.unidad,i.stock,i.minimo,i.precio_centavos,i.precio_confirmado
from public.inventario_demo i join public.catalogo_preparacion c using (sku);
revoke all on public.panel_inventario_demo from public,anon,authenticated;
grant select on public.panel_inventario_demo to authenticated;