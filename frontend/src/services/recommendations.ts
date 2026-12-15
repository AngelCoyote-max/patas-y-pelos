import type { Product, Size, LifeStage } from '../types/product'
import { isAvailable } from '../utils/productFormat'

// Iniciando el perfil: los datos permanecen en memoria, sin enviarse a servicios externos.
export interface PetProfile {
  species: 'Perro' | 'Gato'
  breed: string
  stage: Exclude<LifeStage, 'Todas'>
  size: Size
  weight: string
  activity: 'Baja' | 'Moderada' | 'Alta'
  restrictions: 'No' | 'Sí' | 'No sé'
}

// Iniciando la selección: solo alimentos del catálogo compartido, con stock,
// especie, etapa de vida y tamaño compatibles según fichas simuladas.
// No se calcula nutrición, ración ni se atribuye superioridad clínica a una marca.
export function recommendProducts(products: readonly Product[], profile: PetProfile): Product[] {
  if (profile.restrictions !== 'No') return []
  return products.filter(product =>
    (product.category === 'Alimentos secos' || product.category === 'Alimentos húmedos') &&
    product.species === profile.species &&
    product.stage === profile.stage &&
    isAvailable(product) &&
    (profile.species === 'Gato' || product.size === 'Todos' ||
      (profile.size !== 'Todos' && product.size === profile.size))
  )
}
