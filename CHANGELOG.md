# Registro de cambios

## 2026-12-11 — Gestión de empleados y restablecimiento de contraseña
- Directorio integrado con perfiles existentes y alta de vendedores mediante Edge Function gestion-empleados. Usuario confirmó el alta de un segundo vendedor; SQL confirmó perfil activo, vínculo Auth y correo confirmado. Inicio de sesión aún no confirmado.
- Restablecimiento administrativo mediante auth.admin.updateUserById: verificación de token y perfil admin activo en servidor, destino restringido a vendedor activo vinculado, política de contraseña y doble entrada en interfaz. No se cambia el identificador del usuario ni su historial; no se devuelven claves ni hashes. Edge Function v2 desplegada (ab6c63e), interfaz b43296a.
- Pendiente: prueba real de restablecimiento e inicio de sesión, rechazo de solicitudes de vendedores, build/lint, auditoría persistente de cambios de credenciales, revocación estricta de sesiones existentes, cambio obligatorio de contraseña inicial y recuperación autónoma. No se ha cambiado ninguna contraseña durante la implementación.

## 2026-12-11 — Aceptación del usuario
El usuario informó haber realizado pruebas y aprobó mantener el módulo de proveedores tal como está, incluyendo desactivación temporal y eliminación lógica recuperable con conservación del historial. Se registra la aceptación funcional comunicada por el usuario, sin atribuir resultados individuales de build, lint o pruebas no reportados. No se modifica código. La integración completa con compras, comparador general y agenda global sigue pendiente.

## 2026-12-11 — Ficha de proveedor y validaciones visibles
- Mensajes de validación al agregar ofertas y registrar proveedor; coma o punto decimal admitidos (329844d, d61c6d0). Usuario confirmó registro correcto.
- Ficha de consulta por defecto con productos registrados, características, presentación y costo; pestañas separadas para modificar costos y agregar productos. Se oculta formulario principal al abrir ficha; se confirma descarte de alta pendiente.
- Reutilización del formulario de ocho categorías para nuevas ofertas; inserción conjunta sin modificar stock, historial existente, actualización de costos condicionada al valor previo para evitar sobrescrituras concurrentes. Se conservan ofertas libres y vinculadas a SKU.
- Commits 774aa38 y 7a692ec. Sin migraciones ni borrado de datos. Las secciones antiguas de contactos, marcas y agenda detallada dejan de mostrarse en ficha; datos básicos y días se editan desde directorio. La asociación manual de nuevos SKU existentes ya no se muestra; pendiente integración de ofertas con compras.
- Pendiente: build/lint y prueba visual de pestañas, persistencia de nuevas ofertas y actualización de costos. El borrador de nuevas ofertas se conserva al cambiar pestaña dentro de la ficha, no al cerrar ficha o recargar.

## 2026-12-11 — Continuidad de sesión y navegación
- Se identificó que cada evento Auth con sesión activaba cargando y desmontaba el panel, perdiendo formularios. Se mantiene el panel durante la revalidación del mismo usuario; cambio de usuario, ausencia de sesión o fallo de perfil retiran el acceso (df56c9c).
- Se conserva únicamente la pantalla pública y el módulo administrativo por perfil en sessionStorage, con lista de valores permitidos y fallback (e5845f4, a8eb2bd, 68e27de).
- No se guardan borradores de formularios en almacenamiento local. Una recarga real recupera la pantalla, pero puede perder datos no guardados. Prueba de navegador, compilación y lint pendientes; no se confirma todavía la causa exacta de la vuelta a la portada reportada.

## 2026-12-09 — Registro simplificado de proveedores
- Formulario principal reducido a nombre, celular y días de visita. El tipo de nuevos proveedores utiliza distribuidor por defecto; los datos históricos no visibles se conservan.
- Ocho categorías con campos condicionales: seco perro/gato (saco, edad/raza/condición, sabor, kg y costo), húmedo perro/gato (caja, sachets, sabor, gramos por sachet y costo), arenas (piedra grande/pequeña, saco/paquete, aroma, kg por bolsa, cantidad cuando corresponde), snacks, accesorios e higiene por unidad. Listas ampliables mediante Otro cuando corresponde.
- Presentación y sabor se almacenan en campos textuales existentes; no se crea stock. Marca técnica Sin marca al no solicitar marca separada. Celular opcional y días vacíos admitidos como visita variable. Días seleccionados implican frecuencia semanal.
- RPC m02_guardar_proveedor_simple guarda proveedor, ofertas iniciales y visitas en una transacción; edición conserva datos anteriores no visibles. Migración 7210c07; formulario 0bef91b, servicio 1d4f00a, integración 481fe6b.
- Prueba SQL revertida: alta con tres ofertas y lunes/jueves, edición de celular y días, conservación de ofertas, rechazo de día 8 y bloqueo de vendedor. Aprobada. Asesor sin nuevas advertencias.
- Pendiente: compilación/lint y prueba visual; unificar formulario dinámico con alta posterior desde Abastecimiento y validación estructurada de presentaciones en servidor. El formulario anterior sigue disponible allí. Comparador y vínculo con pedidos pendientes.

## 2026-12-08 — Alta conjunta de proveedor y catálogo comercial
- Categorías adicionales: ropa, casas/camas, collares/arneses, juguetes, rascadores, higiene y otros; conserva categorías previas.
- Formulario de alta con lista temporal editable de hasta 200 ofertas, marca opcional (normalizada a «Sin marca»), presentación y costo en centavos; evita enviar un producto pendiente de agregar.
- RPC m02_registrar_proveedor_con_ofertas, SECURITY INVOKER, search_path vacío, permisos authenticated y comprobación de administrador activo. Proveedor y ofertas se insertan en una sola transacción con auditoría existente. No modifica existencias.
- Migración 413b765; frontend fa1e4cb, 358290e, 98dc83b, bb52c08.
- Prueba SQL revertida: cuatro ofertas (alimento, champú, ropa, rascador), cuatro eventos de precio, rollback completo cuando una segunda oferta tiene costo cero, vendedor bloqueado. Asesor de seguridad sin advertencias nuevas.
- Pendiente: build/lint y aceptación visual; borrador en memoria no persistente, vinculación posterior de ofertas libres a SKU/pedidos y comparador general.

## 2026-12-07 — Archivo y ofertas libres
- Archivo lógico con confirmación, filtro de eliminados y restauración como inactivo; se preservan relaciones e historial. No se concede DELETE.
- Ofertas sin SKU previo, con nombre, marca (usar «Sin marca» cuando corresponda), categoría, etapa, tamaño, condición, variante y presentación; costo en centavos e historial automático. No crean existencias.
- Migración m02_proveedor_archivo_ofertas_libres.sql (f05d69f); interfaz 028f9b8, 07fd464, c4cf3f9, ba26d72. Corrección de carga React e1ec807.
- Prueba SQL revertida: alta de alimento y arnés, cambio de costo, dos eventos históricos, rechazo de etapa en arena, archivo y restauración, conservación de ofertas, bloqueo de alta libre con proveedor archivado y aislamiento del vendedor. Aprobada; asesor sin advertencias nuevas.
- Pendientes: build/lint y navegador, vinculación posterior de oferta libre a SKU, comparador global, agenda global y verificación integral de operaciones antiguas sobre archivados.

## 2026-12-07 — Proveedores y abastecimiento
- Validaciones y auditoría general (8e688ee), tipos, contactos, agenda por proveedor, marcas, ofertas por SKU e historial de costos (f8f51f7).
- Interfaz integrada (4407449, 02f3556, 45b0bc9).
- Pruebas SQL de alta sin NIT, reemplazo de contacto, días, marcas, variación de costos e aislamiento del vendedor aprobadas y revertidas.
- Véase docs/M02_PROVEEDORES.md. Build/lint, aceptación visual, comparación global y enlace automático de costos con pedidos pendientes.

## 2026-12-07 — Consolidación documental
- Actualización del estado del prototipo, arquitectura, reglas de negocio, seguridad, datos y pruebas pendientes.
- No incluye cambios funcionales ni certificación de seguridad.

## 2026-12-05 — Caja, ventas, fraccionamiento y reportes
- `9539cf0`: caja compartida, movimientos y ventas atómicas; precios y stock verificados en servidor.
- `b8d68a9`: conexión del punto de venta; apertura/cierre e historial en paneles internos.
- Ensayo SQL revertido: Bs 200 de fondo, Bs 64 en efectivo, Bs 32 QR, saldo Bs 264, diferencia de arqueo -Bs 1; 3 kg descontados, duplicado bloqueado.
- `c4552a3`: apertura auditada de envases; ensayo revertido de 2 sacos de 15 kg, apertura de uno y conservación de 30 kg.
- `5015353`: disponibilidad por modalidad y bloqueo visual de agotados.
- `04a2353`: reportes administrativos por fecha local; acceso de vendedor rechazado.
- `a14e80a`: integración visual de indicadores, ranking y alertas.
- Usuario confirmó apertura y una venta de ensayo en navegador. Compilación/lint de última revisión y aceptación integral pendientes.
- Pagos a proveedores, empleados, catálogo conectado y Gemini pendientes.

## 2026-12-05 — M02 y preparación de demostración
- Alta por SKU automático, modalidades independientes de venta, precios y mínimos.
- Gestión de proveedores, pedidos con costos privados y recepción parcial o total.
- Autorización administrativa de ingresos con historial de movimientos y prevención de duplicados; pruebas SQL revertidas tras verificar tres sacos de 21 kg.
- Compilación y lint del incremento de recepción verificados localmente.
- Búsqueda pública insensible a acentos y orden de palabras; botón de limpieza de filtros y disponibilidad sin cantidades visibles.
- Alineación de casillas en formularios administrativos; nueva compilación y prueba visual pendientes.
- README actualizado con alcance, instrucciones y limitaciones. Caja, ventas definitivas, catálogo real e IA pendientes.

## En desarrollo — M01 y prototipo interno
- Autenticación real con Supabase Auth y perfiles protegidos por RLS.
- Paneles diferenciados, consulta de 30 referencias de prueba y carrito interno sin registro de ventas.
- Corrección de restauración de sesión y permisos mínimos en tablas heredadas.
- Pruebas SQL de acceso por rol y aislamiento aprobadas; aceptación de navegador y compilación del último incremento pendientes.
- Véase docs/M01_AUTENTICACION.md.

## En desarrollo — catálogo ampliado y guía de mascotas
- 69 fichas de demostración: alimentos secos y húmedos, arenas, accesorios, snacks e higiene; filtro por marca.
- Fotografías referenciales de Wikimedia Commons con créditos, enlaces a licencias y respaldo mediante iconos.
- Cuestionario «Conozcamos a tu peludito» con seis pasos y selección de alimentos del catálogo por reglas; excluye agotados y evita sugerir si hay restricciones.
- Comentarios en español en los bloques relevantes. Sin Gemini real ni fichas nutricionales verificadas. Compilación, lint y revisión visual pendientes.

## En desarrollo — catálogo interactivo
- Catálogo tipado con siete productos ilustrativos, búsqueda y filtros por especie, categoría y disponibilidad.
- Funciones compartidas de formato y disponibilidad; existencias a granel expresadas en gramos y precios en centavos.
- Tarjetas adaptables y estado vacío. Sin carrito ni recomendación funcional todavía.
- Pruebas de compilación y lint pendientes.

## En desarrollo — base visual
- Identidad visual verde petróleo y ámbar, diseño adaptable y navegación local.
- Portada pública y vistas preliminares de catálogo, recomendador y área interna.
- Separación de componentes y páginas; aviso visible de demostración académica.
- Sin autenticación, datos reales, integraciones externas ni operaciones comerciales.
- Compilación, lint y revisión visual de este incremento pendientes de verificación.
