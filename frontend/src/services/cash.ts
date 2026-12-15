import { supabase } from '../lib/supabase'

export type Caja = {id:string; apertura_en:string; cierre_en:string|null; fondo_centavos:number; ventas_efectivo:number; ventas_qr:number; egresos_efectivo:number; saldo_centavos:number; contado_centavos:number|null; esperado_cierre_centavos:number|null}
export type Venta = {id:string; fecha:string; metodo:string; total_centavos:number}
export type LineaVenta = {sku:string; modo:'fraccion'|'cerrado'; cantidad:number; precio_centavos:number}

// Los importes se calculan en centavos y la base de datos valida cada operación.
export async function consultarCajas(){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.from('m02_resumen_caja').select('*').order('apertura_en',{ascending:false}).limit(30)
  if(error)throw error
  return data as Caja[]
}
export async function cajaAbierta(){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.from('m02_cajas').select('id').is('cierre_en',null).maybeSingle()
  if(error)throw error
  return data?.id as string|undefined
}
export async function abrirCaja(id:string,fondo:number){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {error}=await supabase.rpc('m02_abrir_caja',{p_id:id,p_fondo:fondo})
  if(error)throw error
}
export async function cerrarCaja(id:string,contado:number){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.rpc('m02_cerrar_caja',{p_id:id,p_contado:contado})
  if(error)throw error
  return Number(data)
}
export async function confirmarVenta(id:string,caja:string,metodo:string,lineas:LineaVenta[],total:number){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.rpc('m02_confirmar_venta',{p_id:id,p_caja:caja,p_metodo:metodo,p_lineas:lineas,p_total:total})
  if(error)throw error
  return Number(data)
}
export async function consultarVentas(){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.from('m02_ventas').select('id,fecha,metodo,total_centavos').order('fecha',{ascending:false}).limit(100)
  if(error)throw error
  return data as Venta[]
}
export const dinero=(n:number)=>'Bs '+(n/100).toFixed(2)
export function centavos(valor:string){
  return /^\d+(\.\d{1,2})?$/.test(valor)?Math.round(Number(valor)*100):NaN
}
