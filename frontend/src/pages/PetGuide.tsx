import { useState } from 'react'
import type { Product } from '../types/product'
import { recommendProducts, type PetProfile } from '../services/recommendations'
import { ProductCard } from '../components/ProductCard'
import { ReferencePhoto } from '../components/ReferencePhoto'

const initial: PetProfile = {species:'Perro',breed:'',stage:'Adulto',size:'Todos',weight:'',activity:'Moderada',restrictions:'No sé'}
const questions = ['¿Quién es tu compañero de aventuras?', '¿De qué raza es tu peludito?', '¿En qué etapa de su vida está?', '¿Cuánto pesa tu peludito?', '¿Cómo es su día a día?', '¿Tiene alguna necesidad especial?']

export function PetGuide({ products, onCatalog }: { products: readonly Product[]; onCatalog: () => void }) {
  // Iniciando el cuestionario: el estado controla cada paso y conserva las respuestas.
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState<PetProfile>(initial)
  function update<K extends keyof PetProfile>(key: K, value: PetProfile[K]) {
    setProfile(previous => ({...previous, [key]: value}))
  }
  const validWeight = Number.isFinite(Number(profile.weight)) && Number(profile.weight) > 0 && Number(profile.weight) <= 150
  const canContinue = step === 1 ? profile.breed.trim().length > 0 : step === 3 ? validWeight : true
  const results = step === questions.length ? recommendProducts(products, profile) : []

  // Iniciando la interfaz: navegación guiada, validación y resultados derivados del catálogo.
  return <section className="section pet-guide">
    <span className="eyebrow">ALIMENTACIÓN A SU MEDIDA · DEMOSTRACIÓN</span>
    <h1>¡Conozcamos a tu peludito!</h1>
    <p>Responde unas preguntas y descubre opciones del catálogo de demostración.</p>
    <div className="guide-panel">
      <progress aria-label="Progreso del cuestionario" max={questions.length} value={Math.min(step + 1, questions.length)} />
      {step < questions.length ? <>
        <p className="eyebrow">Paso {step + 1} de {questions.length}</p>
        <h2>{questions[step]}</h2>
        {step === 0 && <div className="pet-options">{(['Perro','Gato'] as const).map(species => <div className="pet-option" key={species}><ReferencePhoto kind={species === 'Perro' ? 'dog' : 'cat'} /><button aria-pressed={profile.species === species} className={profile.species === species ? '' : 'outline'} onClick={() => setProfile({...initial,species})}>{species === 'Perro' ? 'Tengo un perrito' : 'Tengo un gatito'}</button></div>)}</div>}
        {step === 1 && <div className="guide-fields"><label>Raza (escribe Mestizo o No sé si corresponde)<input maxLength={60} value={profile.breed} onChange={event => update('breed', event.target.value)} placeholder="Ej. Schnauzer o Mestizo" /></label>{profile.species === 'Perro' && <label>Tamaño adulto aproximado<select value={profile.size} onChange={event => update('size',event.target.value as PetProfile['size'])}><option value="Todos">No lo sé</option><option>Pequeño</option><option>Mediano</option><option>Grande</option></select></label>}</div>}
        {step === 2 && <div className="guide-options">{(['Cachorro','Adulto','Senior'] as const).map(stage => <button key={stage} aria-pressed={profile.stage === stage} className={profile.stage === stage ? '' : 'outline'} onClick={() => update('stage',stage)}>{stage === 'Cachorro' && profile.species === 'Gato' ? 'Gatito' : stage}</button>)}</div>}
        {step === 3 && <div className="guide-fields"><label>Peso aproximado en kg<input type="number" min="0.1" max="150" step="0.1" value={profile.weight} onChange={event => update('weight',event.target.value)} /></label><p>El peso se registra como contexto; no se calculan raciones en esta versión.</p></div>}
        {step === 4 && <div className="guide-options">{(['Baja','Moderada','Alta'] as const).map(activity => <button key={activity} aria-pressed={profile.activity === activity} className={profile.activity === activity ? '' : 'outline'} onClick={() => update('activity',activity)}>{activity === 'Baja' ? 'Dormilón' : activity === 'Alta' ? 'Aventurero' : 'Juguetón'}</button>)}</div>}
        {step === 5 && <div className="guide-fields"><p>¿Tiene alergias, enfermedades o indicaciones de una dieta especial?</p><div className="guide-options">{(['No','Sí','No sé'] as const).map(restrictions => <button key={restrictions} aria-pressed={profile.restrictions === restrictions} className={profile.restrictions === restrictions ? '' : 'outline'} onClick={() => update('restrictions',restrictions)}>{restrictions}</button>)}</div></div>}
        <div className="actions">{step > 0 && <button className="outline" onClick={() => setStep(previous => previous - 1)}>Atrás</button>}<button disabled={!canContinue} onClick={() => setStep(previous => previous + 1)}>{step === questions.length - 1 ? 'Ver opciones' : 'Continuar →'}</button></div>
      </> : <>
        <h2>¡Encontramos opciones para tu mejor amigo!</h2>
        <p>Perfil: {profile.species} · {profile.breed} · {profile.stage} · {profile.weight} kg · actividad {profile.activity.toLowerCase()}.</p>
        <p className="guide-notice">Selección ilustrativa por especie, etapa y tamaño declarado, con existencias ficticias. El peso y la actividad son datos de contexto, no criterios nutricionales validados. No sustituye la consulta veterinaria.</p>
        {profile.restrictions !== 'No' ? <p>Para evitar sugerencias incompatibles, consulta con un veterinario antes de elegir un alimento. No contamos con fichas verificadas de ingredientes.</p> : results.length ? <><p role="status">{results.length} opciones disponibles en el catálogo simulado.</p><div className="cards">{results.map(product => <ProductCard key={product.id} product={product} />)}</div></> : <p>No hay alimentos compatibles disponibles en el catálogo de demostración. No se inventarán alternativas.</p>}
        <div className="actions"><button className="outline" onClick={() => {setProfile(initial);setStep(0)}}>Volver a empezar</button><button onClick={onCatalog}>Explorar catálogo</button></div>
      </>}
    </div>
  </section>
}
