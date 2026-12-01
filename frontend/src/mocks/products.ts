import type { Product } from '../types/product'

// Datos exclusivamente ilustrativos. No representan precios ni existencias reales.
export const demoProducts: readonly Product[] = [
  {id:'cibau-mini',brand:'Cibau',name:'Adulto raza pequeña',species:'Perro',stage:'Adulto',category:'Alimentos secos',presentation:'Saco de 15 kg · a granel',unit:'g',stock:15000,priceCentavos:3500,description:'Alimento seco para perros adultos de tamaño pequeño.'},
  {id:'podium-cachorro',brand:'Podium',name:'Cachorro raza mediana',species:'Perro',stage:'Cachorro',category:'Alimentos secos',presentation:'Saco de 21 kg · a granel',unit:'g',stock:21000,priceCentavos:2600,description:'Alimento seco para perros en crecimiento.'},
  {id:'demo-gato-adulto',brand:'Marca demo',name:'Gato adulto',species:'Gato',stage:'Adulto',category:'Alimentos secos',presentation:'Bolsa de 7,5 kg · a granel',unit:'g',stock:7500,priceCentavos:3200,description:'Ejemplo de alimento seco para gatos adultos.'},
  {id:'demo-gato-humedo',brand:'Marca demo',name:'Alimento húmedo para gato adulto',species:'Gato',stage:'Adulto',category:'Alimentos húmedos',presentation:'Sachet de 85 g',unit:'unidad',stock:18,priceCentavos:850,description:'Ejemplo de presentación individual de alimento húmedo.'},
  {id:'demo-perro-senior',brand:'Marca demo',name:'Perro senior',species:'Perro',stage:'Senior',category:'Alimentos secos',presentation:'Bolsa de 10 kg · a granel',unit:'g',stock:0,priceCentavos:4000,description:'Producto agotado de ejemplo para verificar el filtro de disponibilidad.'},
  {id:'demo-arena',brand:'Marca demo',name:'Arena sanitaria',species:'Gato',stage:'Todas',category:'Arenas',presentation:'Paquete de 4 kg',unit:'unidad',stock:10,priceCentavos:4200,description:'Arena para bandeja sanitaria.'},
  {id:'demo-juguete',brand:'Marca demo',name:'Pelota de juego',species:'Perro',stage:'Todas',category:'Accesorios',presentation:'Una pieza',unit:'unidad',stock:8,priceCentavos:1500,description:'Accesorio de juego de demostración.'},
]
