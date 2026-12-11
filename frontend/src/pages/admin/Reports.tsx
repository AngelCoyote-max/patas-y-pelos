import { useEffect,useState } from 'react'
import { consultarReporte } from '../../services/reports'
import type { Reporte } from '../../services/reports'
import { consultarInventario } from '../../services/inventory'
import type { Inventario } from '../../services/inventory'
import { nombreProducto } from '../../services/productName'
import { dinero } from '../../services/cash'
import './Reports.css'

const hoy=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/La_Paz',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const cantidad=(n:number,u:string)=>u==='g'?(n/1000).toLocaleString('es-BO')+' kg':n.toLocaleString('es-BO')+' und.'

export function Reports(){
  const [desde,setDesde]=useState(hoy)
  const [hasta,setHasta]=useState(hoy)
  const [periodo,setPeriodo]=useState(()=>({desde:hoy(),hasta:hoy(),revision:0}))
  const [reporte,setReporte]=useState<Reporte|null>(null)
  const [inventario,setInventario]=useState<Inventario[]>([])
  const [cargando,setCargando]=useState(true)
  const [error,setError]=useState('')
  const [orden,setOrden]=useState('ingresos')

  // Las métricas corresponden al período confirmado, no a filtros sin aplicar.
  useEffect(()=>{
    let vigente=true
    Promise.all([consultarReporte(periodo.desde,periodo.hasta),consultarInventario()]).then(([r,i])=>{
      if(vigente){setReporte(r);setInventario(i)}
    }).catch(()=>{if(vigente)setError('No se pudo cargar el reporte.')}).finally(()=>{if(vigente)setCargando(false)})
    return ()=>{vigente=false}
  },[periodo])
  function aplicar(){
    if(!desde||!hasta||desde>hasta||(Date.parse(hasta)-Date.parse(desde))/86400000>366){setError('Selecciona un período válido de hasta 367 días.');return}
    setError('');setCargando(true);setReporte(null)
    setPeriodo(p=>({desde,hasta,revision:p.revision+1}))
  }
  const criticos=inventario.filter(p=>p.stock===0||p.stock<=p.minimo)
  const ranking=(reporte?.ranking??[]).filter(p=>orden==='ingresos'||p.unidad===(orden==='peso'?'g':'unidad')).slice().sort((a,b)=>orden==='ingresos'?b.ingresos-a.ingresos:b.cantidad_base-a.cantidad_base)
  const maximo=Math.max(1,...ranking.map(p=>orden==='ingresos'?p.ingresos:p.cantidad_base))
  const maxDia=Math.max(1,...(reporte?.dias??[]).map(d=>d.ingresos))

  return <div className="reports-layout">
    <section className="role-card"><h2>Reportes administrativos</h2><p>Ventas registradas en el sistema. Horario de Bolivia. Los importes no representan utilidad neta.</p>
      <div className="reports-filters"><label>Desde<input type="date" value={desde} onChange={e=>setDesde(e.target.value)}/></label><label>Hasta<input type="date" value={hasta} onChange={e=>setHasta(e.target.value)}/></label><button disabled={cargando} onClick={aplicar}>Consultar reporte</button></div>
      {error&&<p role="alert">{error}</p>}{cargando&&<p role="status">Consultando indicadores…</p>}
    </section>
    {reporte&&!cargando&&<>
      <div className="reports-kpis">{[['Ventas totales',dinero(reporte.total)],['Efectivo',dinero(reporte.efectivo)],['QR',dinero(reporte.qr)],['Operaciones',String(reporte.operaciones)],['Ticket promedio',dinero(reporte.ticket)],['Stock bajo o agotado',String(criticos.length)]].map(([titulo,valor])=><section className="role-card" key={titulo}><small>{titulo}</small><h2>{valor}</h2></section>)}</div>
      <section className="role-card"><h2>Ranking de productos vendidos</h2><label>Clasificar por<select value={orden} onChange={e=>setOrden(e.target.value)}><option value="ingresos">Ingresos (Bs)</option><option value="peso">Peso vendido (kg)</option><option value="unidad">Unidades vendidas</option></select></label>
        {!ranking.length&&<p>No hay ventas en esta clasificación.</p>}
        {ranking.map((p,i)=><article className="reports-entry" key={p.sku+'-'+p.unidad}><strong>{i+1}. {nombreProducto(p)} · {p.sku}</strong><p>{dinero(p.ingresos)} · {cantidad(p.cantidad_base,p.unidad)} totales · {p.operaciones} ventas</p><small>Envases cerrados: {p.envases} · Sueltos: {cantidad(p.sueltos,p.unidad)}</small><div className="reports-track"><div style={{width:(orden==='ingresos'?p.ingresos:p.cantidad_base)/maximo*100+'%'}}/></div></article>)}
      </section>
      <section className="role-card"><h2>Ingresos diarios</h2>{!reporte.dias.length&&<p>No hay ventas en el período.</p>}{reporte.dias.map(d=><article className="reports-entry" key={d.dia}><strong>{d.dia} · {dinero(d.ingresos)}</strong><p>{d.operaciones} operaciones</p><div className="reports-track"><div style={{width:d.ingresos/maxDia*100+'%'}}/></div></article>)}</section>
      <section className="role-card"><h2>Alertas actuales de inventario</h2><p>Existencias actuales, independientes del período de ventas.</p>{!criticos.length&&<p>No hay productos bajo el mínimo.</p>}{criticos.map(p=><article className="reports-entry" key={p.sku}><strong>{nombreProducto(p)} · {p.sku}</strong><p>{p.stock===0?'Agotado':'Stock bajo'}: {cantidad(p.stock,p.unidad)} · Mínimo: {cantidad(p.minimo,p.unidad)}</p></article>)}</section>
    </>}
  </div>
}
