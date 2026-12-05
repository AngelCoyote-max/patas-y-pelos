// Tipos compartidos por catálogo, recomendador e inventario.
export type Species = 'Perro' | 'Gato' | 'Ambos'
export type LifeStage = 'Cachorro' | 'Adulto' | 'Senior' | 'Todas'
export type Category = 'Alimentos secos' | 'Alimentos húmedos' | 'Arenas' | 'Accesorios' | 'Snacks' | 'Higiene'
export type Size = 'Pequeño' | 'Mediano' | 'Grande' | 'Todos'

export interface Product {
  id: string
  brand: string
  name: string
  species: Species
  stage: LifeStage
  category: Category
  size?: Size
  presentation: string
  // Unidad base entera: gramos para granel y unidades para productos envasados.
  unit: 'g' | 'unidad'
  stock: number
  // Precio en centavos por kg o por unidad, según la modalidad de venta.
  priceCentavos: number
  description: string
}
