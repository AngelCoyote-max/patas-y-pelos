import { useState } from 'react'
import type { OfertaInicial } from '../../services/suppliers'

const categorias=[['seco_perro','Alimento seco perro'],['seco_gato','Alimento seco gato'],['humedo_perro','Alimento húmedo perro'],['humedo_gato','Alimento húmedo gato'],['snack','Snacks'],['arena','Arenas'],['accesorio','Accesorios'],['higiene','Higiene']] as const
const perro=['Cachorro raza pequeña','Cachorro raza mediana','Cachorro raza grande','Adulto raza pequeña','Adulto raza mediana','Adulto raza grande']
const gato=['Gato adulto','Gato cría o bebé','Gato castrado']
const tipos:Record<string,string[]>={snack:['Perro: galletas','Perro: premios blandos','Perro: palitos','Perro: dentales','Perro: huesos comestibles','Perro: carne deshidratada','Perro: liofilizados','Gato: premios cremosos','Gato: premios crocantes','Gato: palitos','Gato: catnip','Gato: dentales','Gato: liofilizados'],accesorio:['Casa','Cama','Plato','Comedero','Bebedero','Collar','Arnés','Correa','Cepillo','Juguete','Rascador','Arenero','Pala','Ropa','Transportadora','Jaula','Bozal','Manta','Cortauñas','Dispensador de bolsas'],higiene:['Champú','Acondicionador','Champú seco','Jabón','Toallitas húmedas','Perfume','Desodorante','Limpiador de oídos','Limpiador de ojos','Pasta dental','Cepillo dental','Bolsas sanitarias','Pañales','Tapetes absorbentes','Limpiador enzimático'],arena:['Piedra grande','Piedra pequeña']}
const inicial={nombre:'',categoria:'',tipo:'',otro:'',sabor:'',peso:'',cantidad:'',envase:'saco',costo:''}
type Borrador=typeof inicial
// Admitir coma decimal y espacios exteriores sin interpretar separadores de miles.
const decimal=(s:string)=>s.trim().replace(',','.')
const positivo=(s:string)=>/^\d+(\.\d{1,3})?$/.test(decimal(s))&&Number(decimal(s))>0&&Number(decimal(s))<=100000
const entero=(s:string)=>/^\d+$/.test(s)&&Number(s)>0&&Number(s)<=100000
// Los datos de presentación se expresan de manera uniforme sin crear existencias.
export function SupplierOfferDraft({ofertas,onChange,onPending}:{ofertas:OfertaInicial[];onChange:(v:OfertaInicial[])=>void;onPending:(v:boolean)=>void}){
 const [form,setForm]=useState<Borrador>(inicial)
 const [edicion,setEdicion]=useState<number|null>(null)
 const [error,setError]=useState('')
 const [borradores,setBorradores]=useState<Borrador[]>([])
 const alimento=form.categoria.startsWith('seco_')||form.categoria.startsWith('humedo_')
 const humedo=form.categoria.startsWith('humedo_')
 const esPerro=form.categoria.endsWith('_perro')
 const arena=form.categoria==='arena'
 const peso=alimento||arena
 const cantidad=humedo||(arena&&form.envase==='paquete')
 const lista=alimento?(esPerro?perro:gato):(tipos[form.categoria]??[])
 // Explicar cada requisito en lugar de bloquear silenciosamente el botón.
 const faltantes:string[]=[]
 if(!form.nombre.trim())faltantes.push('Escribe el nombre del producto.')
 if(!form.categoria)faltantes.push('Selecciona la categoría.')
 if(!form.tipo)faltantes.push('Selecciona la variedad o tipo de producto.')
 if(form.tipo==='Otro'&&!form.otro.trim())faltantes.push('Especifica el tipo de producto.')
 if(peso&&!positivo(form.peso))faltantes.push('Ingresa un peso numérico mayor a cero, sin escribir kg ni g (ej. 7,5).')
 if(cantidad&&!entero(form.cantidad))faltantes.push('Ingresa una cantidad entera de sachets o bolsas mayor a cero.')
 if(!/^\d+(\.\d{1,2})?$/.test(decimal(form.costo))||Number(decimal(form.costo))<=0||Number(decimal(form.costo))>1000000)faltantes.push('Ingresa un costo válido en Bs, mayor a cero y con hasta dos decimales (ej. 320,50).')

 function cambiar(k:keyof Borrador,v:string){setForm(a=>({...a,[k]:v}));setError('');onPending(true)}
 function limpiar(){setForm(inicial);setEdicion(null);setError('');onPending(false)}
 function agregar(){
  if(faltantes.length){setError(faltantes.join(' '));return}
  const variante=form.tipo==='Otro'?form.otro.trim():form.tipo
  const etapa=alimento?(variante.startsWith('Cachorro')||variante.includes('cría')?'cachorro':'adulto'):null
  const tamano=alimento&&esPerro?(variante.endsWith('pequeña')?'pequena':variante.endsWith('mediana')?'mediana':'grande'):null
  const presentacion=humedo?'Caja de '+Number(form.cantidad)+' sachets de '+Number(decimal(form.peso))+' g':alimento?'Saco '+Number(decimal(form.peso))+' kg':arena?(form.envase==='saco'?'Saco '+Number(decimal(form.peso))+' kg':'Paquete de '+Number(form.cantidad)+' bolsas de '+Number(decimal(form.peso))+' kg'):'Unidad'
  const o:OfertaInicial={nombre:form.nombre.trim(),marca:'Sin marca',categoria:form.categoria,etapa,tamano,condicion:alimento&&variante.includes('castrado')?'castrado':null,variante:[variante,form.sabor.trim()].filter(Boolean).join(' · '),presentacion,costo_centavos:Math.round(Number(decimal(form.costo))*100),motivo:null}
  const clave=(p:OfertaInicial)=>[p.nombre,p.categoria,p.variante,p.presentacion].map(v=>(v??'').trim().toLowerCase()).join('|')
  if(ofertas.some((p,i)=>i!==edicion&&clave(p)===clave(o))){setError('Producto repetido. Edita la oferta existente.');return}
  if(edicion===null&&ofertas.length>=200){setError('Máximo 200 productos.');return}
  onChange(edicion===null?[...ofertas,o]:ofertas.map((p,i)=>i===edicion?o:p))
  setBorradores(a=>edicion===null?[...a,form]:a.map((p,i)=>i===edicion?form:p));limpiar()
 }
 return <fieldset style={{display:'grid',gap:'.7rem'}}>
 <legend>Productos ofrecidos</legend>
 {ofertas.map((o,i)=><article key={i}><strong>{o.nombre}</strong><p>{o.variante} · {o.presentacion} · Bs {(o.costo_centavos/100).toFixed(2)}</p><button type="button" disabled={edicion!==null||!borradores[i]} onClick={()=>{setEdicion(i);setForm(borradores[i]);onPending(true)}}>Editar</button> <button type="button" disabled={edicion!==null} onClick={()=>{onChange(ofertas.filter((_,j)=>j!==i));setBorradores(a=>a.filter((_,j)=>j!==i))}}>Quitar</button></article>)}
 <label>Nombre del producto<input maxLength={150} value={form.nombre} onChange={e=>cambiar('nombre',e.target.value)}/></label>
 <label>Opciones de producto<select value={form.categoria} onChange={e=>{setForm(a=>({...inicial,nombre:a.nombre,categoria:e.target.value}));onPending(true)}}><option value="">Seleccionar categoría</option>{categorias.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
 {form.categoria&&<>
 <label>{alimento?'Variedad':'Tipo de producto'}<select value={form.tipo} onChange={e=>cambiar('tipo',e.target.value)}><option value="">Seleccionar</option>{lista.map(t=><option key={t}>{t}</option>)}{!alimento&&!arena&&<option>Otro</option>}</select></label>
 {form.tipo==='Otro'&&<label>Especificar tipo<input maxLength={90} value={form.otro} onChange={e=>cambiar('otro',e.target.value)}/></label>}
 {arena&&<label>Presentación<select value={form.envase} onChange={e=>cambiar('envase',e.target.value)}><option value="saco">Saco</option><option value="paquete">Paquete</option></select></label>}
 {alimento&&<p>Presentación: {humedo?'Caja':'Saco'}</p>}
 {cantidad&&<label>{humedo?'Número de sachets por caja':'Número de bolsas por paquete'}<input inputMode="numeric" value={form.cantidad} onChange={e=>cambiar('cantidad',e.target.value)}/></label>}
 {peso&&<><label>{arena?'Aroma':'Sabor'}<input maxLength={55} value={form.sabor} onChange={e=>cambiar('sabor',e.target.value)}/></label><label>{humedo?'Peso por sachet (g)':arena&&form.envase==='paquete'?'Peso por bolsa (kg)':'Peso del saco (kg)'}<input inputMode="decimal" value={form.peso} onChange={e=>cambiar('peso',e.target.value)}/></label></>}
 <label>Costo {humedo?'por caja':alimento?'por saco':arena?'por '+form.envase:'por unidad'} (Bs)<input inputMode="decimal" value={form.costo} onChange={e=>cambiar('costo',e.target.value)}/></label>
 </>}
 {error&&<p role="alert">{error}</p>}
 <button type="button" onClick={agregar}>{edicion===null?'Agregar a la lista':'Guardar cambios'}</button>
 <button type="button" onClick={limpiar}>Limpiar producto</button>
 <p role="status">{ofertas.length} productos preparados. Después de agregar, puedes ingresar otro producto o registrar al proveedor.</p>
 </fieldset>
}
