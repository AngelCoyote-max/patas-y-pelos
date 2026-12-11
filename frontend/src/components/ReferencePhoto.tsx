import { useState } from 'react'

// Iniciando el registro de fotografías: solo fuentes públicas con licencia comprobada.
const photos = {
  dog: ['GoldenRetrieverPortrait.jpg', 'Ltshears', 'by/3.0', 'Perro golden retriever', '🐶'],
  cat: ['An orange cat.jpg', 'BrithnyBiong', 'by/4.0', 'Gato doméstico naranja', '🐱'],
  pets: ['Dog and cat.jpg', 'MichalPL', 'by-sa/4.0', 'Perro y gato juntos', '🐾'],
  dry: ['Dog food in a bowl.jpg', 'James Redekop', 'by-sa/2.0', 'Alimento seco en un plato', '🥣'],
  wet: ['Wet cat food 01.jpg', 'Anne Jea.', 'by-sa/4.0', 'Ejemplo de alimento húmedo', '🥫'],
  litter: ['Fresh cat litter.JPG', 'CambridgeBayWeather', 'by-sa/3.0', 'Arena sanitaria para gatos', '🧺'],
  accessory: ['Dogwithtoy.jpg', 'Joshuary', 'by-sa/4.0', 'Perro con un juguete', '🦴'],
} as const

export type PhotoKind = keyof typeof photos

export function ReferencePhoto({ kind }: { kind: PhotoKind }) {
  const [failed, setFailed] = useState(false)
  const [file, author, license, alt, fallback] = photos[kind]
  const encoded = encodeURIComponent(file.replaceAll(' ', '_'))
  // La imagen es referencial, no una fotografía del producto comercial específico.
  // Si el servidor externo falla, se conserva la interfaz con un icono accesible.
  return <figure className="reference-photo">
    {failed ? <div className="photo-fallback" role="img" aria-label={alt}>{fallback}</div> :
      <img src={'https://commons.wikimedia.org/wiki/Special:FilePath/' + encoded + '?width=640'}
        alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
    <figcaption>Foto referencial · <a href={'https://commons.wikimedia.org/wiki/File:' + encoded} target="_blank" rel="noopener noreferrer">{author}</a> · <a href={'https://creativecommons.org/licenses/' + license + '/'} target="_blank" rel="noopener noreferrer">CC {license.toUpperCase().replace('/', ' ')}</a></figcaption>
  </figure>
}
