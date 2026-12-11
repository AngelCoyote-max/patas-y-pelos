import { ReferencePhoto, type PhotoKind } from '../components/ReferencePhoto'
import { ProductCard } from '../components/ProductCard'
import { demoProducts } from '../mocks/products'
import type { Category, Species } from '../types/product'

type Filtro={species?:Species;category?:Category;query?:string}
type Props={onCatalog:(filtro?:Filtro)=>void;onGuide:()=>void}
const sections:{kind:PhotoKind;title:string;desc:string;filtro:Filtro}[]=[
 {kind:'dog',title:'Perros',desc:'Todo para tu mejor amigo',filtro:{species:'Perro'}},
 {kind:'cat',title:'Gatos',desc:'Para sus siete vidas',filtro:{species:'Gato'}},
 {kind:'dry',title:'Alimento seco',desc:'Nutrición cada día',filtro:{category:'Alimentos secos'}},
 {kind:'wet',title:'Alimento húmedo',desc:'Sabores que encantan',filtro:{category:'Alimentos húmedos'}},
 {kind:'litter',title:'Arenas',desc:'Frescura en casa',filtro:{category:'Arenas'}},
 {kind:'accessory',title:'Accesorios',desc:'Jugar, pasear y descansar',filtro:{category:'Accesorios'}}
]
const destacados=['cibau-mini','gato-1','humedo-1','arena-1'].flatMap(id=>demoProducts.filter(p=>p.id===id))

export function Home({onCatalog,onGuide}:Props){
 return <div className="shop-home">
 {/* Portada comercial: fotografías referenciales y accesos funcionales. */}
 <section className="shop-hero">
 <div className="shop-hero-copy"><span className="shop-pill">HECHO PARA AMARLOS MÁS</span><h1>Su felicidad<br/>empieza con <em>pequeños cuidados.</em></h1><p>Encuentra alimentos, premios y accesorios para consentir a quienes llenan tu hogar de alegría.</p><div className="actions"><button onClick={()=>onCatalog()}>Explorar tienda →</button><button className="outline" onClick={onGuide}>Conozcamos a tu peludito</button></div><div className="shop-hero-note">🐾 Para cada etapa de su vida</div></div>
 <div className="shop-hero-image"><ReferencePhoto kind="pets"/><span className="shop-sticker">Más patitas,<br/>más amor.</span></div>
 </section>
 <div className="shop-benefits"><div><span>♡</span><strong>Bienestar diario</strong><small>Alimentos y cuidados</small></div><div><span>✦</span><strong>Encuentra sus favoritos</strong><small>Variedad para perros y gatos</small></div><div><span>⌕</span><strong>Compra informada</strong><small>Explora por marca y categoría</small></div></div>
 <section className="shop-section"><div className="shop-heading"><div><span className="eyebrow">TODO PARA ELLOS</span><h2>Compra por categoría</h2></div><button className="shop-text-button" onClick={()=>onCatalog()}>Ver toda la tienda →</button></div><div className="shop-categories">{sections.map(s=><article key={s.title} className="shop-category"><ReferencePhoto kind={s.kind}/><button onClick={()=>onCatalog(s.filtro)}>{s.title} <span>→</span></button><p>{s.desc}</p></article>)}</div><div className="shop-extra-categories"><button className="outline" onClick={()=>onCatalog({category:'Snacks'})}>Snacks y premios →</button><button className="outline" onClick={()=>onCatalog({category:'Higiene'})}>Higiene y cuidado →</button></div></section>
 <section className="shop-section"><div className="shop-heading"><div><span className="eyebrow">INSPÍRATE</span><h2>Descubre nuestra selección</h2><p>Productos y precios de demostración.</p></div><button className="shop-text-button" onClick={()=>onCatalog()}>Ver productos →</button></div><div className="shop-featured">{destacados.map(p=><ProductCard key={p.id} product={p}/>)}</div></section>
 <section className="shop-guide-banner"><div><span className="shop-pill">UNA AYUDA PARA ELEGIR</span><h2>¿Qué alimento necesita tu peludito?</h2><p>Cuéntanos sobre tu mascota y explora recomendaciones orientativas según su etapa de vida.</p><button onClick={onGuide}>Comenzar guía →</button></div><ReferencePhoto kind="dog"/></section>
 <section className="shop-section shop-news"><div><span className="eyebrow">NOVEDADES Y PROMOCIONES</span><h2>Siempre algo para consentirlos</h2><p>Próximamente encontrarás aquí las promociones y novedades de la tienda. Por ahora puedes explorar nuestra selección de demostración.</p></div><button className="outline" onClick={()=>onCatalog()}>Descubrir productos →</button></section>
 </div>
}
