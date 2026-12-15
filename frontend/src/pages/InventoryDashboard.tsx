import { useEffect, useState } from 'react'
import { consultarInventario } from '../services/inventory'
import type { Inventario } from '../services/inventory'
import type { Perfil } from '../services/auth'
import { nombreProducto, normalizarBusqueda } from '../services/productName'
import './InventoryDashboard.css'

const categorias: Record<string, string> = {
  seco_gato: 'Alimento para gatos', seco_perro: 'Alimento para perros',
  humedo: 'Comida húmeda', arena: 'Arenas', snack: 'Snacks', accesorio: 'Accesorios',
}
const cantidad = (valor: number, unidad: Inventario['unidad']) =>
  unidad === 'g' ? (valor / 1000).toLocaleString('es-BO') + ' kg' : valor + ' und.'
const moneda = (valor: number) => 'Bs ' + (valor / 100).toFixed(2)

export function InventoryDashboard({ perfil }: { perfil: Perfil }) {
  const [productos, setProductos] = useState<Inventario[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const [soloBajo, setSoloBajo] = useState(false)
  const [revision, setRevision] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  // Recuperamos las existencias de Supabase y descartamos respuestas obsoletas.
  useEffect(() => {
    let vigente = true
    consultarInventario().then(datos => {
      if (vigente) { setProductos(datos); setError('') }
    }).catch(() => {
      if (vigente) { setProductos([]); setError('No se pudo consultar el inventario. Verifica tu conexión y permisos.') }
    }).finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [revision])

  function actualizar() {
    setCargando(true); setError(''); setRevision(n => n + 1)
  }

  // Filtramos sin modificar los registros originales ni mezclar kilos con unidades.
  const bajos = productos.filter(p => p.stock <= p.minimo)
  const visibles = productos.filter(p =>
    normalizarBusqueda(nombreProducto(p) + ' ' + p.sku).includes(normalizarBusqueda(busqueda))
    && (!categoria || p.categoria === categoria) && (!soloBajo || p.stock <= p.minimo))

  return <div className="inventory-dashboard">
    <p className="dashboard-notice">Entorno académico: existencias y precios de demostración. No registra ventas reales.</p>
    <div className="dashboard-heading"><h2>Inventario de prueba</h2><button disabled={cargando} onClick={actualizar}>Actualizar</button></div>
    {cargando ? <p role="status">Consultando inventario…</p> : error ? <p role="alert">{error}</p> : <>
      <div className="dashboard-metrics">
        <article><span>Productos disponibles</span><strong>{productos.filter(p => p.stock > 0).length}</strong></article>
        <article><span>Stock bajo o agotado</span><strong>{bajos.length}</strong></article>
        <article><span>Referencias consultadas</span><strong>{productos.length}</strong></article>
        {perfil.rol === 'admin' && <article><span>Precios por validar</span><strong>{productos.filter(p => !p.precio_confirmado).length}</strong></article>}
      </div>
      <div className="dashboard-filters">
        <label>Buscar producto<input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Marca, variedad o SKU" /></label>
        <label>Categoría<select value={categoria} onChange={e => setCategoria(e.target.value)}><option value="">Todas</option>{Object.entries(categorias).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="dashboard-check"><input type="checkbox" checked={soloBajo} onChange={e => setSoloBajo(e.target.checked)} /> Solo stock bajo</label>
      </div>
      <p>{visibles.length} referencias encontradas</p>
      <div className="inventory-table-wrap"><table className="inventory-table">
        <thead><tr><th>Producto</th><th>Categoría</th><th>Stock</th><th>Mínimo</th><th>Precio de prueba</th><th>Estado</th></tr></thead>
        <tbody>{visibles.map(p => <tr key={p.sku}>
          <td><strong>{nombreProducto(p)}</strong><small>{p.sku}</small></td>
          <td>{categorias[p.categoria] ?? p.categoria}</td>
          <td>{cantidad(p.stock,p.unidad)}<small>{p.cerrados} envases cerrados · {cantidad(p.sueltos,p.unidad)} sueltos</small></td><td>{cantidad(p.minimo,p.unidad)}</td>
          <td>{p.precio_centavos!==null&&<div>{moneda(p.precio_centavos)}/{p.unidad === 'g' ? 'kg' : 'und.'}</div>}{p.precio_cerrado_centavos!==null&&<div>{moneda(p.precio_cerrado_centavos)}/envase</div>}</td>
          <td><span className={p.stock <= p.minimo ? 'inventory-low' : 'inventory-ok'}>{p.stock === 0 ? 'Agotado' : p.stock <= p.minimo ? 'Stock bajo' : 'Disponible'}</span></td>
        </tr>)}</tbody>
      </table></div>
      {!visibles.length && <p>No hay productos que coincidan con los filtros.</p>}
    </>}
    <div className="dashboard-next"><h2>{perfil.rol === 'admin' ? 'Gestión comercial' : 'Mis operaciones'}</h2><p>Punto de venta e historial: pendientes de implementar.{perfil.rol === 'admin' ? ' Reportes y administración de empleados: pendientes.' : ''}</p></div>
  </div>
}
