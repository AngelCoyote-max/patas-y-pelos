import {useEffect,useState} from 'react'
import {ReferencePhoto,type PhotoKind} from './ReferencePhoto'
import type {Species} from '../types/product'

const slides:{kind:PhotoKind;theme:string;title:string;accent:string;description:string;species?:Species;badge:string}[]=[
 {kind:'pets',theme:'mint',title:'Su felicidad empieza con',accent:'pequeños cuidados.',description:'Alimentos, premios y accesorios para quienes llenan tu hogar de alegría.',badge:'Más patitas, más amor.'},
 {kind:'dog',theme:'peach',title:'Colitas felices,',accent:'aventuras infinitas.',description:'Descubre alimentos y accesorios para tu compañero de cuatro patas.',species:'Perro',badge:'¡Guau, qué alegría!'},
 {kind:'cat',theme:'lavender',title:'Para el rey o la reina',accent:'de tu hogar.',description:'Explora sabores, arenas y juguetes para consentir a tu michi.',species:'Gato',badge:'¡Miau, me encanta!'}
]

export function PetCarousel({onCatalog,onGuide}:{onCatalog:(species?:Species)=>void;onGuide:()=>void}){
 const [index,setIndex]=useState(0)
 const [playing,setPlaying]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [hover,setHover]=useState(false)
 const [focus,setFocus]=useState(false)
 // La rotación se detiene mientras se interactúa con el carrusel.
 useEffect(()=>{
  if(!playing||hover||focus)return
  const timer=window.setInterval(()=>setIndex(i=>(i+1)%slides.length),6500)
  return ()=>window.clearInterval(timer)
 },[playing,hover,focus])
 const s=slides[index]
 const move=(delta:number)=>{setPlaying(false);setIndex(i=>(i+delta+slides.length)%slides.length)}
 return <section className="pet-carousel" aria-label="Descubre Patas y Pelos" aria-roledescription="carrusel" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocusCapture={()=>setFocus(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}>
 <div className={'shop-hero pet-slide '+s.theme} key={index}>
 <div className="shop-hero-copy"><span className="shop-pill">HECHO PARA AMARLOS MÁS</span><h1>{s.title}<br/><em>{s.accent}</em></h1><p>{s.description}</p><div className="actions"><button onClick={()=>onCatalog(s.species)}>Explorar tienda →</button><button className="outline" onClick={onGuide}>Conozcamos a tu peludito</button></div><div className="shop-hero-note">🐾 Para cada etapa de su vida</div></div>
 <div className="shop-hero-image"><span className="pet-sparkle" aria-hidden="true">✦</span><ReferencePhoto kind={s.kind}/><span className="shop-sticker">{s.badge}</span><span className="pet-heart" aria-hidden="true">♥</span></div>
 </div>
 <div className="pet-controls"><button onClick={()=>move(-1)} aria-label="Anterior">‹</button><div className="pet-dots">{slides.map((item,i)=><button key={item.kind} aria-label={'Diapositiva '+(i+1)} aria-pressed={i===index} onClick={()=>{setPlaying(false);setIndex(i)}}/>)}</div><button onClick={()=>move(1)} aria-label="Siguiente">›</button><button className="pet-pause" onClick={()=>setPlaying(p=>!p)} aria-label={playing?'Pausar carrusel':'Reproducir carrusel'}>{playing?'Ⅱ':'▶'}</button></div>
 <span className="pet-sr-only" aria-live={playing?'off':'polite'}>{index+1} de {slides.length}: {s.title} {s.accent}</span>
 </section>
}
