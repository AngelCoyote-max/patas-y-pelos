import { useState } from 'react'
import type { Perfil } from '../../services/auth'
import { Receiving } from '../Receiving'
import { InventoryDashboard } from '../InventoryDashboard'
import { PointOfSale } from './PointOfSale'
import '../RoleDashboard.css'

// El vendedor inicia en atención al cliente, sin opciones administrativas.
export function SellerDashboard({ perfil }: { perfil: Perfil }) {
  const [modulo, setModulo] = useState('venta')
  return <div className="seller-layout">
    <nav className="seller-navigation" aria-label="Menú del vendedor">
      {[['venta','Nueva venta'],['stock','Consultar existencias'],['recepcion','Recibir mercancía'],['historial','Mis ventas']].map(([id,titulo]) =>
        <button key={id} aria-pressed={modulo === id} onClick={() => setModulo(id)}>{titulo}</button>)}
    </nav>
    {modulo === 'venta' ? <PointOfSale /> :
      modulo === 'stock' ? <InventoryDashboard perfil={perfil} /> :
      modulo === 'recepcion' ? <Receiving perfil={perfil} /> :
      <div className="role-card"><h2>Mis ventas</h2><p>El historial personal se habilitará cuando esté disponible el registro seguro de ventas.</p></div>}
  </div>
}
