# Registro de cambios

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
