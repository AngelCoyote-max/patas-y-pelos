import type { Product } from '../types/product'
import { formatPrice, formatStock, isAvailable } from '../utils/productFormat'
import { ReferencePhoto, type PhotoKind } from './ReferencePhoto'

// Iniciando la tarjeta: el tipo de producto determina la fotografía referencial.
export function ProductCard({ product }: { product: Product }) {
  const available = isAvailable(product)
  const kind: PhotoKind = product.category === 'Arenas' ? 'litter' : product.category === 'Alimentos húmedos' ? 'wet' : product.category === 'Alimentos secos' || product.category === 'Snacks' ? 'dry' : 'accessory'
  return <article className="tile product-card">
    <ReferencePhoto kind={kind} />
    {/* Información comercial derivada del catálogo, sin duplicar datos. */}
    <span className="eyebrow">{product.brand} · {product.category}</span>
    <h3>{product.name}</h3>
    <p>{product.description}</p>
    <p className="product-presentation">{product.presentation}</p>
    <strong className="product-price">{formatPrice(product.priceCentavos)} <small>/{product.unit === 'g' ? 'kg' : 'unidad'}</small></strong>
    <span className={available ? 'stock-tag available' : 'stock-tag unavailable'}>{available ? 'Disponible · ' + formatStock(product) : 'No disponible'}</span>
  </article>
}
