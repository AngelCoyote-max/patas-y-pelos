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
