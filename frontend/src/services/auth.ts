// Conexión HTTP con Supabase: usamos únicamente la clave pública.
const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')
const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '')

export type Perfil = { id: string; nombre_completo: string; rol: 'admin' | 'vendedor'; activo: boolean }

export const configurado = url.startsWith('https://') && key.startsWith('sb_publishable_')

// Autenticamos y consultamos el perfil protegido por RLS.
// No persistimos tokens ni contraseñas en el almacenamiento del navegador.
export async function iniciarSesion(email: string, password: string): Promise<{ perfil: Perfil; token: string }> {
  if (!configurado) throw new Error('Falta configurar Supabase.')
  const respuesta = await fetch(url + '/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!respuesta.ok) throw new Error('No se pudo iniciar sesión. Verifica tus credenciales.')
  const sesion = await respuesta.json()
  if (typeof sesion.access_token !== 'string') throw new Error('Sesión inválida.')
  const token: string = sesion.access_token
  try {
    const consulta = await fetch(url + '/rest/v1/usuarios_administrativos?select=id,nombre_completo,rol,activo', {
      headers: { apikey: key, Authorization: 'Bearer ' + token },
    })
    if (!consulta.ok) throw new Error('No se pudo verificar el perfil.')
    const perfiles = await consulta.json() as Perfil[]
    const perfil = perfiles[0]
    if (perfiles.length !== 1 || !perfil?.activo || !['admin', 'vendedor'].includes(perfil.rol)) {
      throw new Error('Cuenta sin autorización para el área interna.')
    }
    return { perfil, token }
  } catch (error) {
    await cerrarSesion(token).catch(() => undefined)
    throw error
  }
}

// Solicitamos la revocación de la sesión actual en Supabase.
export async function cerrarSesion(token: string): Promise<void> {
  const respuesta = await fetch(url + '/auth/v1/logout?scope=local', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + token },
  })
  if (!respuesta.ok) throw new Error('No se pudo revocar la sesión remota.')
}
