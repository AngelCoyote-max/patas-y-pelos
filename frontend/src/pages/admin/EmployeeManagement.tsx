import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

type Empleado={id:string;nombre:string;email:string;rol:string;activo:boolean;vinculado:boolean;fecha:string}
type Evento={id:string;actor_id:string;empleado_id:string;accion:string;fecha:string}
type Respuesta={empleados?:Empleado[];auditoria?:Evento[];auditoriaRegistrada?:boolean;error?:string}
// La función remota valida la identidad y el rol en cada solicitud.
async function solicitar(datos:Record<string,unknown>):Promise<Respuesta>{
 if(!supabase)throw new Error('Sin conexión')
 const {data,error}=await supabase.functions.invoke<Respuesta>('gestion-empleados',{body:datos})
 if(error||!data||data.error)throw new Error('No se pudo completar la operación. Verifica los datos, permisos y conexión.')
 return data
}
export function EmployeeManagement(){
 const [lista,setLista]=useState<Empleado[]>([])
 const [historial,setHistorial]=useState<Evento[]>([])
 const [verHistorial,setVerHistorial]=useState(false)
 const [nombre,setNombre]=useState('')
 const [email,setEmail]=useState('')
 const [password,setPassword]=useState('')
 const [edicion,setEdicion]=useState<string>()
 const [restablecer,setRestablecer]=useState<Empleado>()
 const [confirmacion,setConfirmacion]=useState('')
 const [ocupado,setOcupado]=useState(true)
 const [error,setError]=useState('')
 const [aviso,setAviso]=useState('')
 useEffect(()=>{
  let vigente=true
  void solicitar({accion:'listar'}).then(r=>{if(vigente)setLista(r.empleados??[])}).catch(()=>{if(vigente)setError('No se pudo cargar el directorio de empleados.')}).finally(()=>{if(vigente)setOcupado(false)})
  return ()=>{vigente=false}
 },[])
 function limpiar(){setNombre('');setEmail('');setPassword('');setEdicion(undefined);setRestablecer(undefined);setConfirmacion('')}
 async function operar(datos:Record<string,unknown>,mensaje:string){
  if(ocupado)return
  setOcupado(true);setError('');setAviso('')
  try{
   const resultado=await solicitar(datos)
   limpiar();setAviso(resultado.auditoriaRegistrada===false?mensaje+' Advertencia: no se pudo registrar la auditoría.':mensaje)
   setVerHistorial(false)
   const r=await solicitar({accion:'listar'});setLista(r.empleados??[])
  }catch{setError('No se pudo confirmar la operación o actualizar el directorio. Revisa los datos antes de reintentar.')}
  finally{setPassword('');setConfirmacion('');setOcupado(false)}
 }
 // Consultar la bitácora únicamente cuando administración la solicita.
 async function abrirHistorial(){
  if(ocupado)return
  if(verHistorial){setVerHistorial(false);return}
  setOcupado(true);setError('')
  try{const r=await solicitar({accion:'auditoria'});setHistorial(r.auditoria??[]);setVerHistorial(true)}
  catch{setError('No se pudo consultar el historial de empleados.')}
  finally{setOcupado(false)}
 }
 const etiqueta=(id:string)=>lista.find(p=>p.id===id)?.nombre??id
 function guardar(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(restablecer){
   if(password!==confirmacion){setError('Las contraseñas no coinciden.');return}
   if(password.length<12||new TextEncoder().encode(password).length>72||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||! /[^A-Za-z0-9]/.test(password)){setError('Usa al menos 12 caracteres, máximo 72 bytes, mayúscula, minúscula, número y símbolo.');return}
   if(window.confirm('¿Restablecer la contraseña de '+restablecer.nombre+'? La contraseña anterior dejará de servir para nuevos ingresos.'))void operar({accion:'restablecer',id:restablecer.id,password},'Contraseña restablecida. El vendedor puede iniciar sesión con la nueva clave.')
   return
  }
  if(!nombre.trim()){setError('Escribe el nombre completo.');return}
  if(!edicion&&(password.length<12||password.length>72||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||! /[^A-Za-z0-9]/.test(password))){setError('La contraseña requiere 12 a 72 caracteres, mayúscula, minúscula, número y símbolo.');return}
  void operar(edicion?{accion:'editar',id:edicion,nombre}:{accion:'crear',nombre,email,password},edicion?'Nombre actualizado.':'Cuenta de vendedor creada.')
 }
 return <section className="role-card" style={{display:'grid',gap:'1rem'}}>
 <h2>Gestión de empleados</h2>
 <p>Cuentas individuales para identificar al responsable de cada operación.</p>
 {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
 <form onSubmit={guardar}><fieldset disabled={ocupado} style={{display:'grid',gap:'.7rem'}}>
 <legend>{restablecer?'Restablecer contraseña':edicion?'Editar vendedor':'Registrar vendedor'}</legend>
 {restablecer?<><p>Vendedor: {restablecer.nombre} · {restablecer.email}</p><label>Nueva contraseña<input type="password" required minLength={12} maxLength={72} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirmar nueva contraseña<input type="password" required autoComplete="new-password" maxLength={72} value={confirmacion} onChange={e=>setConfirmacion(e.target.value)}/></label><p>Usa al menos 12 caracteres, mayúscula, minúscula, número y símbolo. Comunica la clave de forma privada.</p><button type="submit">Guardar nueva contraseña</button><button type="button" onClick={limpiar}>Cancelar</button></>:<>
 <label>Nombre completo<input required maxLength={150} value={nombre} onChange={e=>setNombre(e.target.value)}/></label>
 {!edicion&&<><label>Correo electrónico<input type="email" required maxLength={150} autoComplete="off" value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <label>Contraseña inicial<input type="password" required minLength={12} maxLength={72} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
 <p>Usa una contraseña exclusiva con mayúscula, minúscula, número y símbolo. Entrégala de forma privada al vendedor.</p></>}
 <button type="submit">{edicion?'Guardar nombre':'Crear cuenta de vendedor'}</button>
 {edicion&&<button type="button" onClick={limpiar}>Cancelar edición</button>}
 </>}
 </fieldset></form>
 <h3>Empleados registrados</h3>
 {ocupado&&<p role="status">Procesando…</p>}
 {lista.map(p=><article key={p.id} style={{borderBottom:'1px solid #ccc',padding:'.7rem 0'}}>
 <strong>{p.nombre}</strong><p>{p.email} · {p.rol==='admin'?'Administración':p.rol==='vendedor'?'Vendedor':p.rol} · {p.vinculado?(p.activo?'Activo':'Inactivo'):'Sin cuenta vinculada'}</p>
 {p.rol==='vendedor'&&p.vinculado&&<><button type="button" disabled={ocupado} onClick={()=>{limpiar();setEdicion(p.id);setNombre(p.nombre);setError('');setAviso('')}}>Editar nombre</button>{' '}
 {p.activo&&<button type="button" disabled={ocupado} onClick={()=>{limpiar();setRestablecer(p);setError('');setAviso('')}}>Restablecer contraseña</button>}{' '}
 <button type="button" disabled={ocupado} onClick={()=>{if(window.confirm(p.activo?'¿Desactivar vendedor? Se conservará su historial.':'¿Reactivar vendedor?'))void operar({accion:'estado',id:p.id,activo:!p.activo},'Estado actualizado.')}}>{p.activo?'Desactivar':'Reactivar'}</button></>}
 </article>)}
 <button type="button" disabled={ocupado} aria-expanded={verHistorial} onClick={()=>void abrirHistorial()}>{verHistorial?'Ocultar historial':'Ver historial de operaciones'}</button>
 {verHistorial&&<div><h3>Últimas 100 operaciones administrativas</h3>
 {!historial.length&&<p>No hay operaciones registradas desde la habilitación de la bitácora.</p>}
 {historial.map(h=><article key={h.id}><strong>{({crear:'Alta de vendedor',editar:'Edición de nombre',activar:'Reactivación',desactivar:'Desactivación',restablecer:'Restablecimiento de contraseña'} as Record<string,string>)[h.accion]??h.accion}</strong><p>{new Date(h.fecha).toLocaleString('es-BO',{timeZone:'America/La_Paz'})} · Responsable: {etiqueta(h.actor_id)} · Empleado: {etiqueta(h.empleado_id)}</p></article>)}</div>}
 </section>
}
