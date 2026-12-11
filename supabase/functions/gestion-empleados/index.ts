import { createClient } from 'npm:@supabase/supabase-js@2.119.2'

const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'}
const respuesta=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers})
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return respuesta(405,{error:'Método no permitido'})
 try{
  const token=req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  if(!token)return respuesta(401,{error:'Sesión requerida'})
  // La clave privilegiada permanece exclusivamente en el servidor.
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data:{user},error:authError}=await db.auth.getUser(token)
  if(authError||!user)return respuesta(401,{error:'Sesión inválida'})
  const {data:actor,error:actorError}=await db.from('usuarios_administrativos').select('id,rol,activo').eq('auth_user_id',user.id).maybeSingle()
  if(actorError||!actor?.activo||actor.rol!=='admin')return respuesta(403,{error:'Solo administración activa'})
  const raw=await req.text()
  if(raw.length>16000)return respuesta(413,{error:'Solicitud demasiado extensa'})
  let b
  try{b=JSON.parse(raw)}catch{return respuesta(400,{error:'JSON inválido'})}
  if(!b||typeof b!=='object')return respuesta(400,{error:'Solicitud inválida'})
  // Registrar operaciones completadas sin guardar contraseñas.
  async function auditar(empleado:string,accion:string){
   const {error}=await db.from('m01_empleados_auditoria').insert({actor_id:actor.id,empleado_id:empleado,accion})
   if(error){console.error('No se pudo registrar auditoría de empleados',accion);return false}
   return true
  }
  if(b.accion==='auditoria'){
   const {data,error}=await db.from('m01_empleados_auditoria').select('id,actor_id,empleado_id,accion,fecha').order('fecha',{ascending:false}).limit(100)
   if(error)return respuesta(500,{error:'No se pudo consultar auditoría'})
   return respuesta(200,{auditoria:data})
  }
  // No se devuelve ningún hash, token ni contraseña.
  if(b.accion==='listar'){
   const {data,error}=await db.from('usuarios_administrativos').select('id,nombre_completo,email,rol,activo,auth_user_id,fecha_creacion').order('nombre_completo')
   if(error)return respuesta(500,{error:'No se pudo consultar empleados'})
   return respuesta(200,{empleados:data.map(p=>({id:p.id,nombre:p.nombre_completo,email:p.email,rol:p.rol,activo:p.activo,vinculado:!!p.auth_user_id,fecha:p.fecha_creacion}))})
  }
  const nombre=typeof b.nombre==='string'?b.nombre.trim():''
  if(b.accion==='crear'){
   const email=typeof b.email==='string'?b.email.trim().toLowerCase():''
   const password=typeof b.password==='string'?b.password:''
   if(!nombre||nombre.length>150||email.length>150||!/^\S+@\S+\.\S+$/.test(email)||password.length<12||password.length>72||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||! /[^A-Za-z0-9]/.test(password))return respuesta(400,{error:'Nombre, correo válido y contraseña de 12 a 72 caracteres con mayúscula, minúscula, número y símbolo requeridos'})
   const {data:existente,error:consulta}=await db.from('usuarios_administrativos').select('id').ilike('email',email.replaceAll('%','\\%').replaceAll('_','\\_')).limit(1)
   if(consulta)return respuesta(500,{error:'No se pudo verificar el correo'})
   if(existente.length)return respuesta(409,{error:'Correo ya registrado'})
   // El rol es fijo: el cliente no puede crear administradores.
   const {data,error}=await db.auth.admin.createUser({email,password,email_confirm:true})
   if(error||!data.user)return respuesta(400,{error:'No se pudo crear la cuenta. Verifica correo y política de contraseña'})
   const uid=data.user.id
   const perfil=await db.from('usuarios_administrativos').insert({nombre_completo:nombre,email,rol:'vendedor',activo:true,auth_user_id:uid}).select('id').single()
   if(perfil.error){
    // Compensar el alta incompleta; una cuenta sin perfil no obtiene permisos.
    const limpieza=await db.auth.admin.deleteUser(uid)
    if(limpieza.error)console.error('Alta incompleta: requiere revisión administrativa',uid)
    return respuesta(500,{error:'No se pudo vincular el perfil; revisa el directorio antes de reintentar'})
   }
   return respuesta(201,{id:perfil.data.id,auditoriaRegistrada:await auditar(perfil.data.id,'crear')})
  }
  // Restablecimiento exclusivo para vendedores activos y vinculados.
  if(b.accion==='restablecer'){
   if(typeof b.id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.id))return respuesta(400,{error:'Empleado inválido'})
   const password=typeof b.password==='string'?b.password:''
   if(password.length<12||new TextEncoder().encode(password).length>72||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||! /[^A-Za-z0-9]/.test(password))return respuesta(400,{error:'Contraseña inválida'})
   const {data:destino,error:consulta}=await db.from('usuarios_administrativos').select('auth_user_id').eq('id',b.id).eq('rol','vendedor').eq('activo',true).not('auth_user_id','is',null).maybeSingle()
   if(consulta||!destino?.auth_user_id)return respuesta(403,{error:'Vendedor activo no disponible'})
   const {error}=await db.auth.admin.updateUserById(destino.auth_user_id,{password})
   if(error)return respuesta(400,{error:'No se pudo restablecer la contraseña'})
   return respuesta(200,{ok:true,auditoriaRegistrada:await auditar(b.id,'restablecer')})
  }
  if(b.accion==='editar'||b.accion==='estado'){
   if(typeof b.id!=='string'||! /^[0-9a-f-]{36}$/i.test(b.id))return respuesta(400,{error:'Empleado inválido'})
   if(b.accion==='editar'&&(!nombre||nombre.length>150))return respuesta(400,{error:'Nombre inválido'})
   if(b.accion==='estado'&&typeof b.activo!=='boolean')return respuesta(400,{error:'Estado inválido'})
   // Exclusivamente vendedores vinculados; nunca modificar administradores.
   const cambios=b.accion==='editar'?{nombre_completo:nombre}:{activo:b.activo}
   const {error}=await db.from('usuarios_administrativos').update(cambios).eq('id',b.id).eq('rol','vendedor').not('auth_user_id','is',null).select('id').single()
   if(error)return respuesta(400,{error:'No se pudo modificar el vendedor'})
   return respuesta(200,{ok:true,auditoriaRegistrada:await auditar(b.id,b.accion==='editar'?'editar':b.activo?'activar':'desactivar')})
  }
  return respuesta(400,{error:'Acción desconocida'})
 }catch{return respuesta(500,{error:'No se pudo completar la operación'})}
})
