import { supabase } from '../lib/supabase'

export type Inventario = {
  sku: string; marca: string; variedad: string; categoria: string
  unidad: 'g' | 'unidad'; stock: number; minimo: number
  precio_centavos: number; precio_confirmado: boolean
}

// Consultamos la vista protegida; nunca usamos credenciales administrativas.
export async function consultarInventario(): Promise<Inventario[]> {
  if (!supabase) throw new Error('Conexión no configurada.')
  const { data, error } = await supabase.from('panel_inventario_demo')
    .select('sku,marca,variedad,categoria,unidad,stock,minimo,precio_centavos,precio_confirmado')
    .order('marca').order('sku')
  if (error) throw error
  return data as Inventario[]
}
