import { useCallback, useEffect, useState } from 'react'
import { SupplierOfferDraft } from './SupplierOfferDraft'
import { categorias } from './supplierOfferConfig'
import type { OfertaInicial } from '../../services/suppliers'
import { supabase } from '../../lib/supabase'

type Producto=OfertaInicial & {id:string;activo:boolean}
type Vinculado={sku:string;costo_centavos:number;activo:boolean}
type Referencia={sku:string;marca:string;variedad:string;peso_envase_g:number|null;unidades_caja:number|null;volumen_envase_ml:number|null}
type Precio={id:string;oferta_id?:string;sku?:string;anterior_centavos:number|null;nuevo_centavos:number;fecha:string;motivo:string|null}
type FichaProducto={clave:string;origen:'libre'|'sku';id:string;nombre:string;caracteristicas:string;costo:number;activo:boolean}
const bs=(n:number)=>(n/100).toFixed(2)

// Consultamos solo ofertas del proveedor elegido y sus referencias históricas.
async function consultar(id:string){
 if(!supabase)throw new Error('Sin conexión')
 const [libres,vinculados,referencias,historialSku]=await Promise.all([
  supabase.from('m02_proveedor_ofertas_nuevas').select('*').eq('proveedor_id',id).order('nombre'),
  supabase.from('m02_proveedor_ofertas').select('sku,costo_centavos,activo').eq('proveedor_id',id),
  supabase.from('catalogo_preparacion').select('sku,marca,variedad,peso_envase_g,unidades_caja,volumen_envase_ml'),
  supabase.from('m02_proveedor_precios_historial').select('*').eq('proveedor_id',id).order('fecha',{ascending:false})])
 for(const r of [libres,vinculados,referencias,historialSku])if(r.error)throw r.error
 const ofertas=(libres.data??[]) as Producto[]
 const refs=(referencias.data??[]) as Referencia[]
 const productos:FichaProducto[]=ofertas.map(o=>({clave:'libre:'+o.id,origen:'libre',id:o.id,nombre:[o.marca==='Sin marca'?'':o.marca,o.nombre].filter(Boolean).join(' '),caracteristicas:[categorias.find(c=>c[0]===o.categoria)?.[1]??o.categoria,o.variante||[o.etapa,o.tamano,o.condicion].filter(Boolean).join(' · '),o.presentacion].filter(Boolean).join(' · '),costo:o.costo_centavos,activo:o.activo}))
 for(const o of (vinculados.data??[]) as Vinculado[]){
  const p=refs.find(r=>r.sku===o.sku)
  productos.push({clave:'sku:'+o.sku,origen:'sku',id:o.sku,nombre:p?[p.marca,p.variedad].join(' '):o.sku,caracteristicas:p?[o.sku,p.peso_envase_g?p.peso_envase_g/1000+' kg':p.volumen_envase_ml?p.volumen_envase_ml+' ml':'',p.unidades_caja?p.unidades_caja+' unidades':''].filter(Boolean).join(' · '):o.sku,costo:o.costo_centavos,activo:o.activo})
 }
 let precios=(historialSku.data??[]) as Precio[]
 if(ofertas.length){
  const h=await supabase.from('m02_proveedor_ofertas_nuevas_historial').select('*').in('oferta_id',ofertas.map(o=>o.id)).order('fecha',{ascending:false})
  if(h.error)throw h.error
  precios=[...precios,...(h.data??[]) as Precio[]]
 }
 return {productos:productos.sort((x,y)=>x.nombre.localeCompare(y.nombre,'es')),precios:precios.sort((x,y)=>y.fecha.localeCompare(x.fecha))}
}

export function SupplierSupply({proveedorId}:{proveedorId:string}){
 const [vista,setVista]=useState<'productos'|'costos'|'nuevo'>('productos')
 const [productos,setProductos]=useState<FichaProducto[]>([])
 const [historial,setHistorial]=useState<Precio[]>([])
 const [seleccion,setSeleccion]=useState('')
 const [costo,setCosto]=useState('')
 const [motivo,setMotivo]=useState('')
 const [ofertas,setOfertas]=useState<OfertaInicial[]>([])
 const [pendiente,setPendiente]=useState(false)
 const [version,setVersion]=useState(0)
 const [ocupado,setOcupado]=useState(true)
 const [error,setError]=useState('')
 const [aviso,setAviso]=useState('')
 const aplicar=useCallback((r:Awaited<ReturnType<typeof consultar>>)=>{setProductos(r.productos);setHistorial(r.precios)},[])
 useEffect(()=>{
  let vigente=true
  void consultar(proveedorId).then(r=>{if(vigente)aplicar(r)}).catch(()=>{if(vigente)setError('No se pudo cargar la ficha.')}).finally(()=>{if(vigente)setOcupado(false)})
  return ()=>{vigente=false}
 },[proveedorId,aplicar])
 const elegido=productos.find(p=>p.clave===seleccion)
 const numero=costo.trim().replace(',','.')
 function cambiarVista(v:typeof vista){
  if(ocupado)return
  setVista(v);setError('');setAviso('')
 }
 function elegir(clave:string){
  setSeleccion(clave);setCosto(productos.find(p=>p.clave===clave)?bs(productos.find(p=>p.clave===clave)!.costo):'');setMotivo('');setError('')
 }
 // Actualizamos solo el costo de la oferta seleccionada. Los triggers conservan el historial.
 async function guardarCosto(){
  if(ocupado||!supabase)return
  if(!elegido||!/^\d+(\.\d{1,2})?$/.test(numero)||Number(numero)<=0||Number(numero)>1000000){setError('Selecciona un producto e ingresa un costo válido.');return}
  setOcupado(true);setError('');setAviso('')
  try{
   const datos={costo_centavos:Math.round(Number(numero)*100),motivo:motivo.trim()||null}
   const r=elegido.origen==='libre'?await supabase.from('m02_proveedor_ofertas_nuevas').update(datos).eq('proveedor_id',proveedorId).eq('id',elegido.id).eq('costo_centavos',elegido.costo).select('id').single():await supabase.from('m02_proveedor_ofertas').update(datos).eq('proveedor_id',proveedorId).eq('sku',elegido.id).eq('costo_centavos',elegido.costo).select('sku').single()
   if(r.error)throw r.error
   setSeleccion('');setCosto('');setMotivo('');setAviso('Costo guardado.');aplicar(await consultar(proveedorId))
  }catch{setError('No se pudo confirmar el cambio o recargar la ficha. Revisa el costo actual antes de reintentar.')}
  finally{setOcupado(false)}
 }
 // Insertar las nuevas ofertas en una sola operación sin crear inventario.
 async function guardarNuevos(){
  if(ocupado||!supabase)return
  if(pendiente||!ofertas.length){setError(pendiente?'Agrega o limpia el producto pendiente.':'Agrega al menos un producto a la lista.');return}
  setOcupado(true);setError('');setAviso('')
  try{
   const r=await supabase.from('m02_proveedor_ofertas_nuevas').insert(ofertas.map(o=>({...o,proveedor_id:proveedorId})))
   if(r.error)throw r.error
   setOfertas([]);setPendiente(false);setVersion(v=>v+1);setVista('productos');setAviso('Productos agregados correctamente.');aplicar(await consultar(proveedorId))
  }catch(e){setError(typeof e==='object'&&e!==null&&'code' in e&&e.code==='23505'?'Una oferta ya existe. Consulta la ficha y modifica su costo.':'No se pudo confirmar el registro o recargar la ficha. Revisa los productos antes de reintentar.')}
  finally{setOcupado(false)}
 }
 return <section style={{display:'grid',gap:'1rem',padding:'1rem'}}>
 <h3>Ficha del proveedor</h3>
 <nav aria-label="Secciones de la ficha" style={{display:'flex',flexWrap:'wrap',gap:'.5rem'}}>
 <button type="button" disabled={ocupado} aria-pressed={vista==='productos'} onClick={()=>cambiarVista('productos')}>Productos registrados</button>
 <button type="button" disabled={ocupado} aria-pressed={vista==='costos'} onClick={()=>cambiarVista('costos')}>Modificar costo</button>
 <button type="button" disabled={ocupado} aria-pressed={vista==='nuevo'} onClick={()=>cambiarVista('nuevo')}>Agregar nuevo producto</button>
 </nav>
 {ocupado&&<p role="status">Procesando…</p>}{error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
 {vista==='productos'&&<div>
 <h4>Productos registrados ({productos.length})</h4>
 {!ocupado&&!productos.length&&<p>No hay productos registrados.</p>}
 {productos.map(p=><article key={p.clave} style={{padding:'.7rem 0',borderBottom:'1px solid #ddd'}}><strong>{p.nombre}</strong><p>{p.caracteristicas}</p><p>Costo de compra: Bs {bs(p.costo)}{!p.activo?' · Inactivo':''}</p></article>)}
 </div>}
 {vista==='costos'&&<fieldset disabled={ocupado} style={{display:'grid',gap:'.7rem'}}>
 <legend>Modificar costo de compra</legend>
 <label>Producto<select value={seleccion} onChange={e=>elegir(e.target.value)}><option value="">Seleccionar producto</option>{productos.map(p=><option key={p.clave} value={p.clave}>{p.nombre} · {p.caracteristicas}</option>)}</select></label>
 {elegido&&<><p>Costo actual: Bs {bs(elegido.costo)}</p><label>Nuevo costo (Bs)<input inputMode="decimal" value={costo} onChange={e=>setCosto(e.target.value)}/></label><label>Motivo opcional<input maxLength={500} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label><button type="button" onClick={()=>void guardarCosto()}>Guardar nuevo costo</button></>}
 <h4>Historial de costos</h4>
 {historial.filter(h=>!seleccion||(h.oferta_id?'libre:'+h.oferta_id:'sku:'+h.sku)===seleccion).map(h=><p key={(h.oferta_id?'libre:':'sku:')+h.id}>{productos.find(p=>p.clave===(h.oferta_id?'libre:'+h.oferta_id:'sku:'+h.sku))?.nombre} · {new Date(h.fecha).toLocaleString('es-BO',{timeZone:'America/La_Paz'})} · {h.anterior_centavos===null?'Alta':'Bs '+bs(h.anterior_centavos)} → Bs {bs(h.nuevo_centavos)} · {h.motivo??'Sin motivo'}</p>)}
 </fieldset>}
 {/* El borrador permanece montado al cambiar de pestaña de la ficha. */}
 <div hidden={vista!=='nuevo'}><fieldset disabled={ocupado} style={{border:0,padding:0}}><SupplierOfferDraft key={version} ofertas={ofertas} onChange={setOfertas} onPending={setPendiente}/><button type="button" onClick={()=>void guardarNuevos()}>Guardar nuevos productos</button></fieldset></div>
 </section>
}
