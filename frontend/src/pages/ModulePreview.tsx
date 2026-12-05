type Props = { title: string; description: string; modules: readonly string[] }
export function ModulePreview({ title, description, modules }: Props) {
  return <section className="section preview"><span className="eyebrow">PROTOTIPO ACADÉMICO</span><h1>{title}</h1><p>{description}</p><div className="cards">{modules.map(module=><article className="tile" key={module}><h3>{module}</h3><p>Componente previsto para un siguiente incremento.</p><span className="tag">Pendiente de implementación</span></article>)}</div></section>
}
