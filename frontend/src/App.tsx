import { useState } from 'react'
import { Brand } from './components/Brand'
import { Home } from './pages/Home'
import { InternalAccess } from './pages/InternalAccess'
import { PetGuide } from './pages/PetGuide'
import { Catalog } from './pages/Catalog'
import { demoProducts } from './mocks/products'
import type { Category, Species } from './types/product'
import './App.css'

type Page = 'inicio' | 'catalogo' | 'recomendacion'
type Filtro = { species?: Species; category?: Category; query?: string }
const navigation: { id: Page; label: string }[] = [
 {id:'inicio',label:'Inicio'}, {id:'catalogo',label:'Tienda'}, {id:'recomendacion',label:'Guía para tu mascota'}
]

function App() {
 // Entrada independiente para empleados; la autorización sigue en Supabase.
 const interno=window.location.pathname.replace(/\/+$/,'')==='/personal'
 const [page,setPage]=useState<Page>('inicio')
 const [filtro,setFiltro]=useState<Filtro>({})
 const [busqueda,setBusqueda]=useState('')
 function navigate(destination:Page,seleccion:Filtro={}){
  setFiltro(seleccion);setPage(destination);window.scrollTo(0,0)
 }
 if(interno)return <div className="app"><header className="header"><div className="shell header-inner"><Brand/><a className="staff-return" href="/">Volver a la tienda</a></div></header><main className="shell"><InternalAccess/></main></div>
 return <div className="app storefront">
 <div className="shop-strip">🐾 Bienestar para perros y gatos · La Paz, Bolivia</div>
 <header className="header shop-header"><div className="shell header-inner">
 <button className="brand-button" onClick={()=>navigate('inicio')} aria-label="Patas y Pelos, inicio"><Brand/></button>
 <form className="shop-search" role="search" onSubmit={e=>{e.preventDefault();navigate('catalogo',{query:busqueda.trim()})}}><input aria-label="Buscar productos o marcas" placeholder="¿Qué necesita tu peludito?" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/><button type="submit">Buscar</button></form>
 <nav aria-label="Navegación principal">{navigation.map(item=><button key={item.id} className="nav-button" aria-current={page===item.id?'page':undefined} onClick={()=>navigate(item.id)}>{item.label}</button>)}</nav>
 </div></header>
 <main className="shell" id="contenido">
 {page==='inicio'&&<Home onCatalog={(f)=>navigate('catalogo',f)} onGuide={()=>navigate('recomendacion')}/>}
 {page==='catalogo'&&<Catalog key={JSON.stringify(filtro)} products={demoProducts} initialFilters={filtro}/>}
 {page==='recomendacion'&&<PetGuide products={demoProducts} onCatalog={()=>navigate('catalogo')}/>}
 </main>
 <footer className="footer shop-footer"><div className="shell"><div><Brand/><p>Pequeños cuidados, grandes momentos.</p></div><div><strong>Explora la tienda</strong><button onClick={()=>navigate('catalogo',{species:'Perro'})}>Para perros</button><button onClick={()=>navigate('catalogo',{species:'Gato'})}>Para gatos</button><button onClick={()=>navigate('recomendacion')}>Guía para tu mascota</button></div><div><strong>Patas y Pelos · La Paz</strong><p>Catálogo de demostración. No procesa compras reales.</p></div></div></footer>
 </div>
}
export default App
