-- Perfil interno: solo el titular activo puede leer sus datos no sensibles.
alter table public.usuarios_administrativos enable row level security;
revoke all on public.usuarios_administrativos from public, anon, authenticated;
grant select (id,auth_user_id,nombre_completo,rol,activo) on public.usuarios_administrativos to authenticated;
create policy empleado_lee_perfil_propio on public.usuarios_administrativos
for select to authenticated using (auth_user_id = (select auth.uid()) and activo);

-- Inventario de ensayo independiente: nunca altera el inventario histórico.
create table public.inventario_demo (
 sku text primary key references public.catalogo_preparacion(sku),
 unidad text not null check (unidad in ('g','unidad')),
 stock integer not null check (stock >= 0),
 minimo integer not null check (minimo >= 0),
 precio_centavos integer not null check (precio_centavos > 0),
 precio_confirmado boolean not null default false
);
alter table public.inventario_demo enable row level security;
revoke all on public.inventario_demo from public, anon, authenticated;
grant select on public.inventario_demo to authenticated;
-- Solo empleados vinculados y activos pueden consultar existencias de prueba.
create policy empleado_lee_inventario_demo on public.inventario_demo for select to authenticated
using (exists (select 1 from public.usuarios_administrativos u where u.auth_user_id=(select auth.uid()) and u.activo and u.rol in ('admin','vendedor')));
-- Precios por kg o unidad, en centavos; excepto Monello son valores ficticios.
insert into public.inventario_demo (sku,unidad,stock,minimo,precio_centavos,precio_confirmado)
values
('PP-014','g',15000,3000,3200,true),
('PP-001','g',25000,3000,2800,false),
('PP-004','g',15000,3000,3000,false),
('PP-011','g',15000,3000,2600,false),
('PP-018','g',7500,2000,4000,false),
('PP-024','g',23000,3000,2200,false),
('PP-030','g',25000,3000,2800,false),
('PP-036','g',15000,3000,3600,false),
('PP-042','g',21000,3000,1600,false),
('PP-044','g',20000,3000,1200,false),
('PP-050','unidad',15,3,900,false),
('PP-052','unidad',15,3,900,false),
('PP-055','unidad',15,3,900,false),
('PP-057','unidad',15,3,900,false),
('PP-060','unidad',20,3,1000,false),
('PP-064','g',15000,3000,800,false),
('PP-065','g',20000,3000,1000,false),
('PP-066','unidad',4,1,5000,false),
('PP-069','unidad',6,2,2000,false),
('PP-072','unidad',4,1,4500,false),
('PP-081','unidad',10,2,1500,false),
('PP-082','unidad',10,2,500,false),
('PP-083','unidad',10,2,1000,false),
('PP-084','unidad',10,2,500,false),
('PP-085','unidad',10,2,300,false),
('PP-087','unidad',10,2,2500,false),
('PP-088','unidad',10,2,5500,false),
('PP-089','unidad',10,2,2000,false),
('PP-090','unidad',10,2,2500,false),
('PP-091','unidad',10,2,3500,false);