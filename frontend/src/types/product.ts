export type Species = 'Perro' | 'Gato' | 'Ambos'
export type LifeStage = 'Cachorro' | 'Adulto' | 'Senior' | 'Todas'
export type Category = 'Alimentos secos' | 'Alimentos húmedos' | 'Arenas' | 'Accesorios'

export interface Product {
  id: string
  brand: string
  name: string
  species: Species
  stage: LifeStage
  category: Category
  presentation: string
  // La unidad base es el gramo para productos a granel y la unidad para los demás.
  unit: 'g' | 'unidad'
  stock: number
  priceCentavos: number
  description: string
}
