import { useState } from 'react'
import type { Perfil } from '../../services/auth'
import { CashRegister, SalesHistory } from '../CashRegister'
import { Fractionation } from '../Fractionation'
import { Receiving } from '../Receiving'
import { InventoryDashboard } from '../InventoryDashboard'
import { PointOfSale } from './PointOfSale'
import '../RoleDashboard.css'

// El vendedor inicia en atención al cliente, sin opciones administrativas.
export function SellerDashboard({ perfil }: { perfil: Perfil }) {
  const [modulo, setModulo] = useState('venta')
  return <div className="seller-layout">
    <nav className="seller-navigation" aria-label="Menú del vendedor">
      {[['venta','Nueva venta'],['stock','Consultar existencias'],['recepcion','Recibir mercancía'],['fraccionamiento','Apertura de envases'],['caja','Control de caja'],['historial','Mis ventas']].map(([id,titulo]) =>
        <button key={id} aria-pressed={modulo === id} onClick={() => setModulo(id)}>{titulo}</button>)}
    </nav>
    {modulo === 'venta' ? <PointOfSale /> :
      modulo === 'stock' ? <InventoryDashboard perfil={perfil} /> :
      modulo === 'recepcion' ? <Receiving perfil={perfil} /> :
      modulo === 'fraccionamiento' ? <Fractionation /> : modulo === 'caja' ? <CashRegister /> : <SalesHistory />}
  </div>
}
