import { leerVista, guardarVista } from './lib/navigationState'
import { useState } from 'react'
import { Brand } from './components/Brand'
import { Home } from './pages/Home'
import { InternalAccess } from './pages/InternalAccess'
import { PetGuide } from './pages/PetGuide'
import { Catalog } from './pages/Catalog'
import { demoProducts } from './mocks/products'
import './App.css'

type Page = 'inicio' | 'catalogo' | 'recomendacion' | 'interno'
const navigation: { id: Page; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'recomendacion', label: 'Conozcamos a tu peludito' },
  { id: 'interno', label: 'Área interna' },
]

function App() {
  // Navegación pública; el área interna valida la sesión y el perfil.
  const [page, setPage] = useState<Page>(()=>leerVista('pp:vista',navigation.map(n=>n.id),'inicio') as Page)
  function navigate(destination: Page) {
    setPage(destination)
    guardarVista('pp:vista',destination)
    window.scrollTo(0, 0)
  }

  // Iniciando la composición: cada pantalla recibe la fuente de datos compartida.
  return <div className="app">
    <div className="demo-banner">Prototipo académico · Datos ficticios · Taller de Grado I</div>
    <header className="header"><div className="shell header-inner"><button className="brand-button" onClick={() => navigate('inicio')} aria-label="Patas y Pelos, inicio"><Brand /></button><nav aria-label="Navegación principal">{navigation.map(item=><button key={item.id} className="nav-button" aria-current={page===item.id?'page':undefined} onClick={()=>navigate(item.id)}>{item.label}</button>)}</nav></div></header>
    <main className="shell" id="contenido">
      {page==='inicio' && <Home onCatalog={()=>navigate('catalogo')} onGuide={()=>navigate('recomendacion')} />}
      {page==='catalogo' && <Catalog products={demoProducts} />}
      {page==='recomendacion' && <PetGuide products={demoProducts} onCatalog={()=>navigate('catalogo')} />}
      {page==='interno' && <InternalAccess />}
    </main>
    <footer className="footer"><div className="shell"><Brand /><p>Proyecto académico · Demostración sin compras reales.</p></div></footer>
  </div>
}

export default App
