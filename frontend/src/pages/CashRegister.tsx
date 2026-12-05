import {useEffect,useState} from 'react'
import {consultarCajas,abrirCaja,cerrarCaja,dinero,centavos,consultarVentas} from '../services/cash'
import type {Caja,Venta} from '../services/cash'

export function CashRegister(){
  const [cajas,setCajas]=useState<Caja[]>([])
  const [importe,setImporte]=useState('')
  const [ocupado,setOcupado]=useState(false)
  const [listo,setListo]=useState(false)
  const [revision,setRevision]=useState(0)
  const [error,setError]=useState('')
  const [aviso,setAviso]=useState('')
  const abierta=cajas.find(c=>!c.cierre_en)
  useEffect(()=>{
    let vigente=true
    consultarCajas().then(c=>{if(vigente){setCajas(c);setListo(true)}}).catch(()=>{if(vigente)setError('No se pudo consultar la caja.')})
    return ()=>{vigente=false}
  },[revision])
  function actualizar(){setListo(false);setRevision(v=>v+1)}
  // Una caja física compartida, con arqueo registrado por el usuario activo.
  async function operar(){
    const monto=centavos(importe)
    if(!listo||ocupado||!Number.isSafeInteger(monto)||monto<0){setError('Introduce un importe válido.');return}
    if(!window.confirm(abierta?'¿Confirmas el efectivo contado y el cierre de caja?':'¿Confirmas el fondo inicial de caja?'))return
    setOcupado(true);setError('');setAviso('')
    try{
      if(abierta){const diferencia=await cerrarCaja(abierta.id,monto);setAviso('Caja cerrada. Diferencia: '+dinero(diferencia))}
      else{await abrirCaja(crypto.randomUUID(),monto);setAviso('Caja abierta correctamente.')}
      setImporte('')
    }catch{setError('No se confirmó la operación. Comprueba el estado actualizado antes de repetirla.')}
    finally{setOcupado(false);actualizar()}
  }
  return <div style={{display:'grid',gap:'1rem'}}>
    <section className="role-card"><h2>Control de caja</h2><p>Prototipo académico: registra únicamente operaciones de ensayo.</p>
      <button disabled={ocupado} onClick={actualizar}>Actualizar caja</button>
      {!listo?<p>Consultando caja…</p>:<>
        <h3>{abierta?'Caja abierta':'Caja cerrada'}</h3>
        {abierta&&<><p>Fondo inicial: {dinero(abierta.fondo_centavos)}</p><p>Ventas en efectivo: {dinero(abierta.ventas_efectivo)}</p><p>Ventas QR: {dinero(abierta.ventas_qr)}</p><p>Egresos: {dinero(abierta.egresos_efectivo)}</p><h2>Efectivo esperado: {dinero(abierta.saldo_centavos)}</h2></>}
        <label>{abierta?'Efectivo contado al cierre (Bs)':'Fondo inicial (Bs)'}<input type="number" min="0" step=".01" value={importe} disabled={ocupado} onChange={e=>setImporte(e.target.value)}/></label>
        <button disabled={ocupado||importe===''} onClick={()=>void operar()}>{abierta?'Cerrar caja':'Abrir caja'}</button>
      </>}
      {error&&<p role="alert">{error}</p>}{aviso&&<p role="status">{aviso}</p>}
    </section>
    <section className="role-card"><h2>Historial de cierres autorizados</h2>{cajas.filter(c=>c.cierre_en).map(c=><article key={c.id}><strong>{new Date(c.apertura_en).toLocaleString('es-BO')}</strong><p>Esperado: {dinero(c.esperado_cierre_centavos??0)} · Contado: {dinero(c.contado_centavos??0)}</p><p>Diferencia: {dinero((c.contado_centavos??0)-(c.esperado_cierre_centavos??0))}</p></article>)}</section>
  </div>
}

export function SalesHistory(){
  const [ventas,setVentas]=useState<Venta[]>([])
  const [error,setError]=useState('')
  const [listo,setListo]=useState(false)
  useEffect(()=>{let vigente=true;consultarVentas().then(v=>{if(vigente){setVentas(v);setListo(true)}}).catch(()=>{if(vigente)setError('No se pudo consultar las ventas.')});return()=>{vigente=false}},[])
  return <section className="role-card"><h2>Historial de ventas</h2><p>Últimas 100 ventas permitidas por tu rol.</p>{error&&<p role="alert">{error}</p>}{listo&&!ventas.length&&<p>No hay ventas registradas.</p>}{ventas.map(v=><article key={v.id}><strong>{dinero(v.total_centavos)} · {v.metodo.toUpperCase()}</strong><p>{new Date(v.fecha).toLocaleString('es-BO')}</p><small>Referencia: {v.id}</small></article>)}</section>
}
