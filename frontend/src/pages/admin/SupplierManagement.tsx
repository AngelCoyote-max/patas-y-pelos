import { SupplierOfferDraft } from './SupplierOfferDraft'
import { SupplierSupply } from './SupplierSupply'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { consultarProveedores, cambiarEstadoProveedor, archivarProveedor, guardarProveedorSimple, consultarDiasProveedores } from '../../services/suppliers'
import type { Proveedor, OfertaInicial } from '../../services/suppliers'

const semana=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']
const vacio={nombre:'',telefono:''}

export function SupplierManagement() {
  const [ofertas,setOfertas]=useState<OfertaInicial[]>([])
  const [ofertaPendiente,setOfertaPendiente]=useState(false)
  const [version,setVersion]=useState(0)
  const [lista,setLista] = useState<Proveedor[]>([])
  const [form,setForm] = useState(vacio)
  const [dias,setDias]=useState<number[]>([])
  const [agenda,setAgenda]=useState<Record<string,number[]>>({})
  const [detalle,setDetalle]=useState<string>()
  const [id,setId] = useState<string>()
  const [verArchivados,setVerArchivados]=useState(false)
  const [busqueda,setBusqueda] = useState('')
  const [cargando,setCargando] = useState(true)
  const [ocupado,setOcupado] = useState(false)
  const [error,setError] = useState('')
  const [aviso,setAviso] = useState('')

  // Cargamos el directorio sin exponer credenciales privilegiadas.
  useEffect(()=>{
    let activo = true
    Promise.all([consultarProveedores(),consultarDiasProveedores()]).then(([datos,visitas])=>{if(activo){setLista(datos);setAgenda(visitas)}})
      .catch(()=>{if(activo)setError('No se pudo cargar el directorio.')})
      .finally(()=>{if(activo)setCargando(false)})
    return ()=>{activo=false}
  },[])

  function limpiar() { setOfertas([]);setOfertaPendiente(false);setVersion(v=>v+1); setId(undefined);setDias([]);setForm(vacio);setError('');setAviso('') }
  function editar(p:Proveedor) {
    if((ofertas.length||ofertaPendiente)&&!window.confirm('¿Descartar el catálogo sin guardar?'))return
    limpiar();setDetalle(undefined);setId(p.id);setDias(agenda[p.id]??[])
    setForm({nombre:p.nombre,telefono:p.telefono??''})
    setError('');setAviso('')
  }
  function incorporar(p:Proveedor) {
    setLista(prev=>[...prev.filter(x=>x.id!==p.id),p].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')))
  }
  async function guardar(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(ocupado)return
    if(!id&&ofertaPendiente){setError('Agrega o limpia el producto pendiente antes de registrar.');return}
    setError('');setAviso('')
    if(!form.nombre.trim()){setError('Ingresa el nombre del proveedor.');return}
    setOcupado(true)
    try { const p=await guardarProveedorSimple(id,form.nombre.trim(),form.telefono.trim(),dias,id?[]:ofertas);incorporar(p);setAgenda(a=>({...a,[p.id]:dias}));limpiar();setAviso('Proveedor guardado correctamente.') }
    catch(e){setError(typeof e==='object'&&e!==null&&'code' in e&&e.code==='23505'?'Ya existe un proveedor con ese nombre o NIT, o una oferta duplicada.':'No se pudo guardar el proveedor. Revisa tus permisos y conexión.')}
    finally{setOcupado(false)}
  }

  // La baja lógica preserva futuras relaciones con compras.
  async function cambiar(p:Proveedor){
    if(ocupado||!window.confirm(p.activo?'¿Desactivar proveedor? Se conservarán sus compras.':'¿Reactivar proveedor?'))return
    setOcupado(true);setError('');setAviso('')
    try{incorporar(await cambiarEstadoProveedor(p.id,!p.activo));setAviso(p.activo?'Proveedor desactivado.':'Proveedor reactivado.')}
    catch{setError('No se pudo cambiar el estado.')}
    finally{setOcupado(false)}
  }
  async function archivar(p:Proveedor){
    if(ocupado||!window.confirm(p.archivado?'¿Restaurar al directorio como inactivo?':'¿Eliminar del directorio? Se conservará el historial.'))return
    setOcupado(true);setError('');setAviso('')
    try{incorporar(await archivarProveedor(p.id,!p.archivado));if(id===p.id)limpiar();setDetalle(undefined);setAviso(p.archivado?'Proveedor restaurado.':'Proveedor eliminado del directorio.')}
    catch{setError('No se pudo cambiar el archivo del proveedor.')}
    finally{setOcupado(false)}
  }
  function abrirFicha(p:Proveedor){
    if(detalle===p.id){setDetalle(undefined);return}
    if((ofertas.length||ofertaPendiente||form.nombre.trim()||form.telefono.trim()||dias.length)&&!window.confirm('¿Descartar el registro sin guardar para abrir la ficha?'))return
    limpiar();setDetalle(p.id)
  }
  const visibles=lista.filter(p=>p.archivado===verArchivados).filter(p=>[p.nombre,p.telefono].join(' ').toLowerCase().includes(busqueda.trim().toLowerCase()))
  return <div style={{display:'grid',gap:'1rem'}}>
    {!detalle&&<form className="role-card" onSubmit={guardar}>
      <h2>{id?'Editar proveedor':'Nuevo proveedor'}</h2>
      {cargando&&<p role="status">Cargando proveedores…</p>}
      <p>Directorio interno. Los datos de ensayo no deben incluir información privada real.</p>
      <fieldset disabled={ocupado||cargando} style={{display:'grid',gap:'.8rem',border:0,padding:0,margin:0}}>
        <label>Nombre del proveedor<input required maxLength={150} value={form.nombre} onChange={e=>setForm(a=>({...a,nombre:e.target.value}))}/></label>
        <label>Celular<input type="tel" maxLength={40} value={form.telefono} onChange={e=>setForm(a=>({...a,telefono:e.target.value}))}/></label>
        <fieldset><legend>Días de visita</legend>{semana.map((d,i)=><label key={d}><input type="checkbox" checked={dias.includes(i+1)} onChange={e=>setDias(a=>e.target.checked?[...a,i+1].sort((x,y)=>x-y):a.filter(x=>x!==i+1))}/>{d}</label>)}</fieldset>
        {!id&&<SupplierOfferDraft key={version} ofertas={ofertas} onChange={setOfertas} onPending={setOfertaPendiente}/>}
        {!id&&ofertaPendiente&&<p role="status">Hay un producto sin agregar. Presiona Agregar a la lista o Limpiar producto antes de registrar.</p>}
        <button type="submit" >{ocupado?'Guardando…':id?'Guardar cambios':'Registrar proveedor y productos'}</button>
        {id&&<button type="button" onClick={limpiar}>Cancelar edición</button>}
      </fieldset>
      {error&&<p role="alert">{error}</p>}
      {aviso&&<p role="status">{aviso}</p>}
    </form>}
    <div className="role-card">
      <h2>Proveedores registrados</h2>
      <label><input type="checkbox" checked={verArchivados} onChange={e=>{setVerArchivados(e.target.checked);setDetalle(undefined)}}/> Ver eliminados</label>
      <label>Buscar<input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Nombre o celular"/></label>
      {cargando?<p role="status">Cargando…</p>:!visibles.length?<p>No hay proveedores que coincidan.</p>:visibles.map(p=><article key={p.id} style={{borderBottom:'1px solid #ccc',padding:'.8rem 0'}}>
        <strong>{p.nombre}</strong><p>{p.activo?'Activo':'Inactivo'} · Celular: {p.telefono??'Sin registrar'} · Visitas: {(agenda[p.id]??[]).map(d=>semana[d-1]).join(', ')||'Sin día fijo'}</p>
        {!p.archivado&&<><button disabled={ocupado} onClick={()=>abrirFicha(p)}>{detalle===p.id?'Cerrar ficha':'Ver ficha'}</button>{' '}
        <button disabled={ocupado} onClick={()=>editar(p)}>Editar</button>{' '}
        <button disabled={ocupado} onClick={()=>void cambiar(p)}>{p.activo?'Desactivar':'Reactivar'}</button></>}{' '}
        <button disabled={ocupado} onClick={()=>void archivar(p)}>{p.archivado?'Restaurar':'Eliminar'}</button>
      {detalle===p.id&&<SupplierSupply key={p.id} proveedorId={p.id}/>}
      </article>)}
    </div>
  </div>
}
