import { consultarConfiguracion } from './productConfig'

export type Inventario = {
  sku: string; marca: string; variedad: string; categoria: string
  unidad: 'g' | 'unidad'; stock: number; minimo: number
  precio_centavos: number | null; precio_cerrado_centavos: number | null; factor_envase: number; cerrados: number; sueltos: number; precio_confirmado: boolean
}

// El inventario y el carrito de ensayo comparten la configuración M02.
// El precio por envase se incorporará al flujo de ventas cerradas.
export async function consultarInventario(): Promise<Inventario[]> {
  const datos = await consultarConfiguracion()
  return datos.map(p => ({
    sku: p.sku, marca: p.marca, variedad: p.variedad, categoria: p.categoria,
    unidad: p.unidad, stock: p.cerrados * p.factor_envase + p.sueltos,
    minimo: p.minimo, precio_centavos: p.precio_fraccion_centavos, precio_cerrado_centavos: p.precio_cerrado_centavos,
    factor_envase:p.factor_envase,cerrados:p.cerrados,sueltos:p.sueltos,
    precio_confirmado: p.validado,
  }))
}
