# M01 — Autenticación y control de acceso por roles

## Objetivo
OE2 del perfil de grado: restringir vistas y operaciones sensibles según el rol de administración/gerencia o ventas.

## Implementación
- Supabase Auth con correo y contraseña, sesión persistente y renovación automática.
- Perfil activo vinculado a auth.users; RLS permite leer únicamente el propio perfil.
- Paneles React independientes para administrador y vendedor.
- Permisos mínimos: ambos consultan inventario de prueba, ninguno modifica stock directamente.
- Tablas heredadas aisladas hasta implementar los módulos correspondientes.

## Evidencias técnicas (4 de diciembre de 2026)
Pruebas SQL con rol authenticated e identidades simuladas, sin registrar credenciales ni identificadores personales:
- Administrador: 30 referencias y un perfil propio, rol admin.
- Vendedor: 30 referencias y un perfil propio, rol vendedor; sin privilegios de modificación de rol o inventario.
- Identidad sin perfil: cero referencias y perfiles.
- 19 tablas con RLS; cero tablas con permisos directos UPDATE o TRUNCATE para anon/authenticated.

## Pruebas de aceptación pendientes
1. Compilar y ejecutar lint en el incremento actual.
2. Iniciar sesión con ambos roles y comprobar menús diferentes.
3. Recargar y volver al área interna; conservar sesión.
4. Cerrar sesión y recargar; no recuperar acceso.
5. Rechazar credenciales incorrectas.
6. Probar recuperación ante fallo de consulta del perfil.
7. Validar restricciones administrativas de cada nueva operación del M02/M03.

## Riesgos y límites
El asesor de seguridad señala tres funciones heredadas con search_path mutable y protección de contraseñas filtradas deshabilitada. Tablas heredadas sin políticas permanecen aisladas. No se afirma que el sistema esté listo para producción. Los datos de ensayo no son evidencias de validación operativa en tienda.

## Siguiente incremento
M02: modelo definitivo de presentaciones, compras, existencias cerradas y abiertas, precios diferenciados, movimientos y ventas atómicas. Mantener los datos heredados y de prueba separados de los datos operativos.

## 2026-12-11 — Continuidad de sesión y navegación
- Se identificó que cada evento Auth con sesión activaba cargando y desmontaba el panel, perdiendo formularios. Se mantiene el panel durante la revalidación del mismo usuario; cambio de usuario, ausencia de sesión o fallo de perfil retiran el acceso (df56c9c).
- Se conserva únicamente la pantalla pública y el módulo administrativo por perfil en sessionStorage, con lista de valores permitidos y fallback (e5845f4, a8eb2bd, 68e27de).
- No se guardan borradores de formularios en almacenamiento local. Una recarga real recupera la pantalla, pero puede perder datos no guardados. Prueba de navegador, compilación y lint pendientes; no se confirma todavía la causa exacta de la vuelta a la portada reportada.

## 2026-12-11 — Gestión de empleados y restablecimiento de contraseña
- Directorio integrado con perfiles existentes y alta de vendedores mediante Edge Function gestion-empleados. Usuario confirmó el alta de un segundo vendedor; SQL confirmó perfil activo, vínculo Auth y correo confirmado. Inicio de sesión aún no confirmado.
- Restablecimiento administrativo mediante auth.admin.updateUserById: verificación de token y perfil admin activo en servidor, destino restringido a vendedor activo vinculado, política de contraseña y doble entrada en interfaz. No se cambia el identificador del usuario ni su historial; no se devuelven claves ni hashes. Edge Function v2 desplegada (ab6c63e), interfaz b43296a.
- Pendiente: prueba real de restablecimiento e inicio de sesión, rechazo de solicitudes de vendedores, build/lint, auditoría persistente de cambios de credenciales, revocación estricta de sesiones existentes, cambio obligatorio de contraseña inicial y recuperación autónoma. No se ha cambiado ninguna contraseña durante la implementación.
