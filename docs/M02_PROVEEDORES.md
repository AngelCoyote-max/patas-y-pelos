# M02 — Gestión de proveedores y abastecimiento

## Objetivo y requisitos
Centralizar proveedores fabricantes, distribuidores e independientes, sin confundir empresa, marca y preventista. Una empresa puede distribuir varias marcas; varios proveedores pueden ofrecer el mismo SKU. El cambio de ruta o preventista no crea un proveedor nuevo.

## Reglas de negocio
- Nombre y tipo obligatorios; NIT, teléfono, correo, dirección y observaciones opcionales. Los formatos se validan cuando se proporcionan; no se verifica identidad fiscal ni titularidad.
- Contactos comerciales independientes con baja lógica y zona; se conserva su identidad al reemplazarlos.
- Visitas por proveedor: días ISO 1–7, frecuencia, horario aproximado y modalidad. Sin día fijo o bajo solicitud permitido.
- Marcas asociadas mediante nombre; ofertas vinculadas a SKU existente en catálogo de preparación. No se aumenta inventario al registrar una oferta.
- Costo por envase en centavos de Bs, positivo, máximo Bs 1.000.000. El precio vigente puede subir o bajar; el trigger conserva valor anterior, nuevo, fecha, motivo y responsable. No modifica precio público ni pedidos anteriores.
- Acceso exclusivo de administrador activo, sin eliminación física por cliente. RLS y permisos por columna; historial de costos de solo lectura.

## Modelo de datos
| Tabla | Clave / relación | Propósito |
|---|---|---|
| m02_proveedores | id UUID | Directorio, tipo y datos comerciales |
| m02_proveedor_contactos | id, proveedor_id FK | Contactos históricos, zona y estado |
| m02_proveedor_visitas | proveedor_id PK/FK | Agenda habitual por proveedor |
| m02_proveedor_marcas | proveedor_id + marca | Marcas declaradas |
| m02_proveedor_ofertas | proveedor_id + sku | Costo vigente y estado |
| m02_proveedor_precios_historial | id; FK oferta | Auditoría inmutable para clientes |
| m02_proveedor_historial | id; FK proveedor | Cambios de datos generales |

## Implementación y trazabilidad
- Migraciones: m02_gestion_proveedores.sql, m02_proveedores_validacion_auditoria.sql (8e688ee), m02_proveedor_abastecimiento.sql (f8f51f7).
- React: SupplierManagement.tsx y SupplierSupply.tsx; servicio suppliers.ts. Commits 4407449, 02f3556, 45b0bc9.
- Se usan consultas Supabase con clave publicable, no secretos privilegiados. Función privada de auditoría con search_path vacío y comprobación del administrador.

## Pruebas SQL del 7 de diciembre de 2026 (hora Bolivia)
Transacción con identidades de ensayo simuladas y rollback: alta sin NIT, reemplazo de contacto conservando dos registros (uno activo), cambio de días, asociación de Podium y Mican, costos Bs 320 → 335 → 305, tres eventos históricos y verificación del par anterior/nuevo, rechazo de cero, aislamiento de lectura del vendedor. Aprobadas. Pruebas previas: duplicidad de nombre, formato de NIT/teléfono/correo, desactivación y reactivación, bloqueo de alta del vendedor.
Asesor de seguridad: sin advertencias nuevas del módulo; persisten tres funciones heredadas con search_path mutable, protección de contraseñas filtradas deshabilitada y 15 tablas heredadas aisladas sin políticas.

## Manual de uso
1. Iniciar sesión como administrador y abrir Proveedores.
2. Registrar nombre y tipo; completar los datos disponibles y guardar.
3. Abrir Abastecimiento en el proveedor registrado.
4. Agregar contactos; desactivar al anterior cuando cambie de ruta.
5. Configurar frecuencia, días, horario y modalidad; guardar visitas.
6. Agregar marcas y seleccionar el SKU/presentación; introducir costo por envase.
7. Usar Modificar costo y guardar el nuevo precio; consultar historial.

## Pendientes y límites
No se ha ejecutado build/lint ni aceptación en navegador del incremento. Falta comparar ofertas entre proveedores en una vista común, agenda semanal global, alertas de variación y reposición, edición de datos de contactos desde la interfaz, consulta visual de auditoría general, integración automática de costo de referencia en pedidos, control de concurrencia de ediciones y revisión de normalización de marcas. La agenda no calcula fechas quincenales/mensuales exactas. No se certifica seguridad integral ni disponibilidad para producción.

## 2026-12-07 — Archivo y ofertas libres
- Archivo lógico con confirmación, filtro de eliminados y restauración como inactivo; se preservan relaciones e historial. No se concede DELETE.
- Ofertas sin SKU previo, con nombre, marca (usar «Sin marca» cuando corresponda), categoría, etapa, tamaño, condición, variante y presentación; costo en centavos e historial automático. No crean existencias.
- Migración m02_proveedor_archivo_ofertas_libres.sql (f05d69f); interfaz 028f9b8, 07fd464, c4cf3f9, ba26d72. Corrección de carga React e1ec807.
- Prueba SQL revertida: alta de alimento y arnés, cambio de costo, dos eventos históricos, rechazo de etapa en arena, archivo y restauración, conservación de ofertas, bloqueo de alta libre con proveedor archivado y aislamiento del vendedor. Aprobada; asesor sin advertencias nuevas.
- Pendientes: build/lint y navegador, vinculación posterior de oferta libre a SKU, comparador global, agenda global y verificación integral de operaciones antiguas sobre archivados.

## 2026-12-08 — Alta conjunta de proveedor y catálogo comercial
- Categorías adicionales: ropa, casas/camas, collares/arneses, juguetes, rascadores, higiene y otros; conserva categorías previas.
- Formulario de alta con lista temporal editable de hasta 200 ofertas, marca opcional (normalizada a «Sin marca»), presentación y costo en centavos; evita enviar un producto pendiente de agregar.
- RPC m02_registrar_proveedor_con_ofertas, SECURITY INVOKER, search_path vacío, permisos authenticated y comprobación de administrador activo. Proveedor y ofertas se insertan en una sola transacción con auditoría existente. No modifica existencias.
- Migración 413b765; frontend fa1e4cb, 358290e, 98dc83b, bb52c08.
- Prueba SQL revertida: cuatro ofertas (alimento, champú, ropa, rascador), cuatro eventos de precio, rollback completo cuando una segunda oferta tiene costo cero, vendedor bloqueado. Asesor de seguridad sin advertencias nuevas.
- Pendiente: build/lint y aceptación visual; borrador en memoria no persistente, vinculación posterior de ofertas libres a SKU/pedidos y comparador general.

## 2026-12-09 — Registro simplificado de proveedores
- Formulario principal reducido a nombre, celular y días de visita. El tipo de nuevos proveedores utiliza distribuidor por defecto; los datos históricos no visibles se conservan.
- Ocho categorías con campos condicionales: seco perro/gato (saco, edad/raza/condición, sabor, kg y costo), húmedo perro/gato (caja, sachets, sabor, gramos por sachet y costo), arenas (piedra grande/pequeña, saco/paquete, aroma, kg por bolsa, cantidad cuando corresponde), snacks, accesorios e higiene por unidad. Listas ampliables mediante Otro cuando corresponde.
- Presentación y sabor se almacenan en campos textuales existentes; no se crea stock. Marca técnica Sin marca al no solicitar marca separada. Celular opcional y días vacíos admitidos como visita variable. Días seleccionados implican frecuencia semanal.
- RPC m02_guardar_proveedor_simple guarda proveedor, ofertas iniciales y visitas en una transacción; edición conserva datos anteriores no visibles. Migración 7210c07; formulario 0bef91b, servicio 1d4f00a, integración 481fe6b.
- Prueba SQL revertida: alta con tres ofertas y lunes/jueves, edición de celular y días, conservación de ofertas, rechazo de día 8 y bloqueo de vendedor. Aprobada. Asesor sin nuevas advertencias.
- Pendiente: compilación/lint y prueba visual; unificar formulario dinámico con alta posterior desde Abastecimiento y validación estructurada de presentaciones en servidor. El formulario anterior sigue disponible allí. Comparador y vínculo con pedidos pendientes.

## 2026-12-11 — Ficha de proveedor y validaciones visibles
- Mensajes de validación al agregar ofertas y registrar proveedor; coma o punto decimal admitidos (329844d, d61c6d0). Usuario confirmó registro correcto.
- Ficha de consulta por defecto con productos registrados, características, presentación y costo; pestañas separadas para modificar costos y agregar productos. Se oculta formulario principal al abrir ficha; se confirma descarte de alta pendiente.
- Reutilización del formulario de ocho categorías para nuevas ofertas; inserción conjunta sin modificar stock, historial existente, actualización de costos condicionada al valor previo para evitar sobrescrituras concurrentes. Se conservan ofertas libres y vinculadas a SKU.
- Commits 774aa38 y 7a692ec. Sin migraciones ni borrado de datos. Las secciones antiguas de contactos, marcas y agenda detallada dejan de mostrarse en ficha; datos básicos y días se editan desde directorio. La asociación manual de nuevos SKU existentes ya no se muestra; pendiente integración de ofertas con compras.
- Pendiente: build/lint y prueba visual de pestañas, persistencia de nuevas ofertas y actualización de costos. El borrador de nuevas ofertas se conserva al cambiar pestaña dentro de la ficha, no al cerrar ficha o recargar.

## 2026-12-11 — Aceptación del usuario
El usuario informó haber realizado pruebas y aprobó mantener el módulo de proveedores tal como está, incluyendo desactivación temporal y eliminación lógica recuperable con conservación del historial. Se registra la aceptación funcional comunicada por el usuario, sin atribuir resultados individuales de build, lint o pruebas no reportados. No se modifica código. La integración completa con compras, comparador general y agenda global sigue pendiente.
