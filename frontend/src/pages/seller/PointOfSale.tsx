import { useEffect, useState } from 'react'
import { consultarInventario } from '../../services/inventory'
import { nombreProducto, normalizarBusqueda } from '../../services/productName'
import type { Inventario } from '../../services/inventory'

type Linea = { producto: Inventario; cantidad: number }
const nombre = nombreProducto
const cantidadTexto = (n: number, p: Inventario) => p.unidad === 'g' ? (n / 1000) + ' kg' : n + ' und.'
const subtotal = (l: Linea) => Math.round(l.cantidad * l.producto.precio_centavos / (l.producto.unidad === 'g' ? 1000 : 1))
const dinero = (n: number) => 'Bs ' + (n / 100).toFixed(2)

export function PointOfSale() {
  const [productos, setProductos] = useState<Inventario[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [sku, setSku] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [lineas, setLineas] = useState<Linea[]>([])
  const [pago, setPago] = useState('efectivo')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  // Leemos los productos autorizados; el carrito no modifica existencias.
  useEffect(() => {
    let vigente = true
    consultarInventario().then(datos => { if (vigente) setProductos(datos) })
      .catch(() => { if (vigente) setError('No se pudo cargar el catálogo. Vuelve a abrir el punto de venta.') })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [])

  const producto = productos.find(p => p.sku === sku)
  const encontrados = productos.filter(p => normalizarBusqueda(nombre(p) + ' ' + p.sku).includes(normalizarBusqueda(busqueda)))
  const total = lineas.reduce((s, l) => s + subtotal(l), 0)

  // Convertimos kilos a gramos enteros y acumulamos cantidades por producto.
  function agregar() {
    setAviso('')
    if (!producto) { setAviso('Selecciona un producto.'); return }
    const formato = producto.unidad === 'g' ? /^\d+(\.\d{1,3})?$/ : /^\d+$/
    if (!formato.test(cantidad)) { setAviso('Ingresa una cantidad válida.'); return }
    const n = Math.round(Number(cantidad) * (producto.unidad === 'g' ? 1000 : 1))
    const anterior = lineas.find(l => l.producto.sku === producto.sku)?.cantidad ?? 0
    if (!Number.isSafeInteger(n) || n <= 0 || n + anterior > producto.stock) {
      setAviso('Cantidad inválida o existencias insuficientes.'); return
    }
    setLineas(actual => [...actual.filter(l => l.producto.sku !== producto.sku), { producto, cantidad: n + anterior }])
    setCantidad('1')
  }

  return <div className="pos-layout">
    <div className="role-card">
      <h2>Nueva venta</h2>
      <p className="dashboard-notice">Modo demostración: prepara el pedido y calcula el importe. No cobra ni registra ventas todavía.</p>
      {cargando ? <p role="status">Cargando productos…</p> : error ? <p role="alert">{error}</p> : <>
        <label>Buscar producto<input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Marca, variedad o SKU" /></label>
        <label>Producto<select value={sku} onChange={e => { setSku(e.target.value); setCantidad('1'); setAviso('') }}>
          <option value="">Selecciona un producto</option>
          {producto && !encontrados.some(p => p.sku === sku) && <option value={sku}>{nombre(producto)}</option>}
          {encontrados.map(p => <option key={p.sku} value={p.sku}>{nombre(p)} — {p.sku} — {cantidadTexto(p.stock,p)}</option>)}
        </select></label>
        {producto && <>
          <p>Precio: {dinero(producto.precio_centavos)}/{producto.unidad === 'g' ? 'kg' : 'unidad'} · Existencias: {cantidadTexto(producto.stock,producto)}</p>
          {!producto.precio_confirmado && <p>Precio de demostración, pendiente de validación.</p>}
          <label>Cantidad ({producto.unidad === 'g' ? 'kg' : 'unidades'})<input type="number" min={producto.unidad === 'g' ? '0.001' : '1'} step={producto.unidad === 'g' ? '0.001' : '1'} value={cantidad} onChange={e => setCantidad(e.target.value)} /></label>
          {producto.unidad === 'g' && <div className="pos-presets">{[0.25,0.5,1,2,2.5,5].map(n => <button type="button" key={n} onClick={() => setCantidad(String(n))}>{n} kg</button>)}</div>}
          <button onClick={agregar}>Agregar al pedido</button>
        </>}
        {aviso && <p role="alert">{aviso}</p>}
      </>}
    </div>
    <div className="role-card">
      <h2>Pedido actual</h2>
      {!lineas.length && <p>Agrega productos para calcular el total.</p>}
      {lineas.map(l => <div className="pos-line" key={l.producto.sku}>
        <div><strong>{nombre(l.producto)}</strong><p>{cantidadTexto(l.cantidad,l.producto)} · {dinero(subtotal(l))}</p></div>
        <button onClick={() => setLineas(a => a.filter(x => x.producto.sku !== l.producto.sku))}>Quitar</button>
      </div>)}
      <h2>Total: {dinero(total)}</h2>
      <label>Método de pago previsto<select value={pago} onChange={e => setPago(e.target.value)}><option value="efectivo">Efectivo</option><option value="qr">QR</option></select></label>
      <button disabled>Confirmar venta (pendiente)</button>
      <button disabled={!lineas.length} onClick={() => setLineas([])}>Vaciar pedido</button>
      <p>El registro definitivo y la actualización de stock se habilitarán con una transacción segura.</p>
    </div>
  </div>
}
