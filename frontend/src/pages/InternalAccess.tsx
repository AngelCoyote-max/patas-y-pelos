import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { iniciarSesion, cerrarSesion, obtenerPerfil } from '../services/auth'
import type { Perfil } from '../services/auth'
import { AdminDashboard } from './admin/AdminDashboard'
import { SellerDashboard } from './seller/SellerDashboard'
import './InternalAccess.css'

export function InternalAccess() {
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)

  // Restauramos la sesión y validamos el perfil protegido por RLS.
  useEffect(() => {
    if (!supabase) return
    let activo = true
    let revision = 0
    let usuarioActual: string | undefined
    let temporizador: ReturnType<typeof setTimeout> | undefined
    const cliente = supabase
    async function validar(actual: number) {
      try {
        const perfilActual = await obtenerPerfil()
        if (activo && actual === revision) { setPerfil(perfilActual); setError('') }
      } catch {
        if (activo && actual === revision) { setPerfil(null); setError('No se pudo verificar el acceso autorizado.') }
      } finally {
        if (activo && actual === revision) setCargando(false)
      }
    }
    // Diferimos consultas fuera del callback de autenticación.
    const { data: { subscription } } = cliente.auth.onAuthStateChange((_evento, sesion) => {
      if (!activo) return
      clearTimeout(temporizador)
      const actual = ++revision
      if (!sesion) { usuarioActual = undefined; setPerfil(null); setCargando(false) }
      else {
        // Renovar el token del mismo usuario no debe desmontar su formulario.
        if (usuarioActual !== sesion.user.id) {
          usuarioActual = sesion.user.id
          setPerfil(null)
          setCargando(true)
        }
        // Se vuelve a validar el perfil incluso al regresar a la pestaña.
        temporizador = setTimeout(() => { if (activo && actual === revision) void validar(actual) }, 0)
      }
    })
    return () => { activo = false; clearTimeout(temporizador); subscription.unsubscribe() }
  }, [])

  // Enviamos credenciales solo al proveedor de autenticación.
  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setOcupado(true); setError('')
    try { await iniciarSesion(email.trim(), password) }
    catch { setError('No se pudo iniciar sesión. Revisa tus credenciales o conexión.') }
    finally { setPassword(''); setOcupado(false) }
  }
  async function salir() {
    setOcupado(true); setError('')
    try { await cerrarSesion(); setPerfil(null) }
    catch { setError('No se pudo cerrar sesión. Intenta nuevamente.') }
    finally { setOcupado(false) }
  }

  if (!supabase) return <section className="section"><h1>Área interna</h1><p>Falta configurar la conexión con Supabase.</p></section>
  if (cargando) return <section className="section" role="status">Verificando sesión…</section>
  if (perfil) return <section className="section">
    <h1>{perfil.rol === 'admin' ? 'Panel administrativo' : 'Panel de ventas'}</h1>
    <p>Bienvenido, {perfil.nombre_completo}.</p>
    {perfil.rol === 'admin' ? <AdminDashboard key={perfil.id} perfil={perfil} /> : <SellerDashboard key={perfil.id} perfil={perfil} />}
    {error && <p role="alert">{error}</p>}
    <button disabled={ocupado} onClick={salir}>Cerrar sesión</button>
  </section>
  return <section className="section"><form className="login-form" onSubmit={entrar}>
    <h1>Área interna</h1><p>Acceso exclusivo para personal autorizado.</p>
    <label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
    <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
    {error && <p role="alert">{error}</p>}
    {error && <button type="button" disabled={ocupado} onClick={salir}>Restablecer sesión</button>}
    <button disabled={ocupado} type="submit">{ocupado ? 'Ingresando…' : 'Iniciar sesión'}</button>
  </form></section>
}
