import { supabase } from '../lib/supabase'

export type Fraccionamiento = {id:string; sku:string; fecha:string; envases:number; factor_envase:number; unidad:string; cerrados_antes:number; cerrados_despues:number; sueltos_antes:number; sueltos_despues:number}

// El servidor valida existencias y conserva el total físico del producto.
export async function fraccionar(id:string,sku:string,envases:number){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {error}=await supabase.rpc('m02_fraccionar',{p_id:id,p_sku:sku,p_envases:envases})
  if(error)throw error
}
export async function consultarFraccionamientos(){
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.from('m02_fraccionamientos').select('*').order('fecha',{ascending:false}).limit(50)
  if(error)throw error
  return data as Fraccionamiento[]
}
