import type { Product } from '../types/product'
import { formatPrice, formatStock, isAvailable } from '../utils/productFormat'

export function ProductCard({ product }: { product: Product }) {
  const available = isAvailable(product)
  const symbol = product.category === 'Arenas' ? '🧺' : product.category === 'Accesorios' ? '🦴' : '🥣'
  return <article className="tile product-card">
    <div className="product-visual" aria-hidden="true"><span>{symbol}</span><small>{product.brand}</small></div>
    <span className="eyebrow">{product.brand} · {product.category}</span>
    <h3>{product.name}</h3>
    <p>{product.description}</p>
    <p className="product-presentation">{product.presentation}</p>
    <strong className="product-price">{formatPrice(product.priceCentavos)} <small>/{product.unit === 'g' ? 'kg' : 'unidad'}</small></strong>
    <span className={available ? 'stock-tag available' : 'stock-tag unavailable'}>{available ? 'Disponible · ' + formatStock(product) : 'No disponible'}</span>
  </article>
}
