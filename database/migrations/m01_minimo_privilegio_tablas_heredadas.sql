-- Aislamos las tablas heredadas que todavía no utiliza el prototipo.
-- No se eliminan registros ni se modifican los permisos de los servicios internos.
revoke all privileges on table public.auditoria, public.categorias_productos,
public.clientes, public.consumos, public.conversaciones, public.detalle_ventas,
public.inventario, public.marcas, public.mascotas, public.mensajes,
public.movimientos_inventario, public.productos, public.recomendaciones,
public.recordatorios, public.reglas_consumo, public.ventas
from public, anon, authenticated;
-- El catálogo público actual utiliza datos ficticios locales.
-- Conservamos los permisos específicos de perfil, catálogo e inventario demo.
revoke execute on function public.fn_aplicar_movimiento_inventario(),
public.fn_registrar_auditoria(), public.fn_registrar_salida_por_venta()
from public, anon, authenticated;