# Patas y Pelos — Prototipo académico

**Asignatura:** Taller de Grado I  
**Autor:** AngelCoyote-max

## Problema y objetivo
La venta fraccionada de alimentos y el control de existencias requieren registros consistentes. El proyecto propone centralizar ventas, inventario, compras, catálogo web y apoyo a la reposición. Beneficiarios: administración, vendedores y clientes de Patas y Pelos.

## Tecnologías implementadas
React, TypeScript, Vite, CSS, ESLint, Supabase Auth y PostgreSQL con políticas RLS. Git y GitHub para control de versiones. Gemini, Docker y el despliegue definitivo se contemplan para etapas posteriores.

## Estado del prototipo
| Módulo | Estado |
|---|---|
| Catálogo público | 69 fichas ficticias, búsqueda y filtros; no conectado al inventario real |
| Conozcamos a tu peludito | Cuestionario de seis pasos y recomendación por reglas; no usa Gemini |
| Autenticación | Supabase Auth y roles admin/vendedor |
| Inventario | Consulta de existencias de prueba por SKU, envases cerrados, unidades sueltas y alertas |
| Productos | Alta con SKU automático, configuración de precios y modalidades de venta |
| Proveedores | Alta conjunta con catálogo de ofertas, categorías y costos históricos; contactos, visitas, edición, archivo y restauración. Pruebas SQL aprobadas; aceptación visual pendiente |
| Compras | Pedidos con varias líneas y costos restringidos a administración |
| Recepción | Entregas parciales, autorización administrativa y aumento transaccional de stock |
| Punto de venta | Registro transaccional de ventas, validación de precios y descuento de existencias; ensayo confirmado por el usuario |
| Caja | Apertura, movimientos de ventas, arqueo y cierre; apertura comprobada en navegador, cierre probado en SQL |
| Fraccionamiento | Apertura auditada de envases; conservación de stock probada en SQL |
| Historial de ventas | Consulta por rol; aceptación integral pendiente |
| Reportes | Indicadores, filtros de fecha, ranking y alertas; prueba SQL aprobada, interfaz pendiente de aceptación |
| Empleados y pagos a proveedores | Pendientes |
| Carrito público, pago QR real e IA | Pendientes |

Las fotografías son referenciales, no fichas verificadas por marca. Créditos en la interfaz y en docs/FOTOGRAFIAS.md. Los datos de ensayo no constituyen un inventario comercial validado ni recomendaciones veterinarias.

## Ejecutar localmente
Requisitos: Git, Node.js compatible con Vite y npm. Clonar la rama de desarrollo:

```bash
git clone -b feat/base-visual https://github.com/AngelCoyote-max/patas-y-pelos.git
cd patas-y-pelos/frontend
npm ci
npm run dev
```

Abrir la URL local mostrada por Vite. El catálogo y la guía funcionan con datos de muestra sin credenciales. Para utilizar el área interna, copiar `.env.example` a `.env.local` y completar la URL y clave publicable de un proyecto Supabase autorizado con el esquema correspondiente y cuentas de prueba configuradas. Las credenciales de acceso se facilitan por separado; nunca publicar contraseñas ni claves privilegiadas. No usar datos de producción para la evaluación.

Las migraciones y semillas de los incrementos se encuentran en `database/`. El esquema depende de la base previa del proyecto; no se garantiza una instalación completa desde una base vacía aplicando únicamente estos incrementos.

## Verificación
```bash
npm run build
npm run lint
```

El 5 de diciembre de 2026 se comprobó la compilación y ESLint del incremento de recepción. Las pruebas SQL de ese incremento confirmaron recepción parcial, autorización exclusiva de administración, prevención de duplicados y aumento de tres sacos de 21 kg sin conservar datos de ensayo. Los incrementos posteriores de caja, ventas, fraccionamiento y reportes cuentan con pruebas SQL específicas. La apertura de caja y una venta fueron confirmadas por el usuario en navegador. No consta una compilación y lint de la última revisión; ejecutar ambos antes de liberar una versión.

## Guía de evaluación
1. Explorar el catálogo y sus filtros.
2. Completar el cuestionario de mascota.
3. Iniciar sesión con una cuenta de prueba administrativa.
4. Consultar inventario, registrar/configurar producto y proveedor.
5. Crear pedido; recibir mercancía con cuenta de vendedor; autorizar con administración.
6. Verificar el incremento de stock y, si corresponde, abrir un envase para venta fraccionada.
7. Abrir caja, registrar una venta de ensayo, verificar stock e historial.
8. Consultar reportes como administrador y realizar arqueo y cierre.

El QR representa una confirmación manual del pago, no una integración bancaria. Véase [documentación técnica](docs/INDICE.md) para requisitos, arquitectura, datos, seguridad y pruebas.

El control de versiones y las limitaciones se documentan en CHANGELOG.md. No realizar ventas ni pagos reales con este prototipo.
