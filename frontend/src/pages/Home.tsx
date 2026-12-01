import { ReferencePhoto, type PhotoKind } from '../components/ReferencePhoto'

type Props = { onCatalog: () => void; onGuide: () => void }
const sections: {kind: PhotoKind; title: string; desc: string}[] = [
  {kind:'dog',title:'Perros',desc:'Alimentos para cada etapa.'},
  {kind:'cat',title:'Gatos',desc:'Alimentos y cuidados para tu felino.'},
  {kind:'wet',title:'Comida húmeda',desc:'Sachets y envases individuales.'},
  {kind:'litter',title:'Arenas sanitarias',desc:'Higiene y cuidado diario.'},
  {kind:'accessory',title:'Accesorios',desc:'Paseos, juego y descanso.'},
  {kind:'dry',title:'Alimentos secos',desc:'Presentaciones cerradas y a granel.'},
]

export function Home({ onCatalog, onGuide }: Props) {
  // Iniciando la portada: destaca el catálogo y la experiencia guiada de alimentación.
  return <>
    <section className="hero">
      <div><span className="eyebrow">BIENESTAR PARA TU COMPAÑERO</span><h1>Todo para esas patitas que alegran tu vida.</h1><p>Descubre alimentos, arenas y accesorios para perros y gatos.</p><div className="actions"><button onClick={onCatalog}>Explorar catálogo →</button><button className="outline" onClick={onGuide}>¡Conozcamos a tu peludito!</button></div></div>
      <ReferencePhoto kind="pets" />
    </section>
    {/* Iniciando las categorías: accesos al catálogo con fotografías de referencia. */}
    <section className="section"><span className="eyebrow">NUESTRA TIENDA</span><h2>Encuentra lo que necesitas</h2><div className="cards">{sections.map(item=><article className="tile" key={item.title}><ReferencePhoto kind={item.kind}/><h3>{item.title}</h3><p>{item.desc}</p><button className="outline" onClick={onCatalog}>Ver catálogo</button></article>)}</div></section>
  </>
}
