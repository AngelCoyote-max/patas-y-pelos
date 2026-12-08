import { useCallback, useEffect, useState } from 'react'
import { SupplierNewOffers } from './SupplierNewOffers'
import { supabase } from '../../lib/supabase'

type Contacto={id:string;nombre:string;telefono:string|null;zona:string|null;activo:boolean}
type Producto={sku:string;marca:string;variedad:string;peso_envase_g:number|null;unidades_caja:number|null;volumen_envase_ml:number|null}
type Oferta={sku:string;costo_centavos:number;activo:boolean}
type Precio={id:string;sku:string;anterior_centavos:number|null;nuevo_centavos:number;fecha:string;motivo:string|null}
const diasSemana=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']
const moneda=(n:number)=>(n/100).toFixed(2)
// Consultar datos externos sin modificar el estado de React.
async function consultarAbastecimiento(proveedorId:string){
  if(!supabase)throw new Error('Sin conexión')
  const r=await Promise.all([
   supabase.from('m02_proveedor_contactos').select('*').eq('proveedor_id',proveedorId),
   supabase.from('catalogo_preparacion').select('sku,marca,variedad,peso_envase_g,unidades_caja,volumen_envase_ml').order('marca'),
   supabase.from('m02_proveedor_ofertas').select('sku,costo_centavos,activo').eq('proveedor_id',proveedorId),
   supabase.from('m02_proveedor_precios_historial').select('*').eq('proveedor_id',proveedorId).order('fecha',{ascending:false}),
   supabase.from('m02_proveedor_visitas').select('*').eq('proveedor_id',proveedorId).maybeSingle(),
   supabase.from('m02_proveedor_marcas').select('marca').eq('proveedor_id',proveedorId)])
  for(const x of r)if(x.error)throw x.error
 return r
}
export function SupplierSupply({proveedorId}:{proveedorId:string}){
 const [contactos,setContactos]=useState<Contacto[]>([])
 const [catalogo,setCatalogo]=useState<Producto[]>([])
 const [ofertas,setOfertas]=useState<Oferta[]>([])
 const [historial,setHistorial]=useState<Precio[]>([])
 const [marcas,setMarcas]=useState<string[]>([])
 const [marca,setMarca]=useState('')
 const [nombre,setNombre]=useState('')
 const [telefono,setTelefono]=useState('')
 const [zona,setZona]=useState('')
 const [dias,setDias]=useState<number[]>([])
 const [frecuencia,setFrecuencia]=useState('variable')
 const [horario,setHorario]=useState('')
 const [modalidad,setModalidad]=useState('presencial')
 const [sku,setSku]=useState('')
 const [costo,setCosto]=useState('')
 const [motivo,setMotivo]=useState('')
 const [ocupado,setOcupado]=useState(true)
 const [error,setError]=useState('')
 const [aviso,setAviso]=useState('')
 // Aplicar únicamente resultados de consultas completadas.
 const aplicar=useCallback((r:Awaited<ReturnType<typeof consultarAbastecimiento>>)=>{
  setContactos((r[0].data??[]) as Contacto[]);setCatalogo((r[1].data??[]) as Producto[])
  setOfertas((r[2].data??[]) as Oferta[]);setHistorial((r[3].data??[]) as Precio[])
  const v=r[4].data as {dias:number[];frecuencia:string;horario:string|null;modalidad:string}|null
  if(v){setDias(v.dias);setFrecuencia(v.frecuencia);setHorario(v.horario??'');setModalidad(v.modalidad)}
  setMarcas(((r[5].data??[]) as {marca:string}[]).map(x=>x.marca))
 },[])
 // Ignorar respuestas de una vista que ya fue desmontada.
 useEffect(()=>{
  let vigente=true
  void consultarAbastecimiento(proveedorId).then(r=>{if(vigente)aplicar(r)})
   .catch(()=>{if(vigente)setError('No se pudo cargar el abastecimiento.')})
   .finally(()=>{if(vigente)setOcupado(false)})
  return ()=>{vigente=false}
 },[proveedorId,aplicar])
 async function operar(fn:()=>PromiseLike<{error:unknown}>){
  if(ocupado)return
  setOcupado(true);setError('');setAviso('')
  try{const r=await fn();if(r.error)throw r.error;aplicar(await consultarAbastecimiento(proveedorId));setAviso('Cambios guardados.')}
  catch{setError('No se pudo completar la operación. Revisa datos, permisos y conexión.')}
  finally{setOcupado(false)}
 }
 const etiqueta=(s:string)=>{const p=catalogo.find(x=>x.sku===s);return p?[p.sku,p.marca,p.variedad,p.peso_envase_g?p.peso_envase_g/1000+' kg':p.unidades_caja?p.unidades_caja+' unidades':p.volumen_envase_ml?p.volumen_envase_ml+' ml':''].join(' · '):s}
 return <section style={{display:'grid',gap:'1rem',padding:'1rem'}}>
 <h3>Abastecimiento y contactos</h3>
 {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
 <fieldset disabled={ocupado} style={{display:'grid',gap:'.6rem'}}>
 <legend>Preventistas y contactos</legend>
 {contactos.map(c=><div key={c.id}><strong>{c.nombre}</strong> · {c.telefono??'Sin teléfono'} · {c.zona??'Sin zona'} · {c.activo?'Activo':'Inactivo'} <button type="button" onClick={()=>void operar(()=>supabase!.from('m02_proveedor_contactos').update({activo:!c.activo}).eq('id',c.id))}>{c.activo?'Desactivar':'Reactivar'}</button></div>)}
 <label>Nombre<input maxLength={150} value={nombre} onChange={e=>setNombre(e.target.value)}/></label>
 <label>Teléfono opcional<input type="tel" maxLength={40} value={telefono} onChange={e=>setTelefono(e.target.value)}/></label>
 <label>Zona<input maxLength={150} value={zona} onChange={e=>setZona(e.target.value)}/></label>
 <button type="button" disabled={!nombre.trim()} onClick={()=>void operar(()=>supabase!.from('m02_proveedor_contactos').insert({proveedor_id:proveedorId,nombre:nombre.trim(),telefono:telefono.trim()||null,zona:zona.trim()||null}))}>Agregar contacto</button>
 </fieldset>
 <fieldset disabled={ocupado} style={{display:'grid',gap:'.6rem'}}>
 <legend>Visitas comerciales</legend>
 <label>Frecuencia<select value={frecuencia} onChange={e=>setFrecuencia(e.target.value)}>{['semanal','quincenal','mensual','variable','solicitud'].map(x=><option key={x}>{x}</option>)}</select></label>
 {diasSemana.map((d,i)=><label key={d}><input type="checkbox" checked={dias.includes(i+1)} onChange={e=>setDias(a=>e.target.checked?[...a,i+1]:a.filter(x=>x!==i+1))}/>{d}</label>)}
 <label>Horario aproximado<input maxLength={150} value={horario} onChange={e=>setHorario(e.target.value)}/></label>
 <label>Modalidad<select value={modalidad} onChange={e=>setModalidad(e.target.value)}>{['presencial','whatsapp','llamada','mixta'].map(x=><option key={x}>{x}</option>)}</select></label>
 <button type="button" disabled={!dias.length&&!['variable','solicitud'].includes(frecuencia)} onClick={()=>void operar(()=>supabase!.from('m02_proveedor_visitas').upsert({proveedor_id:proveedorId,dias:['variable','solicitud'].includes(frecuencia)?[]:dias,frecuencia,horario:horario.trim()||null,modalidad}))}>Guardar visitas</button>
 </fieldset>
 <fieldset disabled={ocupado}><legend>Marcas suministradas</legend><p>{marcas.join(', ')||'Sin marcas registradas'}</p>
 <label>Marca<input maxLength={100} value={marca} onChange={e=>setMarca(e.target.value)}/></label>
 <button type="button" disabled={!marca.trim()||marcas.includes(marca.trim())} onClick={()=>void operar(()=>supabase!.from('m02_proveedor_marcas').insert({proveedor_id:proveedorId,marca:marca.trim()}))}>Agregar marca</button></fieldset>
 <fieldset disabled={ocupado} style={{display:'grid',gap:'.6rem'}}>
 <legend>Productos ofrecidos y costos por envase</legend>
 {ofertas.map(o=><div key={o.sku}>{etiqueta(o.sku)} · Bs {moneda(o.costo_centavos)} · {o.activo?'Activo':'Inactivo'} <button type="button" onClick={()=>{setSku(o.sku);setCosto(moneda(o.costo_centavos));setMotivo('')}}>Modificar costo</button> <button type="button" onClick={()=>void operar(()=>supabase!.from('m02_proveedor_ofertas').update({activo:!o.activo}).eq('proveedor_id',proveedorId).eq('sku',o.sku))}>{o.activo?'Desactivar':'Reactivar'}</button></div>)}
 <label>Producto<select value={sku} onChange={e=>{setSku(e.target.value);setCosto('');setMotivo('')}}><option value="">Seleccionar presentación</option>{catalogo.map(p=><option key={p.sku} value={p.sku}>{etiqueta(p.sku)}</option>)}</select></label>
 <label>Costo por envase (Bs)<input type="number" min="0.01" max="1000000" step="0.01" value={costo} onChange={e=>setCosto(e.target.value)}/></label>
 <label>Motivo opcional<input maxLength={500} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label>
 <button type="button" disabled={!sku||!/^\d+(\.\d{1,2})?$/.test(costo)||Number(costo)<=0||Number(costo)>1000000} onClick={()=>void operar(()=>{const datos={costo_centavos:Math.round(Number(costo)*100),motivo:motivo.trim()||null};return ofertas.some(o=>o.sku===sku)?supabase!.from('m02_proveedor_ofertas').update(datos).eq('proveedor_id',proveedorId).eq('sku',sku):supabase!.from('m02_proveedor_ofertas').insert({...datos,proveedor_id:proveedorId,sku})})}>Guardar costo</button>
 </fieldset>
 <SupplierNewOffers proveedorId={proveedorId}/>
 <h4>Historial de precios de productos del catálogo</h4>
 {historial.map(h=><p key={h.id}>{etiqueta(h.sku)} · {new Date(h.fecha).toLocaleString('es-BO',{timeZone:'America/La_Paz'})} · {h.anterior_centavos===null?'Alta': 'Bs '+moneda(h.anterior_centavos)} → Bs {moneda(h.nuevo_centavos)} · {h.motivo??'Sin motivo'}</p>)}
 </section>
}
