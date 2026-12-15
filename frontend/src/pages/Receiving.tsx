import { useEffect,useState } from 'react'
import type { Perfil } from '../services/auth'
import { consultarPedidos,consultarDetalle,codigoPedido } from '../services/purchases'
import type { Pedido,DetallePedido } from '../services/purchases'
import { consultarConfiguracion } from '../services/productConfig'
import type { Configuracion } from '../services/productConfig'
import { consultarRecepciones,registrarRecepcion,resolverRecepcion } from '../services/receipts'
import type { Recepcion,DetalleRecepcion } from '../services/receipts'
import { nombreProducto } from '../services/productName'

export function Receiving({perfil}:{perfil:Perfil}) {
  const [pedidos,setPedidos]=useState<Pedido[]>([])
  const [productos,setProductos]=useState<Configuracion[]>([])
  const [pedido,setPedido]=useState('')
  const [lineas,setLineas]=useState<DetallePedido[]>([])
  const [recepciones,setRecepciones]=useState<Recepcion[]>([])
  const [detalles,setDetalles]=useState<DetalleRecepcion[]>([])
  const [cantidades,setCantidades]=useState<Record<string,string>>({})
  const [revision,setRevision]=useState(0)
  const [cargando,setCargando]=useState(true)
  const [ocupado,setOcupado]=useState(false)
  const [intento,setIntento]=useState<string|null>(null)
  const [error,setError]=useState('')
  const [aviso,setAviso]=useState('')
  const [listo,setListo]=useState(false)

  // Recargamos pedidos y catálogo sin permitir que respuestas antiguas sobrescriban datos.
  useEffect(()=>{
    let vigente=true
    Promise.all([consultarPedidos(),consultarConfiguracion()]).then(([p,c])=>{
      if(vigente){setPedidos(p);setProductos(c)}
    }).catch(()=>{if(vigente)setError('No se pudieron cargar los pedidos.')})
      .finally(()=>{if(vigente)setCargando(false)})
    return ()=>{vigente=false}
  },[revision])
  useEffect(()=>{
    if(!pedido)return
    let vigente=true
    Promise.all([consultarDetalle(pedido),consultarRecepciones(pedido)]).then(([d,r])=>{
      if(vigente){setLineas(d);setRecepciones(r.recepciones);setDetalles(r.detalles);setListo(true)}
    }).catch(()=>{if(vigente)setError('No se pudo consultar el detalle de recepción.')})
    return ()=>{vigente=false}
  },[pedido,revision])

  const nombre=(sku:string)=>{const p=productos.find(x=>x.sku===sku);return p?nombreProducto(p):sku}
  const actual=pedidos.find(p=>p.id===pedido)
  const cantidadEstado=(sku:string,estado:string)=>detalles.filter(d=>d.sku===sku&&recepciones.some(r=>r.id===d.recepcion_id&&r.estado===estado)).reduce((s,d)=>s+d.cantidad,0)
  const restante=(l:DetallePedido)=>l.cantidad-cantidadEstado(l.sku,'autorizada')-cantidadEstado(l.sku,'pendiente')
  function refrescar(){setListo(false);setRevision(v=>v+1)}
  function seleccionar(id:string){setPedido(id);setLineas([]);setRecepciones([]);setDetalles([]);setCantidades({});setListo(false);setError('');setAviso('');setIntento(null)}
  async function recibir(){
    if(ocupado||!listo)return
    setError('');setAviso('')
    const valores=lineas.map(l=>({sku:l.sku,cantidad:Number(cantidades[l.sku]||0)}))
    if(valores.some((v,i)=>!Number.isSafeInteger(v.cantidad)||v.cantidad<0||v.cantidad>restante(lineas[i]))||!valores.some(v=>v.cantidad>0)){setError('Ingresa cantidades enteras dentro del saldo pendiente.');return}
    const id=intento??crypto.randomUUID()
    setIntento(id);setOcupado(true)
    try{
      await registrarRecepcion(id,pedido,valores.filter(v=>v.cantidad>0))
      setCantidades({});setIntento(null);setAviso('Recepción registrada. Pendiente de autorización; el stock no cambió.');refrescar()
    }catch{
      setError('No se confirmó la recepción. Reintenta con los mismos datos o consulta el historial antes de repetirla.')
    }finally{setOcupado(false)}
  }
  async function resolver(id:string,autorizar:boolean){
    if(ocupado||perfil.rol!=='admin')return
    if(!window.confirm(autorizar?'¿Confirmas el ingreso de estos envases al inventario?':'¿Rechazar esta recepción?'))return
    setOcupado(true);setError('');setAviso('')
    try{await resolverRecepcion(id,autorizar);setAviso(autorizar?'Ingreso autorizado y stock actualizado.':'Recepción rechazada.');refrescar()}
    catch{setError('No se pudo resolver la recepción. Actualiza y verifica su estado.')}
    finally{setOcupado(false)}
  }
  return <div style={{display:'grid',gap:'1rem'}}>
    <section className="role-card">
      <h2>Recepción de mercancía</h2>
      <p>Registra únicamente los envases físicamente recibidos. El stock cambia al autorizar.</p>
      <label>Pedido<select disabled={ocupado||cargando||!!intento} value={pedido} onChange={e=>seleccionar(e.target.value)}><option value="">Seleccionar pedido</option>{pedidos.map(p=><option key={p.id} value={p.id}>{codigoPedido(p.numero)} · {p.proveedor_nombre} · {p.estado}</option>)}</select></label>
      <button disabled={ocupado||!!intento} onClick={refrescar}>Actualizar</button>
      {pedido&&!listo&&<p>Consultando detalle…</p>}
      {listo&&lineas.map(l=><article key={l.sku} style={{borderBottom:'1px solid #ccc',padding:'.8rem 0'}}>
        <strong>{l.sku} · {nombre(l.sku)}</strong>
        <p>Presentación: {l.unidad==='g'?l.factor_envase/1000+' kg':l.factor_envase+' unidad(es)'} · Solicitados: {l.cantidad}</p>
        <p>Autorizados: {cantidadEstado(l.sku,'autorizada')} · Por autorizar: {cantidadEstado(l.sku,'pendiente')} · Pendientes de recibir: {restante(l)}</p>
        {restante(l)>0&&actual&&['pendiente','parcial'].includes(actual.estado)&&<label>Envases recibidos ahora<input disabled={ocupado||!!intento} type="number" min="0" max={restante(l)} step="1" value={cantidades[l.sku]??'0'} onChange={e=>setCantidades(v=>({...v,[l.sku]:e.target.value}))}/></label>}
      </article>)}
      {listo&&actual&&['pendiente','parcial'].includes(actual.estado)&&lineas.some(l=>restante(l)>0)&&<button disabled={ocupado} onClick={()=>void recibir()}>{ocupado?'Procesando…':intento?'Reintentar recepción':'Registrar recepción'}</button>}
      {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
    </section>
    {listo&&<section className="role-card"><h2>Historial y autorizaciones</h2>
      {!recepciones.length&&<p>No hay recepciones registradas.</p>}
      {recepciones.map(r=><article key={r.id} style={{borderBottom:'1px solid #ccc',padding:'.8rem 0'}}>
        <strong>{r.estado.toUpperCase()}</strong><p>{new Date(r.recibido_en).toLocaleString('es-BO')}</p><small>Recepción: {r.id}</small>
        {detalles.filter(d=>d.recepcion_id===r.id).map(d=><p key={d.sku}>{d.sku} · {nombre(d.sku)} · {d.cantidad} envases</p>)}
        {perfil.rol==='admin'&&r.estado==='pendiente'&&<><button disabled={ocupado||!!intento} onClick={()=>void resolver(r.id,true)}>Autorizar ingreso</button>{' '}<button disabled={ocupado||!!intento} onClick={()=>void resolver(r.id,false)}>Rechazar</button></>}
      </article>)}
    </section>}
  </div>
}
