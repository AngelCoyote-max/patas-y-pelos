import { useEffect,useState } from 'react'
import { consultarInventario } from '../services/inventory'
import type { Inventario } from '../services/inventory'
import { fraccionar,consultarFraccionamientos } from '../services/fractionation'
import type { Fraccionamiento } from '../services/fractionation'
import { nombreProducto,normalizarBusqueda } from '../services/productName'

const cantidadTexto=(n:number,u:string)=>u==='g'?(n/1000).toLocaleString('es-BO')+' kg':n+' unidades'

export function Fractionation(){
  const [productos,setProductos]=useState<Inventario[]>([])
  const [historial,setHistorial]=useState<Fraccionamiento[]>([])
  const [sku,setSku]=useState('')
  const [busqueda,setBusqueda]=useState('')
  const [cantidad,setCantidad]=useState('1')
  const [ocupado,setOcupado]=useState(false)
  const [listo,setListo]=useState(false)
  const [revision,setRevision]=useState(0)
  const [aviso,setAviso]=useState('')
  const [error,setError]=useState('')
  const [intento,setIntento]=useState<{id:string;sku:string;envases:number}|null>(null)

  useEffect(()=>{
    let vigente=true
    Promise.all([consultarInventario(),consultarFraccionamientos()]).then(([p,h])=>{if(vigente){setProductos(p);setHistorial(h);setListo(true)}}).catch(()=>{if(vigente)setError('No se pudo cargar el inventario.')})
    return ()=>{vigente=false}
  },[revision])

  const producto=productos.find(p=>p.sku===sku)
  const n=Number(cantidad)
  const valido=!!producto&&Number.isSafeInteger(n)&&n>0&&n<=producto.cerrados&&producto.precio_centavos!==null
  const candidatos=productos.filter(p=>p.precio_centavos!==null&&p.cerrados>0&&normalizarBusqueda(nombreProducto(p)+' '+p.sku).includes(normalizarBusqueda(busqueda)))
  function actualizar(){setListo(false);setRevision(v=>v+1)}
  // Conservamos la referencia si la respuesta de red es incierta.
  async function abrir(){
    if(ocupado||!listo||(!intento&&!valido))return
    if(!intento&&!window.confirm('¿Confirmas la apertura física de '+n+' envase(s)?'))return
    const solicitud=intento??{id:crypto.randomUUID(),sku,envases:n}
    setIntento(solicitud);setOcupado(true);setError('');setAviso('')
    try{
      await fraccionar(solicitud.id,solicitud.sku,solicitud.envases)
      setIntento(null);setCantidad('1');setAviso('Envases abiertos. El stock total se conserva.')
    }catch{setError('No se confirmó la apertura. Consulta el historial y reintenta con la misma referencia; no abras otro envase físico.')}
    finally{setOcupado(false);actualizar()}
  }
  return <div className="pos-layout">
    <section className="role-card">
      <h2>Apertura de sacos y cajas</h2><p>Convierte envases físicamente abiertos en mercancía disponible a granel o por unidad.</p>
      <button disabled={ocupado} onClick={actualizar}>Actualizar existencias</button>
      {!listo&&<p>Consultando inventario…</p>}
      {listo&&<><label>Buscar producto<input disabled={ocupado||!!intento} value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Marca o SKU"/></label>
      <label>Producto<select disabled={ocupado||!!intento} value={sku} onChange={e=>{setSku(e.target.value);setCantidad('1')}}><option value="">Seleccionar</option>{producto&&!candidatos.some(p=>p.sku===sku)&&<option value={sku}>{nombreProducto(producto)}</option>}{candidatos.map(p=><option key={p.sku} value={p.sku}>{nombreProducto(p)} · {p.sku} · {p.cerrados} envases</option>)}</select></label>
      {!candidatos.length&&<p>No hay envases cerrados disponibles para abrir en esta búsqueda.</p>}
      {producto&&<><p>Envase: {cantidadTexto(producto.factor_envase,producto.unidad)}</p><p>Cerrados: {producto.cerrados} · Sueltos: {cantidadTexto(producto.sueltos,producto.unidad)}</p>
      <label>Envases a abrir<input type="number" min="1" step="1" max={producto.cerrados} disabled={ocupado||!!intento} value={cantidad} onChange={e=>setCantidad(e.target.value)}/></label>
      {valido&&<p>Después: {producto.cerrados-n} envases cerrados y {cantidadTexto(producto.sueltos+n*producto.factor_envase,producto.unidad)} sueltos.</p>}</>}
      <button disabled={ocupado||(!valido&&!intento)} onClick={()=>void abrir()}>{ocupado?'Registrando…':intento?'Reintentar apertura':'Confirmar apertura'}</button></>}
      {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
    </section>
    <section className="role-card"><h2>Historial de aperturas</h2>{listo&&!historial.length&&<p>No hay aperturas registradas.</p>}{historial.map(h=><article key={h.id}><strong>{h.sku} · {h.envases} envases</strong><p>{new Date(h.fecha).toLocaleString('es-BO')}</p><p>Cerrados: {h.cerrados_antes} → {h.cerrados_despues}</p><p>Sueltos: {cantidadTexto(h.sueltos_antes,h.unidad)} → {cantidadTexto(h.sueltos_despues,h.unidad)}</p><small>Referencia: {h.id}</small></article>)}</section>
  </div>
}
