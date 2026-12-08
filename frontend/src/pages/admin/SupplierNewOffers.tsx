import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export const categorias=[['seco_perro','Alimento seco perro'],['seco_gato','Alimento seco gato'],['humedo_perro','Alimento húmedo perro'],['humedo_gato','Alimento húmedo gato'],['arena','Arenas'],['snack','Snacks'],['accesorio','Accesorios'],['ropa','Ropa'],['casa','Casas y camas'],['collar','Collares y arneses'],['juguete','Juguetes'],['rascador','Rascadores'],['higiene','Higiene y champús'],['otro','Otros']] as const
export type Categoria=typeof categorias[number][0]
type Oferta={id:string;nombre:string;marca:string;categoria:Categoria;etapa:string|null;tamano:string|null;condicion:string|null;variante:string|null;presentacion:string;costo_centavos:number;activo:boolean}
type Historial={id:string;oferta_id:string;anterior_centavos:number|null;nuevo_centavos:number;fecha:string;motivo:string|null}
export const inicial={nombre:'',marca:'',categoria:'seco_perro' as Categoria,etapa:'',tamano:'',condicion:'',variante:'',presentacion:'',costo:'',motivo:''}
const bs=(n:number)=>(n/100).toFixed(2)
export const opciones:Record<string,string[]>={arena:['Aglomerante','No aglomerante','Sílice','Vegetal','Perfumada','Sin perfume'],snack:['Galletas','Premios','Dentales','Palitos','Liofilizados'],ropa:['Polera','Abrigo','Suéter','Impermeable','Vestido'],casa:['Casa','Cama','Cueva'],collar:['Collar','Arnés','Correa'],juguete:['Pelota','Mordedor','Peluches','Interactivo'],rascador:['Poste','Torre','Cartón'],higiene:['Champú','Acondicionador','Cepillo','Toallitas','Perfume'],otro:[],accesorio:['Collar','Pala','Arenero','Casita','Juguete','Arnés','Correa','Comedero','Bebedero','Cama','Transportadora','Rascador']}
// Consultas externas separadas del estado para cumplir las reglas de React.
async function consultar(id:string){
 if(!supabase)throw new Error('Sin conexión')
 const a=await supabase.from('m02_proveedor_ofertas_nuevas').select('*').eq('proveedor_id',id).order('nombre')
 if(a.error)throw a.error
 const ofertas=(a.data??[]) as Oferta[]
 if(!ofertas.length)return {ofertas,historial:[] as Historial[]}
 const h=await supabase.from('m02_proveedor_ofertas_nuevas_historial').select('*').in('oferta_id',ofertas.map(o=>o.id)).order('fecha',{ascending:false})
 if(h.error)throw h.error
 return {ofertas,historial:(h.data??[]) as Historial[]}
}
export function SupplierNewOffers({proveedorId}:{proveedorId:string}){
 const [form,setForm]=useState(inicial)
 const [ofertas,setOfertas]=useState<Oferta[]>([])
 const [historial,setHistorial]=useState<Historial[]>([])
 const [edicion,setEdicion]=useState<string>()
 const [ocupado,setOcupado]=useState(true)
 const [error,setError]=useState('')
 const [aviso,setAviso]=useState('')
 const aplicar=useCallback((r:Awaited<ReturnType<typeof consultar>>)=>{setOfertas(r.ofertas);setHistorial(r.historial)},[])
 useEffect(()=>{
  let vigente=true
  void consultar(proveedorId).then(r=>{if(vigente)aplicar(r)}).catch(()=>{if(vigente)setError('No se pudieron cargar las ofertas nuevas.')}).finally(()=>{if(vigente)setOcupado(false)})
  return ()=>{vigente=false}
 },[proveedorId,aplicar])
 const alimento=form.categoria.startsWith('seco_')||form.categoria.startsWith('humedo_')||form.categoria==='snack'
 const perro=form.categoria.endsWith('_perro')
 const valido=/^\d+(\.\d{1,2})?$/.test(form.costo)&&Number(form.costo)>0&&Number(form.costo)<=1000000
 const cambiar=(k:keyof typeof inicial,v:string)=>setForm(a=>({...a,[k]:v}))
 async function guardar(){
  if(ocupado||!valido||!supabase||(!edicion&&(!form.nombre.trim()||!form.marca.trim()||!form.presentacion.trim())))return
  setOcupado(true);setError('');setAviso('')
  try{
   const costo={costo_centavos:Math.round(Number(form.costo)*100),motivo:form.motivo.trim()||null}
   const r=edicion?await supabase.from('m02_proveedor_ofertas_nuevas').update(costo).eq('id',edicion).select('id').single():await supabase.from('m02_proveedor_ofertas_nuevas').insert({...costo,proveedor_id:proveedorId,nombre:form.nombre.trim(),marca:form.marca.trim(),categoria:form.categoria,etapa:alimento?form.etapa||null:null,tamano:perro?form.tamano||null:null,condicion:alimento?form.condicion||null:null,variante:form.variante.trim()||null,presentacion:form.presentacion.trim()}).select('id').single()
   if(r.error)throw r.error
   aplicar(await consultar(proveedorId));setForm(inicial);setEdicion(undefined);setAviso('Oferta guardada correctamente.')
  }catch(e){setError(typeof e==='object'&&e!==null&&'code' in e&&e.code==='23505'?'Esta oferta ya existe. Modifica su costo.':'No se pudo guardar la oferta. Revisa los datos y permisos.')}
  finally{setOcupado(false)}
 }
 return <fieldset disabled={ocupado} style={{display:'grid',gap:'.7rem'}}>
 <legend>Productos nuevos ofrecidos (sin ingreso a inventario)</legend>
 {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
 {ofertas.map(o=><article key={o.id}><strong>{o.marca} · {o.nombre}</strong><p>{[categorias.find(c=>c[0]===o.categoria)?.[1],o.etapa,o.tamano,o.condicion,o.variante,o.presentacion].filter(Boolean).join(' · ')} · Bs {bs(o.costo_centavos)}</p><button type="button" onClick={()=>{setEdicion(o.id);setForm({...inicial,costo:bs(o.costo_centavos)})}}>Modificar costo</button></article>)}
 <h4>{edicion?'Actualizar costo':'Agregar producto ofrecido'}</h4>
 {!edicion&&<>
 <label>Nombre del producto *<input maxLength={150} value={form.nombre} onChange={e=>cambiar('nombre',e.target.value)}/></label>
 <label>Marca *<input maxLength={100} value={form.marca} onChange={e=>cambiar('marca',e.target.value)} placeholder="Sin marca, si corresponde"/></label>
 <label>Categoría<select value={form.categoria} onChange={e=>setForm(a=>({...a,categoria:e.target.value as Categoria,etapa:'',tamano:'',condicion:'',variante:''}))}>{categorias.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
 {alimento&&<><label>Etapa<select value={form.etapa} onChange={e=>cambiar('etapa',e.target.value)}><option value="">No especificada</option><option value="cachorro">Cachorro / gatito</option><option value="adulto">Adulto</option><option value="senior">Senior</option><option value="todas">Todas las edades</option></select></label>
 {perro&&<label>Tamaño de raza<select value={form.tamano} onChange={e=>cambiar('tamano',e.target.value)}><option value="">No especificado</option><option value="pequena">Pequeña</option><option value="mediana">Mediana</option><option value="grande">Grande</option><option value="todas">Todas</option></select></label>}
 <label>Condición<select value={form.condicion} onChange={e=>cambiar('condicion',e.target.value)}><option value="">No especificada</option><option value="regular">Regular</option><option value="castrado">Castrado / esterilizado</option><option value="otra">Otra</option></select></label></>}
 <label>Variante / tipo / sabor<input list="variantes-oferta" maxLength={150} value={form.variante} onChange={e=>cambiar('variante',e.target.value)} placeholder="Selecciona o escribe una variante"/><datalist id="variantes-oferta">{(opciones[form.categoria]??['Pollo','Carne','Pescado','Salmón','Cordero','Control de peso']).map(v=><option key={v} value={v}/>)}</datalist></label>
 <label>Presentación *<input maxLength={100} value={form.presentacion} onChange={e=>cambiar('presentacion',e.target.value)} placeholder="Ej. saco 15 kg, sachet 85 g, unidad"/></label>
 </>}
 <label>Costo de compra (Bs) *<input type="number" min="0.01" max="1000000" step="0.01" value={form.costo} onChange={e=>cambiar('costo',e.target.value)}/></label>
 <label>Motivo / observación<input maxLength={500} value={form.motivo} onChange={e=>cambiar('motivo',e.target.value)}/></label>
 <button type="button" disabled={!valido||(!edicion&&(!form.nombre.trim()||!form.marca.trim()||!form.presentacion.trim()))} onClick={()=>void guardar()}>Guardar {edicion?'costo':'producto ofrecido'}</button>
 {edicion&&<button type="button" onClick={()=>{setEdicion(undefined);setForm(inicial)}}>Cancelar</button>}
 <h4>Historial de costos de productos nuevos</h4>
 {historial.map(h=><p key={h.id}>{ofertas.find(o=>o.id===h.oferta_id)?.nombre} · {new Date(h.fecha).toLocaleString('es-BO',{timeZone:'America/La_Paz'})} · {h.anterior_centavos===null?'Alta':'Bs '+bs(h.anterior_centavos)} → Bs {bs(h.nuevo_centavos)} · {h.motivo??'Sin motivo'}</p>)}
 </fieldset>
}
