type Props = { onCatalog: () => void; onInternal: () => void }
export function Home({ onCatalog, onInternal }: Props) {
  return <>
    <section className="hero">
      <div><span className="eyebrow">BIENESTAR PARA TU COMPAÑERO</span><h1>Todo para esas patitas que alegran tu vida.</h1><p>Descubre alimentos, arenas y accesorios para perros y gatos. Una experiencia de compra pensada para ti y tu mascota.</p><div className="actions"><button onClick={onCatalog}>Explorar catálogo →</button><button className="outline" onClick={onInternal}>Ver demostración interna</button></div></div>
      <div className="hero-art" aria-hidden="true"><span>🐶</span><span>🐱</span><small>Pequeños cuidados, grandes alegrías.</small></div>
    </section>
    <section className="section"><span className="eyebrow">NUESTRA TIENDA</span><h2>Encuentra lo que necesitas</h2><div className="cards">{[{icon:'🐕',title:'Perros',desc:'Alimentos secos y húmedos.'},{icon:'🐈',title:'Gatos',desc:'Alimentos y arenas sanitarias.'},{icon:'🦴',title:'Accesorios',desc:'Complementos para su día a día.'}].map(item=><article className="tile" key={item.title}><span className="tile-icon" aria-hidden="true">{item.icon}</span><h3>{item.title}</h3><p>{item.desc}</p><button className="outline" onClick={onCatalog}>Ver catálogo</button></article>)}</div></section>
  </>
}
