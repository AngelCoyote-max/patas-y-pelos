# Patas y Pelos — Prototipo académico

**Autor:** AngelCoyote-max  
**Asignatura:** Taller de Grado I.

Propuesta de sistema web para la gestión comercial de una tienda de mascotas. El título académico definitivo está pendiente de aprobación.

## Problema y objetivo
La venta fraccionada y el control de existencias requieren un registro consistente. Se propone un sistema que centralice ventas, inventario, catálogo y apoyo a la reposición. Los beneficiarios previstos son personal, administración y clientes.

## Tecnologías actuales
React, Vite, TypeScript, CSS y ESLint. Git y GitHub para control de versiones.

## Ejecución local
Desde la raíz del repositorio, con Node.js y npm compatibles con las dependencias instaladas:
```bash
cd frontend
npm ci
npm run dev
```
Abrir la dirección local indicada en la terminal. Para comprobar el código: `npm run lint` y `npm run build`.

## Estado y alcance
El prototipo contiene navegación, pantallas preliminares y un catálogo interactivo con 69 fichas comerciales ficticias, búsqueda y filtros por especie, categoría y disponibilidad. El catálogo utiliza una fuente de datos tipada en `frontend/src/mocks/products.ts`; aún no demuestra una venta funcional. La guía «Conozcamos a tu peludito» filtra alimentos disponibles por especie, etapa y tamaño declarado, y evita sugerencias si hay restricciones o incertidumbre. Peso y actividad se recogen únicamente como contexto. No se evalúa la calidad nutricional. Se prevé añadir un escenario de venta fraccionada con datos ficticios, actualización de stock y validación de cantidades. La evaluación futura comprobará navegación, cálculo de cantidades y rechazo de ventas sin stock. No existe autenticación real, base de datos conectada, pronóstico validado ni integración Gemini. No introducir información real.

Supabase, PostgreSQL, Gemini y Docker se contemplan para etapas posteriores. Las marcas son referencias de comercios bolivianos (EnvíosPet, Petkorp, Hipermaxi y PET SMART), no un inventario confirmado de Patas y Pelos. Las fotografías son genéricas por categoría, no fotografías de cada marca, y sus créditos y licencias se incluyen en la interfaz y en docs/FOTOGRAFIAS.md. Véase CHANGELOG.md para el historial de cambios.
