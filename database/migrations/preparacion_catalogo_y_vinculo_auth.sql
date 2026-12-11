-- Catálogo de preparación: aislado de las ventas históricas.
create table public.catalogo_preparacion (
 sku text primary key,
 marca text not null,
 variedad text not null,
 categoria text not null check (categoria in ('seco_gato','seco_perro','humedo','arena','snack','accesorio')),
 peso_envase_g integer check (peso_envase_g > 0),
 volumen_envase_ml integer check (volumen_envase_ml > 0),
 unidades_caja integer check (unidades_caja > 0),
 precio_kg numeric(12,2) check (precio_kg > 0),
 estado text not null default 'pendiente' check (estado in ('pendiente','validado')),
 check (peso_envase_g is null or volumen_envase_ml is null)
);
-- Protegemos los datos de preparación hasta validar el catálogo.
alter table public.catalogo_preparacion enable row level security;
revoke all on public.catalogo_preparacion from anon, authenticated;
comment on table public.catalogo_preparacion is 'Listado comercial de preparación; no representa stock físico ni productos publicados.';
-- Vinculamos la cuenta de autenticación sin alterar usuarios históricos.
alter table public.usuarios_administrativos add column auth_user_id uuid unique references auth.users(id) on delete set null;
-- No se cambian cantidades ni precios anteriores.