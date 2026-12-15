import { supabase } from '../lib/supabase'

type Saldo = {
  sku: string; unidad: 'g' | 'unidad'; factor_envase: number
  cerrados: number; sueltos: number; minimo: number
  precio_fraccion_centavos: number | null; precio_cerrado_centavos: number | null
  validado: boolean
}
export type Configuracion = Saldo & { marca: string; variedad: string; categoria: string }

// Unimos datos autorizados por SKU, sin utilizar claves privilegiadas.
export async function consultarConfiguracion(): Promise<Configuracion[]> {
  if (!supabase) throw new Error('Conexión no configurada.')
  const [saldos, catalogo] = await Promise.all([
    supabase.from('m02_existencias').select('*'),
    supabase.from('catalogo_preparacion').select('sku,marca,variedad,categoria').order('marca').order('sku'),
  ])
  if (saldos.error || catalogo.error) throw new Error('No se pudo consultar la configuración.')
  const mapa = new Map((saldos.data as Saldo[]).map(p => [p.sku, p]))
  return catalogo.data.flatMap(c => {
    const saldo = mapa.get(c.sku)
    return saldo ? [{ ...saldo, ...c }] : []
  })
}

// Exigimos una fila devuelta: RLS puede bloquear una edición sin lanzar error.
export async function guardarConfiguracion(sku: string, fraccion: number | null, cerrado: number | null, minimo: number): Promise<Saldo> {
  if (!supabase) throw new Error('Conexión no configurada.')
  const { data, error } = await supabase.from('m02_existencias')
    .update({ precio_fraccion_centavos: fraccion, precio_cerrado_centavos: cerrado, minimo })
    .eq('sku', sku).select('*').single()
  if (error || !data) throw new Error('No se autorizó la actualización.')
  return data as Saldo
}
