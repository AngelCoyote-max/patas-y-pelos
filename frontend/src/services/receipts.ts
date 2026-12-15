import { supabase } from '../lib/supabase'

export type Recepcion = {id:string; pedido_id:string; estado:'pendiente'|'autorizada'|'rechazada'; recibido_en:string; recibido_por:string; resuelto_en:string|null; resuelto_por:string|null}
export type LineaRecepcion = {sku:string; cantidad:number}
export type DetalleRecepcion = LineaRecepcion & {recepcion_id:string; pedido_id:string}

// Las operaciones de escritura se validan y ejecutan exclusivamente en PostgreSQL.
export async function consultarRecepciones(pedido:string) {
  if(!supabase) throw new Error('Conexión no configurada.')
  const [r,d]=await Promise.all([
    supabase.from('m02_recepciones').select('*').eq('pedido_id',pedido).order('recibido_en',{ascending:false}),
    supabase.from('m02_recepcion_detalle').select('*').eq('pedido_id',pedido),
  ])
  if(r.error||d.error)throw new Error('No se pudieron consultar las recepciones.')
  return {recepciones:r.data as Recepcion[],detalles:d.data as DetalleRecepcion[]}
}
export async function registrarRecepcion(id:string,pedido:string,lineas:LineaRecepcion[]) {
  if(!supabase)throw new Error('Conexión no configurada.')
  const {error}=await supabase.rpc('m02_registrar_recepcion',{p_id:id,p_pedido:pedido,p_lineas:lineas})
  if(error)throw error
}
export async function resolverRecepcion(id:string,autorizar:boolean) {
  if(!supabase)throw new Error('Conexión no configurada.')
  const {error}=await supabase.rpc('m02_resolver_recepcion',{p_id:id,p_autorizar:autorizar})
  if(error)throw error
}
