import { leerVista, guardarVista } from '../../lib/navigationState'
import { EmployeeManagement } from './EmployeeManagement'
import { useState } from 'react'
import type { Perfil } from '../../services/auth'
import { CashRegister, SalesHistory } from '../CashRegister'
import { Fractionation } from '../Fractionation'
import { Reports } from './Reports'
import { Receiving } from '../Receiving'
import { InventoryDashboard } from '../InventoryDashboard'
import { PointOfSale } from '../seller/PointOfSale'
import { PurchaseOrders } from './PurchaseOrders'
import { SupplierManagement } from './SupplierManagement'
import { NewProduct } from './NewProduct'
import { ProductManagement } from './ProductManagement'
import '../RoleDashboard.css'

const modulos = [
  { id: 'inventario', titulo: 'Inventario' },
  { id: 'ventas', titulo: 'Punto de venta' },
  { id: 'productos', titulo: 'Gestión de productos' },
  { id: 'alta', titulo: 'Nuevo producto' },
  { id: 'proveedores', titulo: 'Proveedores' },
  { id: 'pedidos', titulo: 'Pedidos a proveedores' },
  { id: 'recepcion', titulo: 'Recepción y autorización' },
  { id: 'fraccionamiento', titulo: 'Apertura de envases' },
  { id: 'caja', titulo: 'Control de caja' },
  { id: 'historial', titulo: 'Historial de ventas' },
  { id: 'empleados', titulo: 'Empleados' },
  { id: 'reportes', titulo: 'Reportes' },
]

// La interfaz del gerente separa las operaciones de gestión y las de venta.
export function AdminDashboard({ perfil }: { perfil: Perfil }) {
  const clave='pp:admin:'+perfil.id
  const [modulo, actualizarModulo] = useState(()=>leerVista(clave,modulos.map(m=>m.id),'inventario'))
  function setModulo(vista:string){actualizarModulo(vista);guardarVista(clave,vista)}
  return <div className="role-layout admin-layout">
    <nav className="role-navigation" aria-label="Menú administrativo">
      <strong>Administración</strong>
      {modulos.map(m => <button key={m.id} aria-pressed={modulo === m.id} onClick={() => setModulo(m.id)}>{m.titulo}</button>)}
    </nav>
    <div className="role-content">
      {modulo === 'inventario' ? <InventoryDashboard perfil={perfil} /> :
        modulo === 'ventas' ? <PointOfSale /> :
        modulo === 'productos' ? <ProductManagement /> :
        modulo === 'alta' ? <NewProduct onCreated={() => setModulo('productos')} /> :
        modulo === 'proveedores' ? <SupplierManagement /> :
        modulo === 'pedidos' ? <PurchaseOrders /> :
        modulo === 'recepcion' ? <Receiving perfil={perfil} /> :
        modulo === 'fraccionamiento' ? <Fractionation /> :
        modulo === 'caja' ? <CashRegister /> :
        modulo === 'historial' ? <SalesHistory /> :
        modulo === 'empleados' ? <EmployeeManagement /> :
        modulo === 'reportes' ? <Reports /> :
        <div className="role-card"><h2>{modulos.find(m => m.id === modulo)?.titulo}</h2><p>Módulo pendiente de implementación. Todavía no permite operaciones sobre la base de datos.</p></div>}
    </div>
  </div>
}
