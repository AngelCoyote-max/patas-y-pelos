import { supabase } from '../lib/supabase'

export type Ranking = {sku:string;marca:string;variedad:string;categoria:string;unidad:string;ingresos:number;envases:number;sueltos:number;cantidad_base:number;operaciones:number}
export type Reporte = {operaciones:number;total:number;efectivo:number;qr:number;ticket:number;ranking:Ranking[];dias:{dia:string;operaciones:number;ingresos:number}[]}

// El servidor agrega todas las ventas del período y verifica el rol.
export async function consultarReporte(desde:string,hasta:string):Promise<Reporte>{
  if(!supabase)throw new Error('Conexión no configurada.')
  const {data,error}=await supabase.rpc('m03_reporte_ventas',{p_desde:desde,p_hasta:hasta})
  if(error)throw error
  return data as Reporte
}
