type IdentidadProducto = { marca: string; variedad: string; categoria: string }

// La categoría identifica la especie; evitamos duplicarla si ya figura en la variedad.
export function nombreProducto(p: IdentidadProducto): string {
  const especie = p.categoria === 'seco_gato' ? 'Gato' : p.categoria === 'seco_perro' ? 'Perro' : ''
  const marca = p.marca === 'Sin especificar' ? '' : p.marca.trim()
  let variedad = p.variedad.trim()
  if (especie) variedad = variedad.replace(new RegExp('^' + especie + 's?\\s+', 'i'), '')
  if (p.marca.toLowerCase() === 'monello' && especie === 'Gato' && /^castrado$/i.test(variedad)) variedad = 'Castrados'
  return [marca, especie, variedad].filter(Boolean).join(' ')
}

// La búsqueda admite nombres escritos sin tildes.
export function normalizarBusqueda(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}
