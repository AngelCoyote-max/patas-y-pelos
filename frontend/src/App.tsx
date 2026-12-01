import { useState } from 'react'
import { Brand } from './components/Brand'
import { Home } from './pages/Home'
import { ModulePreview } from './pages/ModulePreview'
import './App.css'

type Page = 'inicio' | 'catalogo' | 'recomendacion' | 'interno'
const navigation: { id: Page; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'recomendacion', label: 'Recomendador' },
  { id: 'interno', label: 'Área interna' },
]

function App() {
  // Navegación local del prototipo: no representa autenticación ni permisos reales.
  const [page, setPage] = useState<Page>('inicio')
  function navigate(destination: Page) {
    setPage(destination)
    window.scrollTo(0, 0)
  }

  return <div className="app">
    <div className="demo-banner">Prototipo académico · Datos ficticios · Taller de Grado I</div>
    <header className="header"><div className="shell header-inner"><button className="brand-button" onClick={() => navigate('inicio')} aria-label="Patas y Pelos, inicio"><Brand /></button><nav aria-label="Navegación principal">{navigation.map(item=><button key={item.id} className="nav-button" aria-current={page===item.id?'page':undefined} onClick={()=>navigate(item.id)}>{item.label}</button>)}</nav></div></header>
    <main className="shell" id="contenido">
      {page==='inicio' && <Home onCatalog={()=>navigate('catalogo')} onInternal={()=>navigate('interno')} />}
      {page==='catalogo' && <ModulePreview title="Catálogo de productos" description="Aquí se podrán consultar marcas, presentaciones, precios y disponibilidad." modules={['Alimentos secos','Alimentos húmedos','Arenas y accesorios']} />}
      {page==='recomendacion' && <ModulePreview title="Recomendador inteligente" description="Vista preliminar. No se conecta a Gemini ni emite recomendaciones clínicas." modules={['Perfil de la mascota','Selección de productos','Sugerencias comerciales']} />}
      {page==='interno' && <ModulePreview title="Área interna de demostración" description="Acceso simulado sin autenticación real. No introducir información confidencial." modules={['Dashboard','Inventario fraccionado','Punto de venta móvil','Reportes','Pronóstico de demanda','Gestión de productos']} />}
    </main>
    <footer className="footer"><div className="shell"><Brand /><p>Proyecto académico · Demostración sin compras reales.</p></div></footer>
  </div>
}

export default App
