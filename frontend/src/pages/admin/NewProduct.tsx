import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { nombreProducto } from '../../services/productName'

const categorias = [
  ['seco_gato','Alimento seco para gatos'], ['seco_perro','Alimento seco para perros'],
  ['humedo','Comida húmeda'], ['arena','Arena sanitaria'], ['snack','Snacks'], ['accesorio','Accesorios'],
]

export function NewProduct({ onCreated }: { onCreated: () => void }) {
  const [marca,setMarca] = useState('')
  const [variedad,setVariedad] = useState('')
  const [categoria,setCategoria] = useState('seco_gato')
  const [unidad,setUnidad] = useState('g')
  const [factor,setFactor] = useState('')
  const [ventaFraccion,setVentaFraccion] = useState(true)
  const [ventaCerrada,setVentaCerrada] = useState(false)
  const [precio,setPrecio] = useState('')
  const [cerrado,setCerrado] = useState('')
  const [minimo,setMinimo] = useState('0')
  const [ocupado,setOcupado] = useState(false)
  const [mensaje,setMensaje] = useState('')
  const [registrado,setRegistrado] = useState('')

  // Validamos las unidades antes de llamar a la transacción de alta.
  async function registrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase || ocupado || registrado) return
    setMensaje('')
    const entero = (v: string, escala: number) => {
      const formato = escala === 1000 ? /^\d+(\.\d{1,3})?$/ : escala === 100 ? /^\d+(\.\d{1,2})?$/ : /^\d+$/
      return formato.test(v) ? Math.round(Number(v)*escala) : NaN
    }
    const f = entero(factor,unidad==='g'?1000:1)
    const p = ventaFraccion ? entero(precio,100) : null
    const c = ventaCerrada ? entero(cerrado,100) : null
    const m = entero(minimo,unidad==='g'?1000:1)
    const valido = (n:number) => Number.isSafeInteger(n) && n>=0 && n<=2147483647
    if (!marca.trim() || !variedad.trim() ||
        !valido(f) || f===0 || (p===null && c===null) || (p!==null && (!valido(p)||p===0)) || !valido(m) || (c!==null && (!valido(c)||c===0))) {
      setMensaje('Revisa los nombres y las cantidades. Los precios y la presentación deben ser positivos.'); return
    }
    setOcupado(true)
    try {
      const { data, error } = await supabase.rpc('m02_alta_automatica',{
        p_marca:marca.trim(),p_variedad:variedad.trim(),p_categoria:categoria,
        p_unidad:unidad,p_factor:f,p_precio:p,p_cerrado:c,p_minimo:m,
      })
      if (error) { setMensaje(error.code==='23505'?'El producto ya está habilitado o existe un conflicto de código. Busca la referencia en Gestión de productos antes de reintentar.':'No se pudo registrar el producto. Revisa los datos y permisos.'); return }
      setRegistrado(String(data))
    } catch { setMensaje('No se pudo completar el registro. Comprueba la conexión antes de reintentar.') }
    finally { setOcupado(false) }
  }

  return <form className="role-card" onSubmit={registrar}>
    <h2>Registrar nuevo producto</h2>
    <p>Si el producto ya existe en el catálogo preliminar, se habilitará con su SKU original. Comenzará sin existencias; los ingresos se registrarán por separado.</p>
    <fieldset disabled={ocupado || !!registrado} style={{display:'grid',gap:'.8rem',border:0,padding:0,margin:0}}>
      <label>SKU interno<input readOnly value={registrado || "Se asigna automáticamente o se recupera el SKU existente"}/></label>
      <label>Marca<input required maxLength={100} value={marca} onChange={e=>setMarca(e.target.value)}/></label>
      <label>Variedad (incluye especie si no es alimento seco)<input required maxLength={150} placeholder="Bola de Pelos" value={variedad} onChange={e=>setVariedad(e.target.value)}/></label>
      <label>Categoría<select value={categoria} onChange={e=>{setCategoria(e.target.value);setUnidad(e.target.value.startsWith('seco_')?'g':'unidad');setFactor('');setMinimo('0')}}>{categorias.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Unidad de control de inventario<select value={unidad} onChange={e=>{setUnidad(e.target.value);setFactor('');setMinimo('0')}}><option value="g">Por peso (kg)</option><option value="unidad">Por unidad</option></select></label>
      <label>{unidad==='g'?'Peso del envase (kg)':'Unidades por envase o caja'}<input required type="number" min={unidad==='g'?'0.001':'1'} step={unidad==='g'?'0.001':'1'} value={factor} onChange={e=>setFactor(e.target.value)}/></label>
      <strong>Modalidades de venta permitidas</strong>
      <label><input type="checkbox" checked={ventaFraccion} onChange={e=>setVentaFraccion(e.target.checked)}/> {unidad==='g'?'A granel (kg)':'Unidad individual'}</label>
      <label><input type="checkbox" checked={ventaCerrada} onChange={e=>setVentaCerrada(e.target.checked)}/> {unidad==='g'?'Saco o bolsa cerrada':'Caja o paquete cerrado'}</label>
      {ventaFraccion && <label>Precio por {unidad==='g'?'kg':'unidad'} (Bs)<input required type="number" min="0.01" step="0.01" value={precio} onChange={e=>setPrecio(e.target.value)}/></label>}
      {ventaCerrada && <label>Precio por {unidad==='g'?'saco o bolsa cerrada':'caja o paquete cerrado'} (Bs)<input required type="number" min="0.01" step="0.01" value={cerrado} onChange={e=>setCerrado(e.target.value)}/></label>}
      {!ventaFraccion&&!ventaCerrada&&<p role="alert">Selecciona al menos una modalidad.</p>}
      <label>Stock mínimo ({unidad==='g'?'kg':'unidades'})<input required type="number" min="0" step={unidad==='g'?'0.001':'1'} value={minimo} onChange={e=>setMinimo(e.target.value)}/></label>
      <p>Nombre comercial: <strong>{nombreProducto({marca,variedad,categoria})}</strong> — {factor} {unidad==='g'?'kg':'und.'}</p>
      <button type="submit">{ocupado?'Registrando…':'Registrar producto'}</button>
    </fieldset>
    {mensaje && <p role="alert">{mensaje}</p>}
    {registrado && <div role="status"><p>Producto registrado correctamente: <strong>{registrado}</strong></p><button type="button" onClick={onCreated}>Ir a gestión de productos</button></div>}
  </form>
}
