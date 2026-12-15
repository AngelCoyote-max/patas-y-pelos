import type { Product } from '../types/product'

const numberFormat = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 3 })
export function formatPrice(centavos: number) {
  return 'Bs ' + new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(centavos / 100)
}
export function formatStock(product: Product) {
  return product.unit === 'g' ? numberFormat.format(product.stock / 1000) + ' kg' : numberFormat.format(product.stock) + ' unidades'
}
// Permite compartir la misma condición de disponibilidad entre catálogo y recomendador.
export function isAvailable(product: Product) {
  return product.stock >= (product.unit === 'g' ? 250 : 1)
}
