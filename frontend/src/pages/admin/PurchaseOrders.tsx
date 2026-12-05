import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { consultarConfiguracion } from '../../services/productConfig'
import type { Configuracion } from '../../services/productConfig'
import { consultarProveedores } from '../../services/suppliers'
import type { Proveedor } from '../../services/suppliers'
import { crearPedido, consultarPedidos, consultarDetalle, codigoPedido } from '../../services/purchases'
import type { Pedido, DetallePedido, LineaPedido } from '../../services/purchases'
import { nombreProducto } from '../../services/productName'

export function PurchaseOrders() {
  const [productos,setProductos]=useState<Configuracion[]>([])
  const [proveedores,setProveedores]=useState<Proveedor[]>([])
  const [pedidos,setPedidos]=useState<Pedido[]>([])
  const [proveedor,setProveedor]=useState('')
  const [sku,setSku]=useState('')
  const [cantidad,setCantidad]=useState('1')
  const [costo,setCosto]=useState('')
  const [lineas,setLineas]=useState<LineaPedido[]>([])
  const [detalle,setDetalle]=useState<DetallePedido[]>([])
  const [seleccion,setSeleccion]=useState('')
  const [ocupado,setOcupado]=useState(false)
  const [cargando,setCargando]=useState(true)
  const [error,setError]=useState('')
  const [aviso,setAviso]=useState('')
  const [intento,setIntento]=useState<string|null>(null)
  useEffect(()=>{
    let activo=true
    Promise.all([consultarConfiguracion(),consultarProveedores(),consultarPedidos()])
      .then(([p,v,o])=>{if(activo){setProductos(p);setProveedores(v.filter(x=>x.activo));setPedidos(o)}})
      .catch(()=>{if(activo)setError('No se pudieron cargar los datos de pedidos.')})
      .finally(()=>{if(activo)setCargando(false)})
    return ()=>{activo=false}
  },[])
  const nombre=(codigo:string)=>{const p=productos.find(x=>x.sku===codigo);return p?nombreProducto(p):codigo}
  const presentacion=(p:Configuracion)=>p.unidad==='g'?p.factor_envase/1000+' kg':p.factor_envase+' unidad(es)'
  // Conservamos una única línea por SKU y usamos centavos enteros.
  function agregar(){
    setError('')
    const n=Number(cantidad), c=Math.round(Number(costo)*100)
    if(!sku||!/^\d+$/.test(cantidad)||n<1||n>100000||!/^\d+(\.\d{1,2})?$/.test(costo)||c<1||c>2147483647){setError('Verifica el producto, cantidad y costo por envase.');return}
    if(lineas.some(l=>l.sku===sku)){setError('Este SKU ya está en el pedido. Retira la línea para corregirla.');return}
    setLineas(prev=>[...prev,{sku,cantidad:n,costo_centavos:c}]);setSku('');setCantidad('1');setCosto('')
  }
  async function guardar(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(ocupado||!proveedor||!lineas.length)return
    setOcupado(true);setError('');setAviso('')
    // Un identificador estable evita una segunda alta tras una respuesta de red perdida.
    const id=intento??crypto.randomUUID()
    setIntento(id)
    try{
      const n=await crearPedido(id,proveedor,lineas)
      setAviso('Pedido '+codigoPedido(n)+' registrado. El inventario no ha cambiado.')
      setLineas([]);setProveedor('');setIntento(null)
      try{setPedidos(await consultarPedidos())}catch{setError('Pedido guardado; recarga para actualizar el historial.')}
    }catch{
      try{
        const actuales=await consultarPedidos()
        const existente=actuales.find(p=>p.id===id)
        if(existente){setPedidos(actuales);setAviso('Pedido '+codigoPedido(existente.numero)+' ya registrado.');setLineas([]);setProveedor('');setIntento(null)}
        else{setError('No se confirmó el pedido. Reintenta con los mismos datos.')}
      }catch{setError('No se confirmó el pedido. Comprueba la conexión y reintenta.')}
    }finally{setOcupado(false)}
  }
  async function ver(id:string){
    setSeleccion(id);setDetalle([]);setError('')
    try{setDetalle(await consultarDetalle(id))}catch{setError('No se pudo consultar el detalle.')}
  }
  return <div style={{display:'grid',gap:'1rem'}}>
    <form className="role-card" onSubmit={guardar}>
      <h2>Pedido a proveedor</h2><p>Solicitar envases cerrados no aumenta las existencias.</p>
      <fieldset disabled={cargando||ocupado||!!intento} style={{display:'grid',gap:'.8rem',border:0,padding:0}}>
        <label>Proveedor<select required value={proveedor} onChange={e=>setProveedor(e.target.value)}><option value="">Seleccionar proveedor activo</option>{proveedores.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
        <label>Producto y SKU<select value={sku} onChange={e=>setSku(e.target.value)}><option value="">Seleccionar producto</option>{productos.map(p=><option key={p.sku} value={p.sku}>{p.sku} · {nombreProducto(p)} · {presentacion(p)}</option>)}</select></label>
        <label>Cantidad de envases<input type="number" min="1" max="100000" step="1" value={cantidad} onChange={e=>setCantidad(e.target.value)}/></label>
        <label>Costo de adquisición por envase (Bs)<input type="number" min="0.01" step="0.01" value={costo} onChange={e=>setCosto(e.target.value)}/></label>
        <button type="button" onClick={agregar}>Agregar al pedido</button>
        {lineas.map(l=><div key={l.sku}><strong>{l.sku} · {nombre(l.sku)}</strong><p>{l.cantidad} envases · Bs {(l.cantidad*l.costo_centavos/100).toFixed(2)}</p><button type="button" onClick={()=>setLineas(prev=>prev.filter(x=>x.sku!==l.sku))}>Retirar</button></div>)}
      </fieldset>
      <p><strong>Total estimado: Bs {(lineas.reduce((t,l)=>t+l.cantidad*l.costo_centavos,0)/100).toFixed(2)}</strong></p>
      <button type="submit" disabled={ocupado||cargando||!proveedor||!lineas.length}>{ocupado?'Registrando…':intento?'Reintentar pedido':'Registrar pedido'}</button>
      {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
    </form>
    <section className="role-card"><h2>Historial de pedidos</h2>
      {pedidos.length===0?<p>Sin pedidos registrados.</p>:pedidos.map(p=><article key={p.id}><p><strong>{codigoPedido(p.numero)}</strong> · {p.proveedor_nombre} · {p.estado}</p><button type="button" onClick={()=>void ver(p.id)}>Ver productos</button></article>)}
      {seleccion&&<div><h3>Detalle del pedido</h3>{detalle.map(l=><p key={l.sku}>{l.sku} · {nombre(l.sku)} · {l.cantidad} envases de {l.unidad==='g'?l.factor_envase/1000+' kg':l.factor_envase+' unidad(es)'}</p>)}</div>}
    </section>
  </div>
}
