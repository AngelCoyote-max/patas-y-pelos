import { SupplierOfferDraft } from './SupplierOfferDraft'
import { SupplierSupply } from './SupplierSupply'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { consultarProveedores, guardarProveedor, cambiarEstadoProveedor, archivarProveedor, registrarProveedorConOfertas } from '../../services/suppliers'
import type { Proveedor, DatosProveedor, OfertaInicial } from '../../services/suppliers'

const campos = [
  ['nombre','Nombre o razón social',150,'text'],
  ['nit','NIT',30,'text'], ['contacto','Persona de contacto',150,'text'],
  ['telefono','Teléfono',40,'tel'], ['email','Correo electrónico',254,'email'],
  ['direccion','Dirección',250,'text'], ['observaciones','Observaciones',1000,'text'],
] as const
type Formulario = Record<(typeof campos)[number][0],string>
const vacio: Formulario = { nombre:'',nit:'',contacto:'',telefono:'',email:'',direccion:'',observaciones:'' }

export function SupplierManagement() {
  const [ofertas,setOfertas]=useState<OfertaInicial[]>([])
  const [ofertaPendiente,setOfertaPendiente]=useState(false)
  const [version,setVersion]=useState(0)
  const [lista,setLista] = useState<Proveedor[]>([])
  const [form,setForm] = useState<Formulario>(vacio)
  const [tipo,setTipo]=useState<'fabricante'|'distribuidor'|'independiente'>('distribuidor')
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
    consultarProveedores().then(datos=>{if(activo)setLista(datos)})
      .catch(()=>{if(activo)setError('No se pudo cargar el directorio.')})
      .finally(()=>{if(activo)setCargando(false)})
    return ()=>{activo=false}
  },[])

  function limpiar() { setOfertas([]);setOfertaPendiente(false);setVersion(v=>v+1); setId(undefined);setTipo('distribuidor');setForm(vacio);setError('');setAviso('') }
  function editar(p:Proveedor) {
    if((ofertas.length||ofertaPendiente)&&!window.confirm('¿Descartar el catálogo sin guardar?'))return
    limpiar();setId(p.id);setTipo(p.tipo)
    setForm({nombre:p.nombre,nit:p.nit??'',contacto:p.contacto??'',telefono:p.telefono??'',email:p.email??'',direccion:p.direccion??'',observaciones:p.observaciones??''})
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
    const opcional=(s:string)=>s.trim()||null
    const datos:DatosProveedor={tipo,observaciones:opcional(form.observaciones),nombre:form.nombre.trim(),nit:opcional(form.nit),contacto:opcional(form.contacto),telefono:opcional(form.telefono),email:opcional(form.email),direccion:opcional(form.direccion)}
    setOcupado(true)
    try { incorporar(await (id?guardarProveedor(datos,id):registrarProveedorConOfertas(datos,ofertas)));limpiar();setAviso('Proveedor guardado correctamente.') }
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
  const visibles=lista.filter(p=>p.archivado===verArchivados).filter(p=>[p.nombre,p.nit,p.contacto].join(' ').toLowerCase().includes(busqueda.trim().toLowerCase()))
  return <div style={{display:'grid',gap:'1rem'}}>
    <form className="role-card" onSubmit={guardar}>
      <h2>{id?'Editar proveedor':'Nuevo proveedor'}</h2>
      <p>Directorio interno. Los datos de ensayo no deben incluir información privada real.</p>
      <fieldset disabled={ocupado||cargando} style={{display:'grid',gap:'.8rem',border:0,padding:0,margin:0}}>
        <label>Tipo de proveedor<select value={tipo} onChange={e=>setTipo(e.target.value as typeof tipo)}><option value="fabricante">Fabricante</option><option value="distribuidor">Distribuidor o mayorista</option><option value="independiente">Independiente</option></select></label>
        {campos.map(([k,t,max,tipo])=><label key={k}>{t}<input type={tipo} required={k==='nombre'} maxLength={max} value={form[k]} onChange={e=>setForm(prev=>({...prev,[k]:e.target.value}))}/></label>)}
        {!id&&<SupplierOfferDraft key={version} ofertas={ofertas} onChange={setOfertas} onPending={setOfertaPendiente}/>}
        <button type="submit" disabled={!id&&ofertaPendiente}>{ocupado?'Guardando…':id?'Guardar cambios':'Registrar proveedor y productos'}</button>
        {id&&<button type="button" onClick={limpiar}>Cancelar edición</button>}
      </fieldset>
      {error&&<p role="alert">{error}</p>}
      {aviso&&<p role="status">{aviso}</p>}
    </form>
    <div className="role-card">
      <h2>Proveedores registrados</h2>
      <label><input type="checkbox" checked={verArchivados} onChange={e=>{setVerArchivados(e.target.checked);setDetalle(undefined)}}/> Ver eliminados</label>
      <label>Buscar<input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Nombre, NIT o contacto"/></label>
      {cargando?<p role="status">Cargando…</p>:!visibles.length?<p>No hay proveedores que coincidan.</p>:visibles.map(p=><article key={p.id} style={{borderBottom:'1px solid #ccc',padding:'.8rem 0'}}>
        <strong>{p.nombre}</strong> · {p.tipo}<p>{p.activo?'Activo':'Inactivo'} · NIT: {p.nit??'Sin registrar'} · Teléfono: {p.telefono??'Sin registrar'}</p>
        {!p.archivado&&<><button disabled={ocupado} onClick={()=>setDetalle(detalle===p.id?undefined:p.id)}>Abastecimiento</button>{' '}
        <button disabled={ocupado} onClick={()=>editar(p)}>Editar</button>{' '}
        <button disabled={ocupado} onClick={()=>void cambiar(p)}>{p.activo?'Desactivar':'Reactivar'}</button></>}{' '}
        <button disabled={ocupado} onClick={()=>void archivar(p)}>{p.archivado?'Restaurar':'Eliminar'}</button>
      {detalle===p.id&&<SupplierSupply key={p.id} proveedorId={p.id}/>}
      </article>)}
    </div>
  </div>
}
