import { useState } from 'react'
import type { Product, Category, Species } from '../types/product'
import { ProductCard } from '../components/ProductCard'
import { isAvailable } from '../utils/productFormat'

// Normalización compartida para búsquedas con o sin tildes.
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim()

const categories: Category[] = ['Alimentos secos','Alimentos húmedos','Arenas','Accesorios','Snacks','Higiene']

export function Catalog({ products, initialFilters = {} }: { products: readonly Product[]; initialFilters?: {species?:Species;category?:Category;query?:string} }) {
  // Iniciando los controles de búsqueda y filtros del catálogo.
  const [query, setQuery] = useState(initialFilters.query??'')
  const [species, setSpecies] = useState<Species | 'Todos'>(initialFilters.species??'Todos')
  const [category, setCategory] = useState<Category | 'Todas'>(initialFilters.category??'Todas')
  const [brand, setBrand] = useState('Todas')
  const brands = [...new Set(products.map(product => product.brand))].sort((a,b)=>a.localeCompare(b,'es'))
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const resetFilters = () => { setQuery(''); setSpecies('Todos'); setCategory('Todas'); setBrand('Todas'); setOnlyAvailable(false) }
  // Los filtros son derivados de la fuente compartida; no se duplican existencias.
  const filtered = products.filter(product =>
    (species === 'Todos' || product.species === species || product.species === 'Ambos') &&
    (category === 'Todas' || product.category === category) &&
    (brand === 'Todas' || product.brand === brand) &&
    (!onlyAvailable || isAvailable(product)) &&
    terms.every(term => normalize([product.name, product.brand, product.description, product.category, product.species, product.presentation].join(' ')).includes(term))
  )

  return <section className="section catalog">
    <span className="eyebrow">ENCUENTRA SUS FAVORITOS</span>
    <h1>Catálogo de productos</h1>
    <p>Explora alimentos y accesorios. Los precios, presentaciones y saldos de esta muestra son ficticios.</p>
    <div className="catalog-filters">
      <label>Buscar producto o marca<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Ej. Cibau, arena..." /></label>
      <label>Mascota<select value={species} onChange={event=>setSpecies(event.target.value as Species | 'Todos')}><option>Todos</option><option>Perro</option><option>Gato</option></select></label>
      <label>Categoría<select value={category} onChange={event=>setCategory(event.target.value as Category | 'Todas')}><option>Todas</option>{categories.map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Marca<select value={brand} onChange={event=>setBrand(event.target.value)}><option>Todas</option>{brands.map(item=><option key={item}>{item}</option>)}</select></label>
      <label className="check-filter"><input type="checkbox" checked={onlyAvailable} onChange={event=>setOnlyAvailable(event.target.checked)} />Solo disponibles</label>
      <button type="button" onClick={resetFilters}>Limpiar filtros</button>
    </div>
    <p role="status">{filtered.length} productos encontrados</p>
    {filtered.length ? <div className="cards">{filtered.map(product=><ProductCard key={product.id} product={product} />)}</div> : <div className="empty"><h2>No encontramos productos</h2><p>Prueba con otros filtros.</p><button onClick={resetFilters}>Limpiar filtros</button></div>}
  </section>
}
