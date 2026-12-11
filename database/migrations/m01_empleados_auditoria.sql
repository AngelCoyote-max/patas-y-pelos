-- Bitácora de gestión de cuentas: sin credenciales ni información secreta.
create table public.m01_empleados_auditoria (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid not null references public.usuarios_administrativos(id),
 empleado_id uuid not null references public.usuarios_administrativos(id),
 accion text not null check (accion in ('crear','editar','activar','desactivar','restablecer')),
 fecha timestamptz not null default now()
);
alter table public.m01_empleados_auditoria enable row level security;
revoke all on public.m01_empleados_auditoria from public,anon,authenticated;
grant select,insert on public.m01_empleados_auditoria to service_role;
create index m01_empleados_auditoria_fecha_idx on public.m01_empleados_auditoria(fecha desc);
create index m01_empleados_auditoria_actor_idx on public.m01_empleados_auditoria(actor_id);
create index m01_empleados_auditoria_empleado_idx on public.m01_empleados_auditoria(empleado_id);
