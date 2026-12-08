import { useState } from 'react'
import { categorias, inicial, opciones } from './supplierOfferConfig'
import type { Categoria } from './supplierOfferConfig'
import type { OfertaInicial } from '../../services/suppliers'

// Las ofertas permanecen en memoria hasta confirmar el registro completo.
export function SupplierOfferDraft({ofertas,onChange,onPending}:{ofertas:OfertaInicial[];onChange:(v:OfertaInicial[])=>void;onPending:(v:boolean)=>void}){
 const [form,setForm]=useState(inicial)
 const [edicion,setEdicion]=useState<number|null>(null)
 const [error,setError]=useState('')
 const alimento=form.categoria.startsWith('seco_')||form.categoria.startsWith('humedo_')||form.categoria==='snack'
 const perro=form.categoria.endsWith('_perro')
 const valido=Boolean(form.nombre.trim()&&form.presentacion.trim()&&/^\d+(\.\d{1,2})?$/.test(form.costo)&&Number(form.costo)>0&&Number(form.costo)<=1000000)
 function cambiar(k:keyof typeof inicial,v:string){setForm(a=>({...a,[k]:v}));onPending(true)}
 function limpiar(){setForm(inicial);setEdicion(null);setError('');onPending(false)}
 function agregar(){
  if(!valido)return
  const o:OfertaInicial={nombre:form.nombre.trim(),marca:form.marca.trim()||'Sin marca',categoria:form.categoria,etapa:alimento?form.etapa||null:null,tamano:perro?form.tamano||null:null,condicion:alimento?form.condicion||null:null,variante:form.variante.trim()||null,presentacion:form.presentacion.trim(),costo_centavos:Math.round(Number(form.costo)*100),motivo:form.motivo.trim()||null}
  const clave=(p:OfertaInicial)=>[p.nombre,p.marca,p.categoria,p.etapa,p.tamano,p.condicion,p.variante,p.presentacion].map(v=>(v??'').trim().toLowerCase()).join('|')
  if(ofertas.some((p,i)=>i!==edicion&&clave(p)===clave(o))){setError('Producto repetido. Edita la oferta existente.');return}
  if(edicion===null&&ofertas.length>=200){setError('Máximo 200 ofertas por registro.');return}
  onChange(edicion===null?[...ofertas,o]:ofertas.map((p,i)=>i===edicion?o:p));limpiar()
 }
 function editar(i:number){const o=ofertas[i];setEdicion(i);setForm({nombre:o.nombre,marca:o.marca,categoria:o.categoria as Categoria,etapa:o.etapa??'',tamano:o.tamano??'',condicion:o.condicion??'',variante:o.variante??'',presentacion:o.presentacion,costo:(o.costo_centavos/100).toFixed(2),motivo:o.motivo??''});onPending(true)}
 return <fieldset style={{display:'grid',gap:'.7rem',padding:'1rem'}}>
 <legend>Catálogo de productos ofrecidos (opcional)</legend>
 <p>Agrega todos los productos y sus costos de compra antes de registrar el proveedor. No se modifica el inventario.</p>
 {ofertas.map((o,i)=><article key={i}><strong>{o.marca} · {o.nombre}</strong><p>{[categorias.find(c=>c[0]===o.categoria)?.[1],o.etapa,o.tamano,o.condicion,o.variante,o.presentacion].filter(Boolean).join(' · ')} · Bs {(o.costo_centavos/100).toFixed(2)}</p><button type="button" disabled={edicion!==null} onClick={()=>editar(i)}>Editar</button> <button type="button" disabled={edicion!==null} onClick={()=>onChange(ofertas.filter((_,j)=>j!==i))}>Quitar</button></article>)}
 <h4>{edicion===null?'Añadir producto':'Editar producto'}</h4>
 <label>Nombre del producto<input maxLength={150} value={form.nombre} onChange={e=>cambiar('nombre',e.target.value)}/></label>
 <label>Marca (opcional)<input maxLength={100} value={form.marca} onChange={e=>cambiar('marca',e.target.value)}/></label>
 <label>Categoría<select value={form.categoria} onChange={e=>{setForm(a=>({...a,categoria:e.target.value as Categoria,etapa:'',tamano:'',condicion:'',variante:''}));onPending(true)}}>{categorias.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
 {alimento&&<><label>Etapa<select value={form.etapa} onChange={e=>cambiar('etapa',e.target.value)}><option value="">No especificada</option><option value="cachorro">Cachorro / gatito</option><option value="adulto">Adulto</option><option value="senior">Senior</option><option value="todas">Todas</option></select></label>
 {perro&&<label>Raza<select value={form.tamano} onChange={e=>cambiar('tamano',e.target.value)}><option value="">No especificada</option><option value="pequena">Pequeña</option><option value="mediana">Mediana</option><option value="grande">Grande</option><option value="todas">Todas</option></select></label>}
 <label>Condición<select value={form.condicion} onChange={e=>cambiar('condicion',e.target.value)}><option value="">No especificada</option><option value="regular">Regular</option><option value="castrado">Castrado / esterilizado</option><option value="otra">Otra</option></select></label></>}
 <label>Variante, tipo, talla o sabor<input list="variantes-borrador" maxLength={150} value={form.variante} onChange={e=>cambiar('variante',e.target.value)}/><datalist id="variantes-borrador">{(opciones[form.categoria]??['Pollo','Carne','Pescado','Salmón','Cordero']).map(v=><option key={v} value={v}/>)}</datalist></label>
 <label>Presentación<input maxLength={100} value={form.presentacion} onChange={e=>cambiar('presentacion',e.target.value)} placeholder="Saco 15 kg, sachet 85 g, talla M, unidad, frasco 250 ml"/></label>
 <label>Costo de compra en Bs<input inputMode="decimal" value={form.costo} onChange={e=>cambiar('costo',e.target.value)} placeholder="0.00"/></label>
 <label>Observación opcional<input maxLength={500} value={form.motivo} onChange={e=>cambiar('motivo',e.target.value)}/></label>
 {error&&<p role="alert">{error}</p>}
 <button type="button" disabled={!valido} onClick={agregar}>{edicion===null?'Agregar a la lista':'Guardar cambios de la oferta'}</button>
 <button type="button" onClick={limpiar}>Limpiar producto</button>
 <p role="status">{ofertas.length} productos preparados para registrar</p>
 </fieldset>
}
