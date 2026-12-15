import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { consultarConfiguracion, guardarConfiguracion } from '../../services/productConfig'
import { nombreProducto } from '../../services/productName'
import type { Configuracion } from '../../services/productConfig'

export function ProductManagement() {
  const [productos, setProductos] = useState<Configuracion[]>([])
  const [sku, setSku] = useState('')
  const [ventaFraccion,setVentaFraccion] = useState(true)
  const [ventaCerrada,setVentaCerrada] = useState(false)
  const [fraccion, setFraccion] = useState('')
  const [cerrado, setCerrado] = useState('')
  const [minimo, setMinimo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const producto = productos.find(p => p.sku === sku)

  // Leemos únicamente referencias autorizadas.
  useEffect(() => {
    let activo = true
    consultarConfiguracion().then(p => { if (activo) setProductos(p) })
      .catch(() => { if (activo) setError('No se pudo consultar la configuración.') })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [])

  function seleccionar(id: string) {
    setSku(id); setError(''); setAviso('')
    const p = productos.find(x => x.sku === id)
    setVentaFraccion(p?.precio_fraccion_centavos != null)
    setVentaCerrada(p?.precio_cerrado_centavos != null)
    setFraccion(p?.precio_fraccion_centavos == null ? '' : (p.precio_fraccion_centavos / 100).toFixed(2))
    setCerrado(p?.precio_cerrado_centavos == null ? '' : (p.precio_cerrado_centavos / 100).toFixed(2))
    setMinimo(p ? String(p.minimo / (p.unidad === 'g' ? 1000 : 1)) : '')
  }

  // Convertimos importes a centavos y cantidades a unidades base enteras.
  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!producto || ocupado) return
    setError(''); setAviso('')
    const precio = (v: string) => v.trim() === '' ? null : /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : NaN
    const f = ventaFraccion ? precio(fraccion) : null, c = ventaCerrada ? precio(cerrado) : null
    const m = Math.round(Number(minimo) * (producto.unidad === 'g' ? 1000 : 1))
    const formato = producto.unidad === 'g' ? /^\d+(\.\d{1,3})?$/ : /^\d+$/
    if ((f === null && c === null) || (ventaFraccion && f === null) || (ventaCerrada && c === null) || (f !== null && (!Number.isSafeInteger(f) || f <= 0 || f > 2147483647)) ||
      (c !== null && (!Number.isSafeInteger(c) || c <= 0 || c > 2147483647)) ||
      !formato.test(minimo) || !Number.isSafeInteger(m) || m < 0 || m > 2147483647) {
      setError('Revisa los precios positivos y el mínimo no negativo.'); return
    }
    setOcupado(true)
    try {
      const actualizado = await guardarConfiguracion(sku, f, c, m)
      setProductos(prev => prev.map(p => p.sku === sku ? { ...p, ...actualizado } : p))
      setAviso('Configuración guardada correctamente.')
    } catch { setError('No se guardaron los cambios. Revisa la conexión y tus permisos.') }
    finally { setOcupado(false) }
  }

  return <form className="role-card" onSubmit={guardar}>
    <h2>Gestión de productos y precios</h2>
    <p className="dashboard-notice">Configuración de ensayo. No modifica existencias ni valida el arqueo físico.</p>
    {cargando ? <p role="status">Cargando…</p> : <label>Producto
      <select value={sku} disabled={ocupado} onChange={e => seleccionar(e.target.value)}>
        <option value="">Selecciona una referencia</option>
        {productos.map(p => <option key={p.sku} value={p.sku}>{nombreProducto(p)} — {p.unidad === 'g' ? p.factor_envase / 1000 + ' kg' : p.factor_envase + ' und.'} — {p.sku}</option>)}
      </select></label>}
    {producto && <fieldset disabled={ocupado} style={{display:'grid',gap:'.8rem',border:0,padding:0,margin:0}}>
      <p>Presentación: {producto.unidad === 'g' ? producto.factor_envase / 1000 + ' kg' : producto.factor_envase + ' unidad(es)'}</p>
      <strong>Modalidades de venta permitidas</strong>
      <label><input type="checkbox" checked={ventaFraccion} onChange={e=>setVentaFraccion(e.target.checked)}/> {producto.unidad==='g'?'A granel (kg)':'Unidad individual'}</label>
      <label><input type="checkbox" checked={ventaCerrada} onChange={e=>setVentaCerrada(e.target.checked)}/> {producto.unidad==='g'?'Saco o bolsa cerrada':'Caja o paquete cerrado'}</label>
      {ventaFraccion && <label>Precio por {producto.unidad==='g'?'kg':'unidad'} (Bs)<input required type="number" min="0.01" step="0.01" value={fraccion} onChange={e=>setFraccion(e.target.value)}/></label>}
      {ventaCerrada && <label>Precio envase cerrado (Bs)<input required type="number" min="0.01" step="0.01" value={cerrado} onChange={e=>setCerrado(e.target.value)}/></label>}
      <label>Stock mínimo ({producto.unidad === 'g' ? 'kg' : 'unidades'})<input required type="number" min="0" step={producto.unidad === 'g' ? '0.001' : '1'} value={minimo} onChange={e => setMinimo(e.target.value)} /></label>
      <button type="submit">{ocupado ? 'Guardando…' : 'Guardar configuración'}</button>
    </fieldset>}
    {error && <p role="alert">{error}</p>}
    {aviso && <p role="status">{aviso}</p>}
  </form>
}
