import { supabase } from '../lib/supabase'

export type Perfil = { id: string; nombre_completo: string; rol: 'admin' | 'vendedor'; activo: boolean }

// Supabase Auth administra los tokens y renueva la sesión.
export async function iniciarSesion(email: string, password: string): Promise<void> {
  if (!supabase) throw new Error('Falta configurar Supabase.')
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

// Consultamos solo las columnas autorizadas; RLS verifica la identidad.
export async function obtenerPerfil(): Promise<Perfil> {
  if (!supabase) throw new Error('Falta configurar Supabase.')
  const { data, error } = await supabase.from('usuarios_administrativos')
    .select('id,nombre_completo,rol,activo').single()
  if (error || !data || !data.activo || !['admin', 'vendedor'].includes(data.rol)) {
    throw new Error('Cuenta sin autorización para el área interna.')
  }
  return data as Perfil
}

// Cerramos la sesión del dispositivo actual.
export async function cerrarSesion(): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}
