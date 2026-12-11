// Solo se conserva la navegación; nunca contraseñas ni datos de formularios.
export function leerVista(clave:string,permitidas:readonly string[],predeterminada:string):string{
 try{const valor=sessionStorage.getItem(clave);return valor&&permitidas.includes(valor)?valor:predeterminada}catch{return predeterminada}
}
export function guardarVista(clave:string,vista:string):void{
 try{sessionStorage.setItem(clave,vista)}catch{/* La navegación funciona aunque el almacenamiento esté bloqueado. */}
}
