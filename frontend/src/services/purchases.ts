import { supabase } from '../lib/supabase'

export type LineaPedido = { sku: string; cantidad: number; costo_centavos: number }
export type Pedido = { id: string; numero: number; proveedor_nombre: string; estado: string; creado_en: string }
export type DetallePedido = { pedido_id: string; sku: string; cantidad: number; unidad: string; factor_envase: number }

// El servidor registra todas las líneas juntas o revierte la operación completa.
export async function crearPedido(id: string, proveedor: string, lineas: LineaPedido[]) {
  if (!supabase) throw new Error('Conexión no configurada.')
  const { data, error } = await supabase.rpc('m02_crear_pedido',{p_id:id,p_proveedor:proveedor,p_lineas:lineas})
  if(error) throw error
  return Number(data)
}

export async function consultarPedidos() {
  if (!supabase) throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.from('m02_pedidos').select('id,numero,proveedor_nombre,estado,creado_en').order('numero',{ascending:false})
  if(error)throw error
  return data as Pedido[]
}

export async function consultarDetalle(id:string) {
  if (!supabase) throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.from('m02_pedido_detalle').select('*').eq('pedido_id',id)
  if(error)throw error
  return data as DetallePedido[]
}

export function codigoPedido(n:number) { return 'PED-'+String(n).padStart(6,'0') }
