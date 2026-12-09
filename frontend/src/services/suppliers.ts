import { supabase } from '../lib/supabase'

export type DatosProveedor = {
  tipo: 'fabricante' | 'distribuidor' | 'independiente'; observaciones: string | null;
  nombre: string; nit: string | null; contacto: string | null;
  telefono: string | null; email: string | null; direccion: string | null
}
export type Proveedor = DatosProveedor & { id: string; activo: boolean; archivado: boolean; creado_en: string }

// RLS autoriza exclusivamente a los administradores activos.
export async function consultarProveedores(): Promise<Proveedor[]> {
  if (!supabase) throw new Error('Conexión no configurada.')
  const { data, error } = await supabase.from('m02_proveedores').select('*').order('nombre')
  if (error) throw error
  return data as Proveedor[]
}

export async function guardarProveedor(datos: DatosProveedor, id?: string): Promise<Proveedor> {
  if (!supabase) throw new Error('Conexión no configurada.')
  const consulta = id ? supabase.from('m02_proveedores').update(datos).eq('id',id) : supabase.from('m02_proveedores').insert(datos)
  const { data, error } = await consulta.select('*').single()
  if (error) throw error
  return data as Proveedor
}

export async function cambiarEstadoProveedor(id: string, activo: boolean): Promise<Proveedor> {
  if (!supabase) throw new Error('Conexión no configurada.')
  const { data, error } = await supabase.from('m02_proveedores').update({ activo }).eq('id',id).select('*').single()
  if (error) throw error
  return data as Proveedor
}

// Retirar del directorio sin borrar compras ni auditoría.
export async function archivarProveedor(id:string,archivado:boolean):Promise<Proveedor>{
 if(!supabase)throw new Error('Conexión no configurada.')
 const {data,error}=await supabase.from('m02_proveedores').update({archivado,activo:false}).eq('id',id).select('*').single()
 if(error)throw error
 return data as Proveedor
}

export type OfertaInicial={nombre:string;marca:string;categoria:string;etapa:string|null;tamano:string|null;condicion:string|null;variante:string|null;presentacion:string;costo_centavos:number;motivo:string|null}
// Alta conjunta: el servidor revierte todas las filas si alguna oferta falla.
export async function registrarProveedorConOfertas(datos:DatosProveedor,ofertas:OfertaInicial[]):Promise<Proveedor>{
 if(!supabase)throw new Error('Conexión no configurada.')
 const {data,error}=await supabase.rpc('m02_registrar_proveedor_con_ofertas',{p_datos:datos,p_ofertas:ofertas})
 if(error)throw error
 return data as Proveedor
}

// Consultar días y guardar datos básicos junto con las ofertas iniciales.
export async function consultarDiasProveedores():Promise<Record<string,number[]>>{
 if(!supabase)throw new Error('Sin conexión.')
 const {data,error}=await supabase.from('m02_proveedor_visitas').select('proveedor_id,dias')
 if(error)throw error
 return Object.fromEntries((data??[]).map(v=>[v.proveedor_id,v.dias]))
}
export async function guardarProveedorSimple(id:string|undefined,nombre:string,cel:string,dias:number[],ofertas:OfertaInicial[]):Promise<Proveedor>{
 if(!supabase)throw new Error('Sin conexión.')
 const {data,error}=await supabase.rpc('m02_guardar_proveedor_simple',{p_id:id??null,p_nombre:nombre,p_cel:cel||null,p_dias:dias,p_ofertas:ofertas})
 if(error)throw error
 return data as Proveedor
}
